import { nextItem } from '../../shared/challenges.ts';
import { isPlaying, isStep } from '../../shared/session.ts';
import type { SurpriseFields } from '../../shared/types.ts';
import type { BoardStore } from '../ports/BoardStore.ts';

/** Surprise du coffre : toutes passent avant de revenir (`meta.surprises` = ids déjà sortis). null si la liste est vide. */
function drawSurprise(store: BoardStore): SurpriseFields | null {
  const { surprises } = store.getBoard();
  if (surprises.length === 0) return null;
  const { item, used } = nextItem(surprises.map((s) => s.id), JSON.parse(store.getMeta('surprises') ?? '[]') as number[]);
  store.setMeta('surprises', JSON.stringify(used));
  const found = surprises.find((s) => s.id === item);
  return found ? { nameFr: found.nameFr, nameEs: found.nameEs, icon: found.icon } : null;
}

/**
 * À appeler quand une tâche vient d'être finie. Si c'est une étape de la partie : une fleur pousse (jardin).
 * Si c'était la dernière : un animal arrive (jardin) ou une surprise est tirée (coffre).
 * Chaque étape et la fin ne comptent qu'une fois, même si la tâche est remise à faire : le jardin ne perd jamais rien.
 */
export function recordStep(store: BoardStore, taskId: number): void {
  store.transaction(() => {
    const board = store.getBoard();
    const { game, garden } = board;
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task?.done || !isStep(task, game)) return;

    const isNew = !game.finished.includes(taskId);
    const ends = !game.rewarded && !isPlaying(board);
    if (!isNew && !ends) return;
    if (game.universe === 'garden') {
      store.setGarden({ flowers: garden.flowers + Number(isNew), animals: garden.animals + Number(ends) });
    }
    store.setGame({
      ...game,
      finished: isNew ? [...game.finished, taskId] : game.finished,
      rewarded: game.rewarded || ends,
      surprise: ends && game.universe === 'chest' ? drawSurprise(store) : game.surprise,
    });
  });
}
