import { beforeEach, describe, expect, it } from 'vitest';
import { pickTasks } from '../../../shared/session.ts';
import { startSession } from '../../../server/application/session.ts';
import type { BoardStore } from '../../../server/ports/BoardStore.ts';
import { memoryStore } from '../../helpers.ts';

let store: BoardStore;
const task = (id: number) => store.getBoard().tasks.find((t) => t.id === id);

beforeEach(() => {
  store = memoryStore();
});

describe('startSession', () => {
  it('démarre une session : choisies tirées au sort, finies retirées, restantes inchangées', () => {
    const [papa, maman] = store.getBoard().members.map((m) => m.id);
    const [chosen, finished] = store.getBoard().tasks.map((t) => t.id);
    const left = store.createTask({ nameFr: 'Faire les courses', icon: '🛒', picked: true });
    store.updateTask(chosen, { done: true });
    store.updateTask(finished, { done: true, picked: true });
    store.setTaskMembers(chosen, [papa, maman]);
    store.setTaskMembers(left, [papa, maman]);
    const expected = pickTasks(store.getBoard().tasks, [chosen]).map((t) => [t.id, t.picked, t.done]);

    const assignments = startSession(store, 'parents', [chosen]);
    expect([...assignments.keys()]).toEqual([chosen]);
    // Le serveur et la mise à jour optimiste de l'écran appliquent la même règle.
    expect(store.getBoard().tasks.map((t) => [t.id, t.picked, t.done])).toEqual(expected);
    expect(expected).toEqual([[chosen, true, false], [finished, false, true], [left, true, false]]);
    expect(task(chosen)?.memberIds).toEqual(assignments.get(chosen));
    expect(task(left)?.memberIds).toEqual([papa, maman]);
    expect(store.getBoard()).toMatchObject({ mode: 'parents', lang: 'fr' });
  });
});
