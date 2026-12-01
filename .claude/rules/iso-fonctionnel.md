# Refacto = aucun changement de comportement

Une refacto ne change rien de ce que l'on voit ou de ce que l'API renvoie :
routes, méthodes, payloads, codes HTTP, messages d'erreur (`{ error: 'invalid body' }`, `{ error: 'not found' }`…),
JSON de `GET /api/board`, schéma SQLite, textes, sons, animations et leurs durées.

## Avant
- `npm test` : noter le nombre de tests.
- Si une route ou un comportement touché n'a pas de test, écrire d'abord un test de caractérisation qui passe sur la
  version actuelle (skill `tests-caracterisation`).

## Après
- Même nombre de tests (plus les nouveaux), tous verts ; `npx tsc` ; `npm run build`.
- Back touché : `GET /api/board` identique sur une copie de `data/kanban` (avant / après).
- Front touché : il n'existe pas de test de composant. Lister dans la PR le parcours vérifié à la main :
  partie en famille (choix des tâches, deux dés, dé rigolo, tâches finies, fête), session parents, vue gestion.

## Toujours
- Petit lot, une PR (ou un commit) par lot, réversible avec `git revert`.
- Pas de montée de version majeure de dépendance dans une refacto.
- Tout risque de changement de comportement est signalé explicitement, jamais glissé en silence.
