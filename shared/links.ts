import type { Task } from './types.ts';

/**
 * Une tâche peut-elle suivre le tirage d'une autre (« même personne que ») ? Un seul niveau de lien :
 * la tâche suivie n'en suit aucune, et une tâche déjà suivie ne peut pas en suivre une autre.
 * `id` vaut undefined pour une tâche en cours de création.
 */
export function canFollow(tasks: Task[], id: number | undefined, leaderId: number): boolean {
  const leader = tasks.find((t) => t.id === leaderId);
  if (!leader || leader.id === id || leader.sameAs !== null) return false;
  return id === undefined || !tasks.some((t) => t.sameAs === id);
}
