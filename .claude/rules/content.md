# Contenu : les listes vivent dans `content/`

Une constante qui décrit du **contenu** (ce que la famille voit ou fait) et pas un réglage technique va dans un dossier
`content/`, jamais au milieu d'un fichier de logique :

- `server/content/` si seul le serveur s'en sert : `familyTasks.ts` (`FAMILY_TASK_BATCHES`, `FAMILY_CREWS`),
  `seed.ts` (`SEED_MEMBERS`, `SEED_TASKS`, `SEED_SURPRISES`).
- `shared/content/` si l'écran s'en sert aussi : `challenges.ts` (`TASK_CHALLENGES`, `DEFAULT_CHALLENGES`).

Exemples de contenu : tâches proposées, réglages choisis par la famille, données de départ, défis, surprises.
Restent dans leur fichier : les constantes techniques (`SCHEMA`, `IMAGE_TYPES`, durées d'animation, noms de cookie…)
et les textes d'interface, qui vont tous dans `web/src/common/lib/i18n.ts`.

## Règles
- Un fichier de `content/` ne contient que des données et leurs types : aucune logique, aucun accès à la base.
- Les listes importées une seule fois (`FAMILY_TASK_BATCHES`) ne se modifient pas : on ajoute un nouveau lot à la fin
  (voir CLAUDE.md).
- Le dépôt est public : jamais de prénom d'enfant ni de donnée personnelle dans `content/`.
