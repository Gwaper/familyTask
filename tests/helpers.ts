import { createSqliteStore } from '../server/adapters/sqlite/sqliteStore.ts';
import { seed } from '../server/application/seed.ts';
import type { BoardStore } from '../server/ports/BoardStore.ts';

/** Base SQLite en mémoire avec les données de départ, comme au premier démarrage du serveur. */
export function memoryStore(): BoardStore {
  const store = createSqliteStore(':memory:');
  seed(store);
  return store;
}
