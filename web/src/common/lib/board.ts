import type { Board, Member, Task } from '../../../../shared/types.ts';

/** Fonctions pures de mise à jour du tableau, utilisées pour les mises à jour optimistes. */

export const patchTask = (board: Board, id: number, patch: Partial<Task>): Board => ({
  ...board,
  tasks: board.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
});

export const toggleId = (ids: number[], id: number): number[] =>
  ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];

/** Membres attribués à une tâche, dans l'ordre d'affichage des membres. */
export const assignedMembers = (board: Board, task: Task): Member[] =>
  board.members.filter((member) => task.memberIds.includes(member.id));
