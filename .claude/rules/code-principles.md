# Principes de code

- **KISS** (Keep It Simple, Stupid) : favorise les solutions simples et lisibles.
- **DRY** (Don't Repeat Yourself) : évite la duplication de code.
- Le typage `any` TypeScript est **interdit** : utilise des types précis, des génériques, ou `unknown` si le type est
  vraiment inconnu.

## 1. Réfléchir avant de coder
Ne rien supposer. Ne pas cacher une incertitude. Exposer les compromis.
Avant d'implémenter :
- Énoncer ses hypothèses. En cas de doute, demander.
- S'il existe plusieurs interprétations, les présenter : ne pas choisir en silence.
- S'il existe une approche plus simple, le dire. Contester quand c'est justifié.
- Si quelque chose n'est pas clair, s'arrêter, dire ce qui pose question, demander.

## 2. La simplicité d'abord
Le minimum de code qui résout le problème. Rien de spéculatif.
- Aucune fonctionnalité au-delà de ce qui est demandé.
- Pas d'abstraction pour du code utilisé une seule fois.
- Pas de « flexibilité » ni de « configurabilité » non demandée.
- Pas de gestion d'erreur pour des cas impossibles.
- Si 200 lignes pourraient en faire 50, réécrire.
- Se demander : « Un développeur senior trouverait-il cela trop compliqué ? » Si oui, simplifier.

## 3. Des changements chirurgicaux
Ne toucher qu'à ce qui est nécessaire. Ne nettoyer que ce qu'on a soi-même sali.
En modifiant du code existant :
- Ne pas « améliorer » le code, les commentaires ou la mise en forme voisins.
- Ne pas refactorer ce qui n'est pas cassé.
- Suivre le style existant, même si on ferait autrement.
- Si on remarque du code mort sans rapport, le signaler sans le supprimer.

Quand ses propres changements laissent des orphelins :
- Supprimer les imports, variables et fonctions que SES changements ont rendus inutiles.
- Ne pas supprimer le code mort qui existait déjà, sauf demande.

Le test : chaque ligne modifiée doit se rattacher directement à la demande.

## 4. Avancer par objectifs vérifiables
Définir des critères de réussite, puis boucler jusqu'à les vérifier.
- « Ajouter une validation » → écrire des tests pour les entrées invalides, puis les faire passer.
- « Corriger le bug » → écrire un test qui le reproduit, puis le faire passer.
- « Refactorer X » → les tests passent avant et après.

Pour une tâche en plusieurs étapes, annoncer un plan court :
1. [Étape] → vérification : [contrôle]
2. [Étape] → vérification : [contrôle]

Des critères solides permettent d'avancer seul ; des critères flous (« que ça marche ») obligent à demander sans cesse.
