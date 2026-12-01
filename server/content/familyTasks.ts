import { CATS_ICON, type TaskCrew, type TaskInput } from '../../shared/types.ts';

export type FamilyTask = Omit<TaskInput, 'sameAs' | 'done'> & {
  /** Nom français de la tâche à suivre au tirage : elle doit être placée avant dans la liste. */
  sameAsName?: string;
};

const MENU = 'Choisir le menu';

/**
 * Tâches choisies par la famille, par lots : `meta.family_tasks` retient le nombre de lots déjà importés.
 * Pour en ajouter, créer un nouveau lot à la fin (modifier un lot déjà importé n'a aucun effet).
 */
export const FAMILY_TASK_BATCHES: FamilyTask[][] = [[
  { nameFr: 'Ranger les jouets', nameEs: 'Recoger los juguetes', icon: '🧸', frequency: 'daily', crew: 'child' },
  { nameFr: 'Ranger le lave-vaisselle', nameEs: 'Vaciar el lavavajillas', icon: '🍽️', frequency: 'once', crew: 'child_adult' },
  { nameFr: MENU, nameEs: 'Elegir el menú', icon: '📝', frequency: 'weekly', crew: 'adult' },
  { nameFr: 'Faire les courses', nameEs: 'Hacer la compra', icon: '🛒', frequency: 'once', crew: 'adult', sameAsName: MENU },
  {
    nameFr: 'Eau et nourriture Pastis et Mantequilla', nameEs: 'Agua y comida para Pastis y Mantequilla',
    icon: CATS_ICON, frequency: 'weekly', crew: 'child_adult',
  },
  { nameFr: 'Arroser les plantes', nameEs: 'Regar las plantas', icon: '🌱', frequency: 'weekly', crew: 'adult' },
  { nameFr: 'Sortir les poubelles', nameEs: 'Sacar la basura', icon: '🗑️', frequency: 'once', crew: 'child_adult' },
  { nameFr: 'Lancer / étendre une lessive', nameEs: 'Poner / tender una lavadora', icon: '🧺', frequency: 'once', crew: 'adult' },
  { nameFr: 'Plier et ranger le linge', nameEs: 'Doblar y guardar la ropa', icon: '👚', frequency: 'once', crew: 'adult' },
  { nameFr: 'Nettoyer le robot aspirateur', nameEs: 'Limpiar el robot aspirador', icon: '🤖', frequency: 'weekly', crew: 'child_adult' },
  { nameFr: 'Laver le sol', nameEs: 'Fregar el suelo', icon: '🪣', frequency: 'once', crew: 'adult' },
  { nameFr: 'Changer les draps', nameEs: 'Cambiar las sábanas', icon: '🛏️', frequency: 'weekly', crew: 'child_adult' },
], [
  { nameFr: 'Changer les serviettes', nameEs: 'Cambiar las toallas', icon: '🛁', frequency: 'weekly', crew: 'child_adult' },
]];

/** Réglages « Qui peut la faire ? » choisis après l'import, pour des tâches créées avec « Un adulte ». */
export const FAMILY_CREWS: Record<string, TaskCrew> = {
  'Ranger les jouets': 'child',
  'Ranger les livres': 'child',
  'Lancer / étendre une lessive': 'child_adult',
};
