# Tests : tous dans `tests/`

- Aucun fichier `*.test.ts` à côté des sources : tous les tests sont dans `tests/`, avec la même arborescence que le code
  testé (`web/src/` devient `tests/web/`).
  - `server/application/session.ts` → `tests/server/application/session.test.ts`
  - `shared/draw.ts` → `tests/shared/draw.test.ts`
  - `web/src/features/ritual/cards.ts` → `tests/web/features/ritual/cards.test.ts`
- `npm test` lance vitest sur `tests/**/*.test.ts` (`vitest.config.ts`).
- Base de test : `memoryStore()` de `tests/helpers.ts` (SQLite en mémoire + données de départ, comme un premier
  démarrage). Un test qui doit relire la base sur disque utilise un fichier temporaire et `createSqliteStore(file)`.
- Les cas d'usage se testent avec le store, sans passer par HTTP ; `tests/server/adapters/http/app.test.ts` vérifie les
  routes (codes de réponse, validation, code famille).
- Un bug : d'abord un test qui le reproduit, puis la correction.
- Avant de terminer : `npm test` et `npx tsc` passent sans erreur.
