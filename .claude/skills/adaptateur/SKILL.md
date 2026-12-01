---
name: adaptateur
description: Créer ou étendre un adaptateur (stockage SQLite, HTTP, service externe comme un envoi de notification) derrière un port, sans que les cas d'usage connaissent la technologie utilisée.
---

# Créer ou étendre un adaptateur

1. **Port** : décrire le besoin comme une interface dans `server/ports/` (ex. `BoardStore`), avec le vocabulaire
   métier ; aucun type de librairie (`DatabaseSync`, `Context` de Hono…) dans la signature.
2. **Adaptateur** : l'implémenter dans `server/adapters/<techno>/`. C'est le seul endroit où la librairie technique
   est importée (vérifié par `tests/architecture.test.ts`).
3. **Assemblage** : créer l'adaptateur et le passer aux cas d'usage dans `server/index.ts` (et dans
   `tests/helpers.ts` si les tests en ont besoin).
4. **Tests** de l'adaptateur dans `tests/server/adapters/<techno>/`.
5. **SQLite** : jamais de suppression ni de renommage de colonne ; ajout via `addColumnIfMissing` (les bases
   existantes sont migrées au démarrage) ; une conversion de données ne s'exécute qu'une fois.
6. Variables d'environnement : lues uniquement dans `server/index.ts`, puis passées en paramètre.
