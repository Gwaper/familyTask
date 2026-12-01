import { CREW_ROLES, LANGS, type Board, type Lang, type MemberRole, type Mode, type Task } from './types.ts';

/** Premier dé : langue prioritaire de la partie, FR ou ES à pile ou face. */
export const drawLang = (random: () => number = Math.random): Lang => LANGS[Math.floor(random() * LANGS.length)];

/** Rôles à tirer : ceux de la tâche en famille, un seul adulte par tâche (quel que soit son type) entre parents. */
const rolesFor = (task: Task, mode: Mode): MemberRole[] => (mode === 'parents' ? ['adult'] : CREW_ROLES[task.crew]);

/**
 * Tirage au sort équilibré des tâches choisies (`ids`) : pour chaque rôle demandé par la tâche,
 * on choisit au hasard parmi les membres de ce rôle qui ont le moins de tâches tirées jusque-là.
 * Un rôle sans aucun membre reste vide. Une tâche liée (`sameAs`) reprend, rôle par rôle, la personne de
 * la tâche suivie (même si celle-ci n'est pas choisie) ; à défaut, elle est tirée normalement.
 * Renvoie id de tâche → ids des membres tirés.
 */
export function drawAssignments(
  board: Pick<Board, 'members' | 'tasks'>,
  ids: number[],
  mode: Mode,
  random: () => number = Math.random,
): Map<number, number[]> {
  const chosen = board.tasks.filter((t) => ids.includes(t.id));
  const load = new Map(board.members.map((m) => [m.id, 0]));
  const count = (id: number): number => load.get(id) ?? 0;
  const assignments = new Map<number, number[]>();

  // Les tâches suivies d'abord, puis celles qui les suivent ; les autres rééquilibrent ensuite.
  const rank = (task: Task): number =>
    task.sameAs !== null ? 1 : chosen.some((t) => t.sameAs === task.id) ? 0 : 2;

  for (const task of [...chosen].sort((a, b) => rank(a) - rank(b))) {
    const leader = board.tasks.find((t) => t.id === task.sameAs);
    const leaderIds = leader ? assignments.get(leader.id) ?? leader.memberIds : [];
    const memberIds: number[] = [];
    for (const role of rolesFor(task, mode)) {
      const candidates = board.members.filter((m) => m.role === role);
      if (candidates.length === 0) continue;
      const min = Math.min(...candidates.map((m) => count(m.id)));
      const least = candidates.filter((m) => count(m.id) === min);
      const chosen = candidates.find((m) => leaderIds.includes(m.id)) ?? least[Math.floor(random() * least.length)];
      load.set(chosen.id, count(chosen.id) + 1);
      memberIds.push(chosen.id);
    }
    assignments.set(task.id, memberIds);
  }
  return assignments;
}
