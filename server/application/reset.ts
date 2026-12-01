import { dueResetDate, lastSunday, type ResetConfig } from '../domain/reset.ts';
import type { BoardStore } from '../ports/BoardStore.ts';

/**
 * Applique la remise à zéro si la dernière a été manquée (rattrapage au démarrage compris).
 * Les tâches hebdomadaires ne reviennent que si un dimanche est passé depuis la précédente.
 * Renvoie true si une remise à zéro a eu lieu.
 */
export function applyDueReset(store: BoardStore, now: Date, config: ResetConfig): boolean {
  const due = dueResetDate(now, config);
  const last = store.getMeta('last_reset');
  if (last !== undefined && last >= due) return false;
  store.transaction(() => {
    store.resetTasks('daily');
    if (last === undefined || last < lastSunday(due)) store.resetTasks('weekly');
    store.setMeta('last_reset', due);
  });
  return true;
}
