import { SEED_MEMBERS, SEED_SURPRISES, SEED_TASKS } from '../content/seed.ts';
import type { BoardStore } from '../ports/BoardStore.ts';

/**
 * Données de départ, ajoutées une seule fois chacune : on ne recrée rien si la famille vide ensuite le tableau
 * ou supprime les surprises.
 */
export function seed(store: BoardStore): void {
  store.transaction(() => {
    if (!store.getMeta('seeded')) {
      for (const member of SEED_MEMBERS) store.createMember(member);
      for (const task of SEED_TASKS) store.createTask(task);
      store.setMeta('seeded', '1');
    }
    if (!store.getMeta('surprises_seeded')) {
      for (const surprise of SEED_SURPRISES) store.createSurprise(surprise);
      store.setMeta('surprises_seeded', '1');
    }
  });
}
