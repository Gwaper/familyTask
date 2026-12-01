import { describe, expect, it } from 'vitest';
import { daysBetween, isDate, isDue, localDate, oldestFirst } from '../../shared/due.ts';
import type { Task } from '../../shared/types.ts';

const TODAY = '2026-12-01';
const task = (patch: Partial<Task> = {}): Task => ({
  id: 1, nameFr: 'T', nameEs: '', icon: '🧸', done: false, frequency: 'weekly', crew: 'adult',
  sameAs: null, picked: false, lastDone: null, position: 0, memberIds: [], ...patch,
});

describe('dates', () => {
  it('compte les jours du calendrier, aussi au changement d’heure, de mois et d’année', () => {
    expect(daysBetween('2026-11-30', TODAY)).toBe(1);
    expect(daysBetween(TODAY, TODAY)).toBe(0);
    expect(daysBetween('2026-12-05', TODAY)).toBe(0); // date à venir
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2); // heure d'hiver le 25
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('donne la date de l’appareil et refuse les dates impossibles', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(['2026-12-01', '2028-02-29'].every(isDate)).toBe(true);
    expect(['2026-02-30', '2026-13-01', '01/12/2026', '2026-12-1', ''].some(isDate)).toBe(false);
  });
});

describe('isDue', () => {
  it('rappelle une tâche hebdomadaire à partir du 7e jour, ou sans date connue', () => {
    expect(isDue(task({ lastDone: '2026-11-25' }), TODAY)).toBe(false); // 6 jours
    expect(isDue(task({ lastDone: '2026-11-24' }), TODAY)).toBe(true); // 7 jours
    expect(isDue(task(), TODAY)).toBe(true);
  });

  it('ne rappelle ni une tâche finie, ni une tâche d’une autre fréquence', () => {
    expect(isDue(task({ done: true }), TODAY)).toBe(false);
    expect(isDue(task({ frequency: 'daily' }), TODAY)).toBe(false);
    expect(isDue(task({ frequency: 'once' }), TODAY)).toBe(false);
  });
});

describe('oldestFirst', () => {
  it('met en premier les tâches sans date, puis les plus anciennes', () => {
    const tasks = [task({ id: 1, lastDone: '2026-11-30' }), task({ id: 2 }), task({ id: 3, lastDone: '2026-11-10' }), task({ id: 4 })];
    expect(oldestFirst(tasks, TODAY).map((t) => t.id)).toEqual([2, 4, 3, 1]);
  });
});
