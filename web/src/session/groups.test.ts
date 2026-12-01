import { describe, expect, it } from 'vitest';
import { canStart, pickTasks } from '../../../shared/session.ts';
import type { Member, MemberRole, Task } from '../../../shared/types.ts';
import { chooserGroups, tasksByAdult } from './groups.ts';

const task = (id: number, patch: Partial<Task> = {}): Task => ({
  id, nameFr: `T${id}`, nameEs: '', icon: '🧸', done: false, frequency: 'once', crew: 'adult',
  sameAs: null, picked: false, position: id, memberIds: [], ...patch,
});
const member = (id: number, role: MemberRole): Member => ({ id, name: `m${id}`, color: '#000', avatar: '🙂', role, position: id });

describe('chooserGroups', () => {
  it('propose d’abord les restantes puis les hebdomadaires, sans groupe vide', () => {
    const tasks = [task(1), task(2, { frequency: 'weekly' }), task(3, { picked: true, frequency: 'weekly' }), task(4, { picked: true, done: true })];
    expect(chooserGroups(tasks).map(([group, list]) => [group, list.map((t) => t.id)])).toEqual([
      ['onBoard', [3]], ['weekly', [2]], ['others', [1]], ['done', [4]],
    ]);
    expect(chooserGroups([task(1)]).map(([group]) => group)).toEqual(['others']);
  });
});

describe('tasksByAdult', () => {
  it('range les tâches du tableau par adulte et garde à part celles sans adulte', () => {
    const tasks = [
      task(1, { picked: true, memberIds: [1] }), task(2, { picked: true, memberIds: [3, 2] }),
      task(3, { picked: true, memberIds: [3] }), task(4, { memberIds: [1] }),
    ];
    const result = tasksByAdult({ members: [member(1, 'adult'), member(2, 'adult'), member(3, 'child')], tasks });
    expect(result.adults.map((g) => g.tasks.map((t) => t.id))).toEqual([[1], [2]]);
    expect(result.unassigned.map((t) => t.id)).toEqual([3]);
  });
});

describe('canStart et pickTasks', () => {
  const tasks = [task(1), task(2, { crew: 'child_adult' })];

  it('demande une tâche avec un enfant en famille, et un adulte entre parents', () => {
    const board = { tasks, members: [member(1, 'adult')] };
    expect(canStart(board, 'family', [1])).toBe(false);
    expect(canStart(board, 'family', [1, 2])).toBe(true);
    expect(canStart(board, 'parents', [1])).toBe(true);
    expect(canStart(board, 'parents', [])).toBe(false);
    expect(canStart({ tasks, members: [member(1, 'child')] }, 'parents', [1])).toBe(false);
  });

  it('remet à faire une tâche finie qui est choisie de nouveau', () => {
    expect(pickTasks([task(1, { done: true })], [1])[0]).toMatchObject({ picked: true, done: false });
  });
});
