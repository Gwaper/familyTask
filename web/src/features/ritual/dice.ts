import { CREW_ROLES, type Board, type Member } from '../../../../shared/types.ts';

/** Emplacements des points d'un dé (grille 3 × 3, cases de 0 à 8), dans l'ordre où les têtes circulent. */
const PATHS: Record<number, number[]> = {
  4: [0, 2, 8, 6],
  5: [0, 2, 4, 8, 6],
  6: [0, 2, 5, 8, 6, 3],
};
const MAX_HEADS = 6;

/** Membres qui peuvent être tirés : leur rôle est demandé par au moins une tâche choisie. */
export const participants = ({ members, tasks }: Pick<Board, 'members' | 'tasks'>, ids: number[]): Member[] =>
  members.filter((m) => tasks.some((task) => ids.includes(task.id) && CREW_ROLES[task.crew].includes(m.role)));

export interface Head {
  member: Member;
  cell: number;
}

/**
 * Têtes affichées à la place des points, à l'étape `step`. Chacun apparaît autant de fois que les autres
 * (2 ou 3 personnes : 6 têtes) ; au-delà de 6 personnes, elles passent à tour de rôle.
 */
export function headsAt(members: Member[], step: number): Head[] {
  if (members.length === 0) return [];
  const crowded = members.length > MAX_HEADS;
  const count = crowded ? MAX_HEADS : Math.floor(MAX_HEADS / members.length) * members.length;
  return Array.from({ length: count }, (_, i) => ({
    member: members[(crowded ? i + step : i) % members.length],
    cell: PATHS[count][(i + step) % count],
  }));
}
