import type { TaskFields } from '../../shared/types.ts';
import type { BoardStore } from '../ports/BoardStore.ts';
import { recordStep } from './universe.ts';

/**
 * Modifie une tâche. Quand elle passe à « fini » ou revient « à faire », note le jour (`recordDone`) ;
 * finie, elle peut aussi faire avancer la partie (`recordStep`). Renvoie false si la tâche n'existe pas.
 */
export function updateTask(store: BoardStore, id: number, fields: Partial<TaskFields>, today: string): boolean {
  const wasDone = store.getBoard().tasks.find((t) => t.id === id)?.done;
  if (!store.updateTask(id, fields)) return false;
  if (fields.done !== undefined && fields.done !== wasDone) store.recordDone(id, fields.done, today);
  if (fields.done) recordStep(store, id);
  return true;
}
