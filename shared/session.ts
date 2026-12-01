import { CREW_ROLES, type Board, type Mode, type Task } from './types.ts';

/** Tâche à laquelle un enfant participe. */
export const withChild = (task: Task): boolean => CREW_ROLES[task.crew].includes('child');

/**
 * Peut-on lancer cette session ? Au moins une tâche, toutes existantes ; en famille, au moins une avec un
 * enfant ; entre parents, au moins un adulte parmi les membres.
 */
export function canStart({ tasks, members }: Pick<Board, 'tasks' | 'members'>, mode: Mode, ids: number[]): boolean {
  const chosen = tasks.filter((task) => ids.includes(task.id));
  if (ids.length === 0 || chosen.length !== new Set(ids).size) return false;
  return mode === 'family' ? chosen.some(withChild) : members.some((m) => m.role === 'adult');
}

/**
 * Pose les tâches choisies sur le tableau, dans « À faire ». Celles déjà finies le quittent ;
 * celles encore à faire y restent, avec leurs personnes.
 */
export const pickTasks = (tasks: Task[], ids: number[]): Task[] =>
  tasks.map((task) => {
    if (ids.includes(task.id)) return { ...task, picked: true, done: false };
    return task.done ? { ...task, picked: false } : task;
  });
