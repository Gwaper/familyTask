# Architecture du backend : hexagonale

## Couches et sens des dépendances
```
server/adapters/  ──►  server/application/  ──►  server/ports/ + server/domain/ + shared/
      ▲                                                    ▲
server/index.ts (assemblage)                    server/content/ (listes, lues par application/)
```
- Une couche n'importe **jamais** une couche placée avant elle : `application/` n'importe rien de `adapters/`,
  `domain/` et `shared/` n'importent ni `application/` ni `adapters/`.
- `node:sqlite` n'apparaît que dans `server/adapters/sqlite/`. `hono` n'apparaît que dans `server/adapters/http/`
  et dans `server/index.ts`.
- `server/index.ts` est le seul endroit qui assemble les morceaux (store SQLite, cas d'usage, app Hono, minuterie).
- Ces frontières sont vérifiées par `tests/architecture.test.ts` : s'il échoue, corriger l'import, jamais le test.

## Où mettre quoi
| Besoin | Endroit |
|---|---|
| Règle métier pure, utile aussi à l'écran | `shared/` (le front l'importe) |
| Règle métier pure, propre au serveur | `server/domain/` |
| Action qui lit ou écrit le tableau en appliquant une règle | fonction dans `server/application/`, qui reçoit `store: BoardStore` |
| Nouvelle lecture ou écriture en base | méthode ajoutée à `BoardStore` (`server/ports/`) **et** à `createSqliteStore` |
| Nouvelle route | `server/adapters/http/app.ts` ; lecture du corps dans `validate.ts` |
| Liste de contenu (tâches, réglages, défis…) | voir `content.md` |

## Règles
- Les cas d'usage ne parlent qu'au port `BoardStore` ; ils ne connaissent ni SQL, ni JSON de `meta` spécifique au
  stockage (`setGame`, `setGarden` le cachent), ni HTTP.
- Pas de cas d'usage « passe-plat » : une route CRUD simple appelle directement le store. On crée une fonction dans
  `application/` seulement quand il y a une règle (plusieurs écritures liées, tirage, état de la partie…).
- Plusieurs écritures liées passent par `store.transaction(...)`. Elle est réentrante : une méthode du store qui ouvre
  sa propre transaction peut être appelée dans une autre.
- Le comportement de l'API ne change pas sans le dire : routes, codes de réponse et forme du JSON restent stables.
