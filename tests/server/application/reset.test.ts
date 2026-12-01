import { beforeEach, describe, expect, it } from 'vitest';
import { applyDueReset } from '../../../server/application/reset.ts';
import type { BoardStore } from '../../../server/ports/BoardStore.ts';
import { memoryStore } from '../../helpers.ts';

const config = { time: '03:00', timeZone: 'Europe/Paris' };
// En novembre, Paris = UTC+1 : 02:00Z = 03:00 à Paris.
const at = (iso: string) => new Date(iso);

describe('applyDueReset', () => {
  let store: BoardStore;
  let recurring: number;
  let oneOff: number;
  let papa: number;
  let maman: number;
  const task = (id: number) => store.getBoard().tasks.find((t) => t.id === id);

  beforeEach(() => {
    store = memoryStore();
    [papa, maman] = store.getBoard().members.map((m) => m.id);
    recurring = store.getBoard().tasks[0].id;
    oneOff = store.createTask({ nameFr: 'Ranger le garage', icon: '🧰', frequency: 'once' });
    store.setMeta('last_reset', '2026-11-22');
    store.updateTask(recurring, { done: true });
    store.updateTask(oneOff, { done: true });
    store.setTaskMembers(recurring, [papa, maman]);
  });

  it('remet les tâches récurrentes à « À faire » en conservant les attributions', () => {
    expect(applyDueReset(store, at('2026-11-23T02:01:00Z'), config)).toBe(true);
    expect(task(recurring)).toMatchObject({ done: false, memberIds: [papa, maman] });
    expect(store.getMeta('last_reset')).toBe('2026-11-23');
  });

  it('ne touche pas aux tâches ponctuelles finies', () => {
    applyDueReset(store, at('2026-11-23T02:01:00Z'), config);
    expect(task(oneOff)?.done).toBe(true);
  });

  it('ne fait rien avant l’heure, ni deux fois le même jour', () => {
    expect(applyDueReset(store, at('2026-11-23T01:30:00Z'), config)).toBe(false);
    expect(task(recurring)?.done).toBe(true);
    applyDueReset(store, at('2026-11-23T02:01:00Z'), config);
    store.updateTask(recurring, { done: true }); // refaite dans la journée
    expect(applyDueReset(store, at('2026-11-23T20:00:00Z'), config)).toBe(false);
    expect(task(recurring)?.done).toBe(true);
  });

  it('rattrape une remise à zéro manquée après un redémarrage (même après plusieurs jours)', () => {
    // Serveur éteint de 2 h à 5 h 30 : au redémarrage, la remise à zéro du jour est rattrapée.
    expect(applyDueReset(store, at('2026-11-23T04:30:00Z'), config)).toBe(true);
    expect(task(recurring)).toMatchObject({ done: false, memberIds: [papa, maman] });
    store.setMeta('last_reset', '2026-11-19');
    store.updateTask(recurring, { done: true });
    expect(applyDueReset(store, at('2026-11-23T10:00:00Z'), config)).toBe(true);
    expect(task(recurring)?.done).toBe(false);
  });

  it('un redémarrage après la remise à zéro du jour ne refait rien', () => {
    applyDueReset(store, at('2026-11-23T02:00:30Z'), config);
    store.updateTask(recurring, { done: true });
    expect(applyDueReset(store, at('2026-11-23T03:30:00Z'), config)).toBe(false); // redémarrage à 4 h 30
    expect(task(recurring)?.done).toBe(true);
  });
});

describe('tâches hebdomadaires', () => {
  // Le 22 et le 29 novembre 2026 sont des dimanches.
  let store: BoardStore;
  let weekly: number;
  const isDone = () => store.getBoard().tasks.find((t) => t.id === weekly)?.done;

  beforeEach(() => {
    store = memoryStore();
    weekly = store.createTask({ nameFr: 'Arroser les plantes', icon: '🌱', frequency: 'weekly' });
    store.updateTask(weekly, { done: true });
    store.setMeta('last_reset', '2026-11-27');
  });

  it('restent finies en semaine et reviennent le dimanche à l’heure prévue, une seule fois', () => {
    applyDueReset(store, at('2026-11-28T10:00:00Z'), config); // samedi
    expect(isDone()).toBe(true);
    applyDueReset(store, at('2026-11-29T01:59:00Z'), config); // dimanche 2 h 59
    expect(isDone()).toBe(true);
    applyDueReset(store, at('2026-11-29T02:00:00Z'), config); // dimanche 3 h
    expect(isDone()).toBe(false);
    store.updateTask(weekly, { done: true });
    applyDueReset(store, at('2026-11-30T10:00:00Z'), config); // lundi
    expect(isDone()).toBe(true);
  });

  it('quittent le tableau si elles étaient finies, y restent sinon', () => {
    const pending = store.createTask({ nameFr: 'Changer les draps', icon: '🛏️', frequency: 'weekly', picked: true });
    store.updateTask(weekly, { picked: true });
    applyDueReset(store, at('2026-11-29T02:00:00Z'), config);
    const picked = (id: number) => store.getBoard().tasks.find((t) => t.id === id)?.picked;
    expect([picked(weekly), picked(pending)]).toEqual([false, true]);
  });

  it('rattrape un dimanche manqué', () => {
    applyDueReset(store, at('2026-12-01T10:00:00Z'), config); // mardi, éteint depuis vendredi
    expect(isDone()).toBe(false);
  });
});
