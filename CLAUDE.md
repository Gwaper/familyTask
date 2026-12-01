# Kanban familial — notes projet

Tableau de tâches familial bilingue FR/ES, 2 colonnes (« À faire / Por hacer », « Fini ! / ¡Terminado! »),
utilisé chaque jour comme rituel sur un écran partagé, y compris par des enfants qui ne lisent pas.

## Commandes
- `npm install` (Node 24+) · `npm run dev` (serveur sur :8090 + Vite) · `npm start` (serveur seul, sert `dist/web`)
- `npm test` (Vitest, dossier `tests/`) · `npx tsc` (vérification des types ; pas de lint) · `npm run build` (tsc + Vite → `dist/web`)
- Un seul package npm (pas de monorepo) : `server/` (Hono), `shared/` (commun front/back), `web/` (React), `tests/`.

## Décisions validées
- Appareils : tablette Android, iPad, TV, PC tactile → la flèche sur chaque carte est l'alternative au drag & drop.
- Remise à zéro quotidienne : `RESET_TIME=03:00`, fuseau `Europe/Paris`.
- Port : `PORT=8090` en local, `8080` dans l'image Docker (port attendu par Fly.io). Données dans `/data/kanban` (`kanban.db` + `photos/`).
- Hébergement : Fly.io (`fly.toml`, région `cdg`, volume `kanban_data`, machine arrêtée hors usage). Comparatif : `docs/hebergement.md`.
- Déploiement : `.github/workflows/deploy.yml` (tests sur chaque PR, tests + `flyctl deploy` sur chaque push sur `main`, secret `FLY_API_TOKEN`).
- Accès : `FAMILY_CODE` (secret Fly) ; `POST /api/login` pose un cookie HttpOnly (empreinte SHA-256 du code). Sans code : accès libre.
- Le conteneur démarre en root uniquement pour `chown` le volume, puis passe à `node` (`setpriv`).
- En local sur Mac : `docker-compose.yml` publie simplement le port.
- Sessions : on choisit d'abord les tâches par images (`session/TaskChooser.tsx`), puis seules celles-ci sont tirées au sort. Elles sont posées sur le tableau (`tasks.picked`), qui n'affiche rien d'autre. À la session suivante, les tâches finies le quittent ; celles encore à faire y restent avec leurs personnes (✕ dans le choix pour les retirer). Règles partagées serveur / écran : `canStart` et `pickTasks` (`shared/session.ts`). Une partie en famille peut n'avoir aucune tâche avec un enfant : elle n'a alors ni univers, ni dé rigolo, ni fête, et n'use pas le tour d'un univers.
- Session parents (bouton « Parents » près de ⚙️, `meta.mode`, `parents/Parents.tsx`) : un seul adulte par tâche quel que soit `crew`, résultat immédiat, listes à cocher, français en premier. Ni dés, ni sons, ni confettis, ni voix ; `lang` et `crew` ne changent pas. Tous les écrans affichent le même mode ; « Mode famille » pour revenir.
- Serveur injoignable : message affiché (`Offline` dans `App.tsx`, aussi sur l'écran de chargement), nouvel essai à chaque polling. Jamais d'échec silencieux.
- Cache : la page et `sw.js` sont en `no-cache` (toujours vérifiés), les fichiers versionnés de `/assets` sont gardés. Sans cela, le navigateur peut garder une ancienne version après une mise en ligne.
- Objectif : des parties de 30 min maximum pour habituer des enfants de moins de 5 ans à participer ; on joue ensemble, sans compétition ni classement.
- Tirage au sort : à partir du choix des tâches (`POST /api/draw`), pas à la remise à zéro. En famille, le dé 🎲 ouvre ce choix. Le tirage remplace les attributions des tâches choisies (1 personne par rôle, équilibré : la moins chargée du rôle, égalités au hasard) ; l'attribution manuelle reste possible.
- Fréquences : de temps en temps (`once`, jamais remise à zéro), tous les jours, une fois par semaine (remise à zéro le dimanche à `RESET_TIME`).
- Rappel des tâches hebdomadaires (`shared/due.ts`, `DueBadge.tsx`) : `lastDone` note le jour (fuseau de la famille) où une tâche est finie. Annuler le jour même remet la date d'avant (`prev_done`) ; la remise à zéro et les sessions ne changent pas la date. Simple cloche 🔔, sans texte, à partir de 7 jours ou sans date connue (post-it, en haut à droite ; choix des tâches, session parents, ⚙️). Sur le dé et « Nouveau tirage », un chiffre compte celles qui ne sont pas sur le tableau. La plus ancienne est proposée en premier. Date modifiable dans ⚙️. Toujours jaune doux, jamais rouge.
- Tâches liées (`sameAs`, « Même personne que ») : au tirage, la tâche reprend, rôle par rôle, la personne de la tâche suivie (même si elle n'est pas choisie). Un seul niveau de lien (`canFollow`, partagé serveur / formulaire). L'attribution manuelle ne se propage pas.
- Les 13 tâches de la famille (`server/content/familyTasks.ts`, import : `server/application/familyTasks.ts`) sont importées par lots, une seule fois chacun, au démarrage du serveur (`meta.family_tasks` = nombre de lots importés ; nouvelle tâche = nouveau lot) : seules celles dont le nom français est absent sont ajoutées ; rien n'est modifié ni supprimé. Changer la liste ensuite n'a aucun effet sur une base déjà importée.
- Réglages « Qui peut la faire ? » choisis par la famille (`applyFamilyCrews`, `meta.family_crews`) : appliqués une seule fois au démarrage, après l'import, et seulement aux tâches encore sur « Un adulte ».
- Les prénoms des enfants ne sont jamais écrits dans le dépôt (public) : ils viennent de ⚙️.
- Deux grands dés au milieu du tableau pendant le tirage (`features/ritual/DiceRoll.tsx`) : le premier tire la langue prioritaire de la partie (FR ou ES, `meta.lang`), le second montre la répartition : pendant qu'il tourne, ses points deviennent les têtes des participants, qui circulent d'un emplacement à l'autre en restant droites (`ritual/dice.ts`) ; les points reviennent à l'arrêt. Titres principaux dans cette langue, l'autre en secondaire (`ordered` dans `i18n.ts`), dans la vue rituel seulement. Gerbe de confettis et son à l'arrêt de chaque dé.
- Un dé par enfant (`diceRollers`) : chaque dé attend que l'enfant affiché au-dessus (appelé par son prénom à voix haute) le touche. Les enfants échangent leurs dés à chaque partie (`meta.game.count`) ; un enfant seul lance les deux. Le serveur fait les deux tirages au premier lancer ; « Annuler » n'est possible qu'avant.
- Fin de partie (`isPlaying`, `ritual/Party.tsx`) : la fête démarre quand les tâches avec un enfant choisies pour cette partie sont finies. Les tâches d'adulte et celles restées d'une partie précédente ne comptent pas. « On s'arrête là » (avec confirmation) lance une petite fête ; les tâches restantes sont gardées. Une session parents arrête aussi la partie, sans toucher à l'ordre des enfants.
- Univers (`ritual/Adventure.tsx`, `server/application/universe.ts`) : un par partie, à tour de rôle (chats → jardin → coffre → tope-là ; `nextUniverse`), en bas du tableau. Même règle pour tous : une tâche finie avec un enfant = une étape (`gameProgress`), tout est fini = la fête. Textes : `UNIVERSE_TEXTS`.
  - Chats : Pastis et Mantequilla avancent vers leur maison (miaou). Un chat est blanc à petites taches noires, l'autre marron ; rien ne dit lequel est lequel.
  - Jardin : une fleur par étape, un animal à la fin. Gardé d'une partie à l'autre (`meta.garden`), il ne perd jamais rien ; l'écran montre les plus récents. Chaque étape et chaque fin ne comptent qu'une fois (`game.finished`, `game.rewarded`).
  - Coffre : un cadenas par étape ; à la fin, une surprise de 2 ou 3 minutes tirée dans la liste de ⚙️ (table `surprises`). Toutes passent avant de revenir (`meta.surprises`). Pas de surprise si on s'arrête avant la fin.
  - Tope-là : une grande main à taper après chaque étape (elle se ferme seule après 10 s).
- Dé rigolo (`shared/challenges.ts`, défis dans `shared/content/challenges.ts`, `ritual/FunDie.tsx`) : un seul par partie, sur le post-it d'une tâche avec un enfant tirée au hasard (`game.fun`). On le touche au moment de commencer la tâche ; le défi reste en image sur le post-it (un tap le remontre et le relit). Facultatif : rien n'est bloqué si on ne le lance pas. 4 défis par tâche (retrouvés par le nom français, sinon passe-partout), qui passent tous avant de revenir (`meta.challenges`). Un défi = une façon de faire (voix, bruit, petit rôle), jamais une étape en plus ni une course.
- Voix : dans la langue tirée, sinon l'autre langue si le texte ou la voix manque (`chooseSpeech`). Dans ⚙️, 🔊 vérifie toujours l'espagnol.
- Images : emojis uniquement dans l'interface (plus d'envoi de photos ; le serveur sert encore les photos déjà attribuées).
- Pas de réordonnancement dans l'interface (les routes `/order` existent mais ne sont plus appelées).
- Pas de saisie vocale (dictée essayée puis abandonnée) ; la lecture à voix haute 🔊 reste.
- Ne jamais lancer de commande qui modifie l'hébergement (fly, secrets GitHub) : tout va dans le README.

## Stack
- TypeScript partout, exécuté directement par Node 24+ (suppression native des types : imports avec l'extension `.ts`, syntaxe effaçable uniquement, pas d'`enum`).
- Back : Hono + `@hono/node-server`. SQLite via `node:sqlite`, inclus dans Node (aucun module natif).
- Front : React + Vite + `@dnd-kit/core`. Pas de bibliothèque d'i18n, d'emojis, de confettis ni de PWA (manifest et `sw.js` écrits à la main).
- Tests : vitest (`npm test`), base SQLite en mémoire.
- Un seul process : le serveur sert l'API, le front buildé (`dist/web`) et les photos.
- Synchro entre appareils par polling de `GET /api/board` toutes les 3 s, avec mise à jour optimiste côté front.

## Arborescence
```
server/                         backend hexagonal (règles : .claude/rules/architecture.md)
  index.ts                      assemblage : env, store SQLite, seed, import, minuterie, serveur, arrêt propre
  domain/reset.ts               échéances de remise à zéro (fonctions pures)
  ports/BoardStore.ts           interface du stockage, seule dépendance des cas d'usage
  application/                  cas d'usage : session.ts (démarrer, arrêter, dé rigolo), universe.ts (étapes, jardin, coffre),
                                tasks.ts (modifier une tâche : date de la dernière fois, étape de la partie),
                                reset.ts, familyTasks.ts (import unique), seed.ts (données de départ)
  adapters/sqlite/sqliteStore.ts  BoardStore en SQLite : schéma, migrations, requêtes
  adapters/http/                app.ts (routes Hono, fichiers statiques, /photos), auth.ts (code famille), validate.ts (corps JSON)
  content/                      listes : familyTasks.ts (tâches et réglages de la famille), seed.ts (données de départ)
shared/                         domaine commun front/back (fonctions pures)
  types.ts                      types communs
  session.ts                    règles d'une session : tâches choisies, conditions de départ
  due.ts                        dernière fois et rappel des tâches hebdomadaires
  challenges.ts                 tirage des défis du dé rigolo ; les défis eux-mêmes dans content/challenges.ts
  links.ts                      règle des tâches liées
  draw.ts                       tirage au sort équilibré (aussi utilisé pour l'animation du dé)
tests/                          TOUS les tests, même arborescence que les sources (règles : .claude/rules/tests.md)
web/src/                        écran, par fonctionnalité (règles : .claude/rules/front-architecture.md)
  app/                          main.tsx, App.tsx, routes.ts, Login.tsx
  features/ritual/              vue rituel (par défaut) ; postit.ts = couleur et inclinaison de chaque post-it
  features/session/             choix des tâches, commun à la famille et aux parents
  features/parents/             session parents
  features/manage/              vue gestion (/gestion ou /manage)
  common/ui/                    Bi.tsx (libellé bilingue, espagnol plus petit), icons.tsx (SVG), Picture.tsx, CatsIcon.tsx,
                                DueBadge.tsx (cloche 🔔, dernière fois, chiffre sur le dé)
  common/lib/                   i18n.ts (TOUS les textes, { fr, es }), api.ts, useBoard.ts, boardActions.ts, board.ts,
                                celebrate.ts (sons, confettis), speech.ts, emojis.ts
```

## Schéma SQLite
```sql
members(id, name, color, avatar, role 'adult'|'child' DEFAULT 'adult', position)
tasks(id, name_fr, name_es DEFAULT '', icon, done 0/1, frequency 'once'|'daily'|'weekly' DEFAULT 'once', crew 'adult'|'child_adult'|'child' DEFAULT 'adult',
      same_as → tasks SET NULL, picked 0/1, last_done 'AAAA-MM-JJ' | NULL, prev_done, position)
task_members(task_id → tasks CASCADE, member_id → members CASCADE, PK(task_id, member_id))
surprises(id, name_fr, name_es DEFAULT '', icon, position)
meta(key PK, value)   -- 'last_reset' = 'YYYY-MM-DD', 'seeded' = '1', 'lang' = 'fr' | 'es', 'family_tasks' = nombre de lots importés, 'family_crews' = '1', 'mode' = 'family' | 'parents',
                      -- 'game' = JSON (type `Game`), 'garden' = JSON { flowers, animals }, 'surprises_seeded' = '1', 'surprises' = JSON ids déjà sortis,
                      -- 'challenges' = JSON { id de tâche: rangs des défis sortis }
```
Colonnes ajoutées aux bases existantes au démarrage (`addColumnIfMissing`). L'ancienne colonne `recurring` (0/1) est convertie
une fois en `frequency`, puis n'est plus utilisée.
`icon` peut aussi valoir `icon:cats` (deux chats dessinés, `CatsIcon.tsx`).
`avatar` / `icon` : un emoji (ou, pour d'anciennes données, `photo:<fichier>` d'une photo de `/data/kanban/photos`).
`color` : couleur vive choisie dans `MEMBER_COLORS`, affichée adoucie (`softColor`, mélange avec du blanc).

## API
- `GET /api/board` → `{ members, tasks, lang, mode, game, garden, surprises }` (chaque tâche porte ses `memberIds`)
- `POST /api/tasks`, `PATCH /api/tasks/:id` (y compris `done`), `DELETE /api/tasks/:id`
- `PUT /api/tasks/:id/members` `{ memberIds }`
- `POST /api/members`, `PATCH /api/members/:id`, `DELETE /api/members/:id`
- `POST /api/surprises`, `PATCH /api/surprises/:id`, `DELETE /api/surprises/:id`
- `POST /api/reset` (remise à zéro manuelle), `POST /api/draw` `{ mode, taskIds }` (démarre une session → `{ lang, universe, assignments: [taskId, memberIds][] }`), `PUT /api/mode` `{ mode }`, `POST /api/game/stop`, `POST /api/game/challenge` (dé rigolo → `{ challenge }`), `GET /photos/:file`, `GET /api/health`
- Inutilisées par l'interface : `PUT /api/tasks/order`, `PUT /api/members/order` `{ ids }`, `GET /api/photos`, `POST /api/photos` (multipart `file`, 5 Mo)
- `POST /api/login` `{ code }` (seulement si `FAMILY_CODE` est défini ; tout le reste de `/api` et `/photos` répond 401 sans cookie, sauf `/api/health`)

## Remise à zéro
`dueResetDate(now)` renvoie la date de la dernière échéance de `RESET_TIME` déjà passée.
Si `meta.last_reset` est plus ancien, les tâches quotidiennes finies redeviennent à faire et quittent le tableau, et les hebdomadaires aussi si un
dimanche est passé depuis (`lastSunday`). Les attributions sont conservées et les tâches « de temps en temps » ne sont pas
touchées. La remise à zéro manuelle ne concerne que les tâches quotidiennes. Vérification au démarrage (rattrapage) puis chaque minute.

## Règles UX
Zones tactiles ≥ 80 px, contrastes forts, aucun texte indispensable, rien de punitif (pas de rouge, de chrono, de score).
Aucune ressource externe : polices système, sons synthétisés (Web Audio), emojis natifs.

## Design
- Tableau en liège encadré de bois. Tâches = post-it carrés penchés avec un scotch ; couleur et inclinaison
  dérivées de l'id de la tâche (`postIt`), rien en base. Étiquettes de colonnes centrées (📌 / 🏆).
- Taille des post-it calculée (`cardLayout`, `ritual/cards.ts`) selon la place et le nombre de tâches, pour tout voir sans
  défiler quand c'est possible (115 à 264 px ; échelle CSS `--k`). Même calcul dans les deux colonnes ; « À faire » est plus large.
- Les étiquettes « À faire » et « Fini ! » sont toujours centrées et présentées de la même façon ; si la place manque, elles
  se réduisent ensemble. « Parents » et ⚙️ sont secondaires : petits (34 px), toujours dans le coin en haut à droite, avec
  une zone tactile plus étroite (seule exception aux 80 px, car réservés aux adultes).
- Marges du tableau réduites et contenu compact, pour des post-it les plus larges et les plus carrés possible. Chacun garde
  sa hauteur, et les noms longs (plus de 30 caractères) sont écrits plus petit.
- Emojis des tâches délavés sur une tache blanche ; avatars en couleurs adoucies ; teints de peau proposés
  pour les avatars de personnes (sur Apple, 🏽 donne des cheveux châtains).
- Boutons doux en pastel (menthe = fini / ajouter, lavande = retour / modifier), icônes SVG à traits arrondis.
  Petits ronds visibles possibles, mais zone tactile de 80 px autour sur le tableau.
- Vue gestion : même liège, contenu sur une feuille crème scotchée ; pastilles colorées par catégorie
  (menthe = enfant seul, miel = enfant + adulte, pêche = adulte, bleu = tous les jours, bleu-vert = une fois par semaine, beige = de temps en temps et lien).

## Principes de code
KISS, DRY, jamais `any`, fonctions pures autant que possible (les effets de bord restent dans les handlers, les hooks et `index.ts`).
Règles détaillées dans `.claude/rules/` : architecture, contenu, tests, principes de code.
