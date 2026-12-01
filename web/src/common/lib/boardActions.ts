import type { TaskFields } from '../../../../shared/types.ts';
import { api } from './api.ts';
import { patchTask } from './board.ts';
import type { Mutate } from './useBoard.ts';

/** Modifie une tâche : l'écran change tout de suite, puis le serveur confirme (ou corrige au rechargement). */
export const saveTask = (mutate: Mutate, id: number, patch: Partial<TaskFields>): Promise<void> =>
  mutate(() => api.updateTask(id, patch), (board) => patchTask(board, id, patch));
