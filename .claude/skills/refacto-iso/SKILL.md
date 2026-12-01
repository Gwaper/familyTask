---
name: refacto-iso
description: Mener une refacto sans aucun changement de comportement (déplacement, découpage, renommage, suppression de duplication), en petit lot réversible, avec les preuves demandées par la règle iso-fonctionnel.
---

# Refacto iso-fonctionnelle

1. Partir d'une branche dédiée (ou de la branche de refacto en cours) ; `npm test` → noter le nombre de tests.
2. Ce qui sera touché sans test → skill `tests-caracterisation` d'abord, commit à part.
3. Déplacements avec `git mv` (l'historique suit le fichier). Mettre à jour les imports, `CLAUDE.md` (arborescence)
   et les règles `.claude/rules/` concernées.
4. Modifier le code. Aucun test existant ne change, sauf ses imports.
5. Preuves : `npm test` (même nombre + nouveaux, tous verts), `npx tsc`, `npm run build` ; back touché →
   comparaison de `/api/board` ; front touché → parcours manuel (voir `.claude/rules/iso-fonctionnel.md`).
6. Un commit par lot, message qui dit ce qui a bougé et les preuves. Rien n'est poussé ni fusionné sans accord.
