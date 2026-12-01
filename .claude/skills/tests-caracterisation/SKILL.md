---
name: tests-caracterisation
description: Figer le comportement actuel par des tests avant une refacto - routes HTTP (codes, JSON, messages d'erreur), JSON complet du tableau sur de vraies données, règles pures.
---

# Écrire des tests de caractérisation

1. Lister ce que la refacto va toucher : routes, fonctions, écrans.
2. **Route** : test dans `tests/server/adapters/http/app.test.ts` avec `createApp({ store: memoryStore(), … })` ;
   vérifier le code HTTP **et** le JSON exact, y compris les erreurs (`{ error: 'invalid body' }`, `{ error: 'not found' }`).
3. **Tableau complet sur de vraies données** :
   - copier `data/kanban` deux fois dans le dossier temporaire de la session (avant / après) ;
   - lancer `DATA_DIR=<copie> PORT=<port libre> STATIC_DIR=none node --disable-warning=ExperimentalWarning server/index.ts`,
     enregistrer `curl -s localhost:<port>/api/board`, arrêter le serveur ;
   - refaire la même chose après la refacto sur la deuxième copie, puis comparer les deux fichiers avec `cmp`.
4. **Règle pure** : test direct de la fonction dans `tests/<même chemin>`.
5. Les nouveaux tests doivent passer **sur la version actuelle**, avant la moindre modification. Ensuite, on ne les
   modifie plus (sauf leurs imports si un fichier est déplacé).
