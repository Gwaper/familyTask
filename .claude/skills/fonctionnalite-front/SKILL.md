---
name: fonctionnalite-front
description: Ajouter ou modifier une fonctionnalité de l'écran (vue rituel, choix des tâches, session parents, vue gestion) en suivant l'organisation par fonctionnalité de web/src et les règles UX du projet.
---

# Créer une fonctionnalité front

1. **Où ?** Dans `web/src/features/<nom>/` (existante ou nouvelle). Un composant ou un hook ne va dans `common/` que
   s'il sert à au moins deux fonctionnalités (voir `.claude/rules/front-architecture.md`).
2. **Données** : le tableau vient de `useBoard` ; toute modification passe par
   `mutate(() => api.x(…), (board) => nouvelÉtat)` (mise à jour optimiste). Nouvelle route → skill `cas-usage`.
3. **Règles métier** : dans `shared/` si le serveur applique la même ; jamais recopiées dans un composant.
4. **Textes** : uniquement dans `common/lib/i18n.ts` (`{ fr, es }`) ; aucun texte indispensable (les enfants ne lisent pas).
5. **UX** : zones tactiles ≥ 80 px, rien de punitif (pas de rouge, de chrono, de score), emojis natifs, sons
   synthétisés (`common/lib/celebrate.ts`), aucune ressource externe.
6. **Composant > 200 lignes** : extraire la logique pure dans un `.ts` voisin, testé dans `tests/web/features/<nom>/`.
7. `npm test`, `npx tsc`, `npm run build`, puis essai sur tablette (ou fenêtre étroite + tactile simulé).
