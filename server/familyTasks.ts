import { CATS_ICON, type TaskCrew, type TaskInput } from '../shared/types.ts';
import { canFollow } from '../shared/links.ts';
import { createTask, getBoard, getMeta, setMeta, transaction, updateTask, type Db } from './db.ts';

type FamilyTask = Omit<TaskInput, 'sameAs' | 'done'> & {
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
const FAMILY_CREWS: Record<string, TaskCrew> = {
  'Ranger les jouets': 'child',
  'Ranger les livres': 'child',
  'Lancer / étendre une lessive': 'child_adult',
};

const normalize = (name: string): string => name.trim().normalize('NFC').toLocaleLowerCase('fr');

/**
 * Ajoute une seule fois, lot par lot, les tâches de la famille absentes du tableau (comparées par nom français).
 * Les tâches existantes ne sont ni modifiées ni supprimées, et une tâche supprimée ensuite ne revient pas.
 * Renvoie le nombre de tâches ajoutées.
 */
export function importFamilyTasks(db: Db): number {
  const imported = Number(getMeta(db, 'family_tasks') ?? 0);
  if (imported >= FAMILY_TASK_BATCHES.length) return 0;
  return transaction(db, () => {
    let added = 0;
    for (const { sameAsName, ...input } of FAMILY_TASK_BATCHES.slice(imported).flat()) {
      const { tasks } = getBoard(db);
      const find = (name: string) => tasks.find((t) => normalize(t.nameFr) === normalize(name));
      if (find(input.nameFr)) continue;
      const leader = sameAsName === undefined ? undefined : find(sameAsName);
      createTask(db, { ...input, sameAs: leader && canFollow(tasks, undefined, leader.id) ? leader.id : null });
      added++;
    }
    setMeta(db, 'family_tasks', String(FAMILY_TASK_BATCHES.length));
    return added;
  });
}

/**
 * Applique une seule fois les réglages `FAMILY_CREWS`, après l'import. Seules les tâches encore sur « Un adulte »
 * changent : un autre réglage déjà choisi est gardé. Renvoie le nombre de tâches modifiées.
 */
export function applyFamilyCrews(db: Db): number {
  if (getMeta(db, 'family_crews')) return 0;
  return transaction(db, () => {
    const crews = new Map(Object.entries(FAMILY_CREWS).map(([name, crew]) => [normalize(name), crew]));
    let changed = 0;
    for (const task of getBoard(db).tasks) {
      const crew = crews.get(normalize(task.nameFr));
      if (!crew || task.crew !== 'adult') continue;
      updateTask(db, task.id, { crew });
      changed++;
    }
    setMeta(db, 'family_crews', '1');
    return changed;
  });
}
