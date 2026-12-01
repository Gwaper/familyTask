import { normalizeName } from '../../shared/challenges.ts';
import { canFollow } from '../../shared/links.ts';
import { FAMILY_CREWS, FAMILY_TASK_BATCHES } from '../content/familyTasks.ts';
import type { BoardStore } from '../ports/BoardStore.ts';

/**
 * Ajoute une seule fois, lot par lot, les tâches de la famille absentes du tableau (comparées par nom français).
 * Les tâches existantes ne sont ni modifiées ni supprimées, et une tâche supprimée ensuite ne revient pas.
 * Renvoie le nombre de tâches ajoutées.
 */
export function importFamilyTasks(store: BoardStore): number {
  const imported = Number(store.getMeta('family_tasks') ?? 0);
  if (imported >= FAMILY_TASK_BATCHES.length) return 0;
  return store.transaction(() => {
    let added = 0;
    for (const { sameAsName, ...input } of FAMILY_TASK_BATCHES.slice(imported).flat()) {
      const { tasks } = store.getBoard();
      const find = (name: string) => tasks.find((t) => normalizeName(t.nameFr) === normalizeName(name));
      if (find(input.nameFr)) continue;
      const leader = sameAsName === undefined ? undefined : find(sameAsName);
      store.createTask({ ...input, sameAs: leader && canFollow(tasks, undefined, leader.id) ? leader.id : null });
      added++;
    }
    store.setMeta('family_tasks', String(FAMILY_TASK_BATCHES.length));
    return added;
  });
}

/**
 * Applique une seule fois les réglages `FAMILY_CREWS`, après l'import. Seules les tâches encore sur « Un adulte »
 * changent : un autre réglage déjà choisi est gardé. Renvoie le nombre de tâches modifiées.
 */
export function applyFamilyCrews(store: BoardStore): number {
  if (store.getMeta('family_crews')) return 0;
  return store.transaction(() => {
    const crews = new Map(Object.entries(FAMILY_CREWS).map(([name, crew]) => [normalizeName(name), crew]));
    let changed = 0;
    for (const task of store.getBoard().tasks) {
      const crew = crews.get(normalizeName(task.nameFr));
      if (!crew || task.crew !== 'adult') continue;
      store.updateTask(task.id, { crew });
      changed++;
    }
    store.setMeta('family_crews', '1');
    return changed;
  });
}
