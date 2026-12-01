import { CREW_ROLES, UNIVERSES, type Board, type Game, type Member, type Mode, type Task, type Universe } from './types.ts';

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

/** Étape de la partie : une tâche avec un enfant choisie pour elle et encore sur le tableau, si elle n'est pas arrêtée. */
export const isStep = (task: Task, game: Game): boolean =>
  !game.stopped && game.taskIds.includes(task.id) && task.picked && withChild(task);

/** Univers de la prochaine partie : le suivant dans l'ordre, quel que soit le temps écoulé. */
export const nextUniverse = (game: Game): Universe =>
  game.count === 0 ? UNIVERSES[0] : UNIVERSES[(UNIVERSES.indexOf(game.universe) + 1) % UNIVERSES.length];

export interface Progress {
  done: number;
  total: number;
}

/** Avancée de la partie (les tâches d'adulte ne comptent pas). Aucune étape si elle est arrêtée. */
export function gameProgress({ tasks, game }: Pick<Board, 'tasks' | 'game'>): Progress {
  const steps = tasks.filter((task) => isStep(task, game));
  return { done: steps.filter((task) => task.done).length, total: steps.length };
}

/** La partie continue tant qu'il reste une étape. */
export function isPlaying(board: Pick<Board, 'tasks' | 'game'>): boolean {
  const { done, total } = gameProgress(board);
  return done < total;
}

/** Enfants qui lancent le dé de la langue et celui des tâches : ils échangent à chaque partie (un seul lance les deux). */
export function diceRollers(members: Member[], gameCount: number): [Member | undefined, Member | undefined] {
  const children = members.filter((m) => m.role === 'child');
  return [children[gameCount % children.length], children[(gameCount + 1) % children.length]];
}
