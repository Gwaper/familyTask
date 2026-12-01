---
name: cas-usage
description: Ajouter une règle ou une action côté serveur (nouveau comportement du tableau, de la partie, de la remise à zéro) en respectant l'architecture hexagonale - cas d'usage dans server/application, méthode BoardStore si besoin, route HTTP, appel depuis l'écran et tests.
---

# Ajouter un cas d'usage

1. **Règle pure ?** Si elle sert aussi à l'écran → fonction dans `shared/` ; sinon → `server/domain/`.
   Test dans `tests/` (même chemin).
2. **Nouvelle lecture ou écriture en base ?** Méthode dans `server/ports/BoardStore.ts` (vocabulaire métier, pas SQL),
   implémentée dans `server/adapters/sqlite/sqliteStore.ts`, testée dans `tests/server/adapters/sqlite/`.
   Nouvelle colonne : `addColumnIfMissing`, et schéma mis à jour dans `CLAUDE.md`.
3. **Cas d'usage** : fonction `nomAction(store: BoardStore, …)` dans `server/application/<thème>.ts`.
   Plusieurs écritures liées → `store.transaction(() => …)`. Test avec `memoryStore()` dans
   `tests/server/application/<thème>.test.ts`.
   Simple CRUD sans règle → pas de cas d'usage, la route appelle le store directement.
4. **Route** dans `server/adapters/http/app.ts`, corps lu dans `validate.ts` ; test (codes HTTP + JSON) dans
   `tests/server/adapters/http/app.test.ts`. Documenter la route dans la section API de `CLAUDE.md`.
5. **Écran** : fonction dans `api.ts` (front), appelée via `mutate`.
6. `npm test` (y compris `tests/architecture.test.ts`) et `npx tsc`.
