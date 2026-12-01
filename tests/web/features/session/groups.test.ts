import { describe, expect, it } from 'vitest';
import { canStart, diceRollers, gameProgress, isPlaying, pickTasks } from '../../../../shared/session.ts';
import { NO_GAME, type Member, type MemberRole, type Task } from '../../../../shared/types.ts';
import { chooserGroups, tasksByAdult } from '../../../../web/src/features/session/groups.ts';

const task = (id: number, patch: Partial<Task> = {}): Task => ({
  id, nameFr: `T${id}`, nameEs: '', icon: '🧸', done: false, frequency: 'once', crew: 'adult',
  sameAs: null, picked: false, lastDone: null, position: id, memberIds: [], ...patch,
});
const member = (id: number, role: MemberRole): Member => ({ id, name: `m${id}`, color: '#000', avatar: '🙂', role, position: id });

describe('chooserGroups', () => {
  it('propose d’abord les restantes puis les hebdomadaires, sans groupe vide', () => {
    const tasks = [task(1), task(2, { frequency: 'weekly' }), task(3, { picked: true, frequency: 'weekly' }), task(4, { picked: true, done: true })];
    expect(chooserGroups(tasks, '2026-12-01').map(([group, list]) => [group, list.map((t) => t.id)])).toEqual([
      ['onBoard', [3]], ['weekly', [2]], ['others', [1]], ['done', [4]],
    ]);
    expect(chooserGroups([task(1)], '2026-12-01').map(([group]) => group)).toEqual(['others']);
  });

  it('met d’abord les hebdomadaires faites il y a le plus longtemps', () => {
    const weekly = (id: number, lastDone: string | null) => task(id, { frequency: 'weekly', lastDone });
    const [[, list]] = chooserGroups([weekly(1, '2026-11-30'), weekly(2, '2026-11-10'), weekly(3, null)], '2026-12-01');
    expect(list.map((t) => t.id)).toEqual([3, 2, 1]);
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

  it('demande au moins une tâche, et un adulte entre parents', () => {
    const board = { tasks, members: [member(1, 'adult')] };
    expect(canStart(board, 'family', [1])).toBe(true);
    expect(canStart(board, 'family', [1, 2])).toBe(true);
    expect(canStart(board, 'parents', [1])).toBe(true);
    expect(canStart(board, 'family', [])).toBe(false);
    expect(canStart(board, 'family', [99])).toBe(false);
    expect(canStart(board, 'parents', [])).toBe(false);
    expect(canStart({ tasks, members: [member(1, 'child')] }, 'parents', [1])).toBe(false);
  });

  it('remet à faire une tâche finie qui est choisie de nouveau', () => {
    expect(pickTasks([task(1, { done: true })], [1])[0]).toMatchObject({ picked: true, done: false });
  });
});

describe('isPlaying', () => {
  const kid = (id: number, done: boolean) => task(id, { crew: 'child_adult', picked: true, done });
  const game = { ...NO_GAME, count: 1, taskIds: [1, 2, 3] };

  it('s’arrête quand les tâches avec un enfant de cette partie sont finies', () => {
    const adult = task(3, { picked: true });
    const leftover = kid(9, false); // restée d'une partie précédente
    expect(isPlaying({ tasks: [kid(1, true), kid(2, false), adult, leftover], game })).toBe(true);
    expect(isPlaying({ tasks: [kid(1, true), kid(2, true), adult, leftover], game })).toBe(false);
  });

  it('compte une étape par tâche avec un enfant de la partie', () => {
    const tasks = [kid(1, true), kid(2, false), task(3, { picked: true, done: true }), kid(9, true)];
    expect(gameProgress({ tasks, game })).toEqual({ done: 1, total: 2 });
    expect(gameProgress({ tasks, game: { ...game, stopped: true } })).toEqual({ done: 0, total: 0 });
    expect(gameProgress({ tasks: [], game })).toEqual({ done: 0, total: 0 });
  });

  it('ne compte pas une partie arrêtée, ni une tâche retirée du tableau', () => {
    expect(isPlaying({ tasks: [kid(1, false)], game: { ...game, stopped: true } })).toBe(false);
    expect(isPlaying({ tasks: [{ ...kid(1, false), picked: false }], game })).toBe(false);
  });
});

describe('diceRollers', () => {
  const ids = (children: number[], count: number) =>
    diceRollers([member(1, 'adult'), ...children.map((id) => member(id, 'child'))], count).map((m) => m?.id);

  it('donne un dé à chaque enfant et échange à la partie suivante', () => {
    expect(ids([2, 3], 0)).toEqual([2, 3]);
    expect(ids([2, 3], 1)).toEqual([3, 2]);
    expect(ids([2, 3], 2)).toEqual([2, 3]);
  });

  it('un enfant seul lance les deux dés ; sans enfant, personne n’est désigné', () => {
    expect(ids([2], 5)).toEqual([2, 2]);
    expect(ids([], 0)).toEqual([undefined, undefined]);
  });
});
