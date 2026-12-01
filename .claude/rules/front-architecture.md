# Architecture du front : par fonctionnalité

```
web/src/
  app/        point d'entrée : main.tsx, App.tsx, routes.ts, Login.tsx
  features/   une fonctionnalité par dossier : ritual/ (vue rituel), session/ (choix des tâches),
              parents/ (session parents), manage/ (vue gestion)
  common/
    ui/       composants partagés : Bi, Picture, icons, CatsIcon
    lib/      logique partagée : api, useBoard, board, i18n, speech, celebrate, emojis
  styles.css
```

## Règles
- Le code d'une fonctionnalité reste dans `features/<nom>/`. Il ne passe dans `common/` que s'il sert à au moins
  deux fonctionnalités (`ui/` pour un composant, `lib/` pour de la logique ou un hook).
- Une fonctionnalité n'importe pas les fichiers internes d'une autre ; exception assumée : `session/` (choix des
  tâches) est utilisé par `ritual/` et `parents/`.
- Appels serveur : uniquement via `common/lib/api.ts`, et les modifications via `mutate` de `useBoard`
  (mise à jour optimiste, puis rechargement).
- Règles métier : dans `shared/` (communes avec le serveur), jamais recopiées dans un composant.
- Textes de l'interface : uniquement dans `common/lib/i18n.ts`.
- Logique pure (calcul de taille, couleurs, tirage d'affichage…) : un `.ts` à côté du composant, testé dans
  `tests/web/<même chemin>`.
