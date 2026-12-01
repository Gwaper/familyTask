import { nextItem } from '../shared/challenges.ts';
import { isPlaying, isStep } from '../shared/session.ts';
import type { SurpriseFields } from '../shared/types.ts';
import { getBoard, getMeta, setGame, setGarden, setMeta, transaction, type Db } from './db.ts';

/** Surprise du coffre : toutes passent avant de revenir (`meta.surprises` = ids déjà sortis). null si la liste est vide. */
function drawSurprise(db: Db): SurpriseFields | null {
  const { surprises } = getBoard(db);
  if (surprises.length === 0) return null;
  const { item, used } = nextItem(surprises.map((s) => s.id), JSON.parse(getMeta(db, 'surprises') ?? '[]') as number[]);
  setMeta(db, 'surprises', JSON.stringify(used));
  const found = surprises.find((s) => s.id === item);
  return found ? { nameFr: found.nameFr, nameEs: found.nameEs, icon: found.icon } : null;
}

/**
 * À appeler quand une tâche vient d'être finie. Si c'est une étape de la partie : une fleur pousse (jardin).
 * Si c'était la dernière : un animal arrive (jardin) ou une surprise est tirée (coffre).
 * Chaque étape et la fin ne comptent qu'une fois, même si la tâche est remise à faire : le jardin ne perd jamais rien.
 */
export function recordStep(db: Db, taskId: number): void {
  transaction(db, () => {
    const board = getBoard(db);
    const { game, garden } = board;
    const task = board.tasks.find((t) => t.id === taskId);
    if (!task?.done || !isStep(task, game)) return;

    const isNew = !game.finished.includes(taskId);
    const ends = !game.rewarded && !isPlaying(board);
    if (!isNew && !ends) return;
    if (game.universe === 'garden') {
      setGarden(db, { flowers: garden.flowers + Number(isNew), animals: garden.animals + Number(ends) });
    }
    setGame(db, {
      ...game,
      finished: isNew ? [...game.finished, taskId] : game.finished,
      rewarded: game.rewarded || ends,
      surprise: ends && game.universe === 'chest' ? drawSurprise(db) : game.surprise,
    });
  });
}
