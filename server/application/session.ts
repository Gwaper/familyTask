import { challengesFor, nextChallenge, pickFunTask } from '../../shared/challenges.ts';
import { drawAssignments } from '../../shared/draw.ts';
import { nextUniverse } from '../../shared/session.ts';
import { NO_GAME, type Lang, type Mode } from '../../shared/types.ts';
import type { BoardStore } from '../ports/BoardStore.ts';

/** Arrête la partie en cours ; ses tâches restent sur le tableau. */
export const stopGame = (store: BoardStore): void => store.setGame({ ...store.getBoard().game, stopped: true });

/**
 * Démarre une session : pose les tâches choisies sur le tableau (même règle que `pickTasks`) et les tire au sort,
 * en une seule transaction. `lang` : langue tirée en famille ; undefined entre parents (langue inchangée).
 */
export function startSession(store: BoardStore, mode: Mode, ids: number[], lang?: Lang): Map<number, number[]> {
  return store.transaction(() => {
    store.placeOnBoard(ids);
    store.setMeta('mode', mode);
    if (lang) store.setMeta('lang', lang);
    if (mode === 'family') {
      // Tire aussi la tâche du dé rigolo ; aucune si la partie n'a pas de tâche avec un enfant.
      const { tasks, game: last } = store.getBoard();
      const taskId = pickFunTask(tasks, ids);
      const fun = taskId === null ? null : { taskId, challenge: null };
      store.setGame({ ...NO_GAME, count: last.count + 1, taskIds: ids, fun, universe: nextUniverse(last, taskId !== null) });
    } else {
      stopGame(store);
    }
    const assignments = drawAssignments(store.getBoard(), ids, mode);
    assignments.forEach((memberIds, taskId) => store.setTaskMembers(taskId, memberIds));
    return assignments;
  });
}

/**
 * Lance le dé rigolo et renvoie le rang du défi (le même si le dé a déjà été lancé, par exemple sur un autre écran).
 * null si la partie n'a pas de dé à lancer. `meta.challenges` retient les défis sortis : { id de tâche: rangs }.
 */
export function rollChallenge(store: BoardStore): number | null {
  const { game, tasks } = store.getBoard();
  const { fun } = game;
  if (!fun || game.stopped) return null;
  if (fun.challenge !== null) return fun.challenge;
  const task = tasks.find((t) => t.id === fun.taskId);
  if (!task || !task.picked || task.done) return null;
  return store.transaction(() => {
    const history = JSON.parse(store.getMeta('challenges') ?? '{}') as Record<string, number[]>;
    const { challenge, used } = nextChallenge(history[task.id] ?? [], challengesFor(task).length);
    store.setMeta('challenges', JSON.stringify({ ...history, [task.id]: used }));
    store.setGame({ ...game, fun: { ...fun, challenge } });
    return challenge;
  });
}
