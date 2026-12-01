import type { MemberInput, SurpriseInput, TaskInput } from '../../shared/types.ts';

/** Tableau de départ d'une base neuve, créé une seule fois. */
export const SEED_MEMBERS: MemberInput[] = [
  { name: 'Papa', color: '#4f7cff', avatar: '👨' },
  { name: 'Maman', color: '#ff8a3d', avatar: '👩' },
];

export const SEED_TASKS: TaskInput[] = [
  { nameFr: 'Ranger les jouets', nameEs: 'Recoger los juguetes', icon: '🧸', frequency: 'daily' },
  { nameFr: 'Ranger les livres', nameEs: 'Recoger los libros', icon: '📚', frequency: 'daily' },
];

/** Surprises du coffre proposées au départ, ajoutées une seule fois. */
export const SEED_SURPRISES: SurpriseInput[] = [
  { nameFr: 'Danser sur une chanson', nameEs: 'Bailar una canción', icon: '💃' },
  { nameFr: 'Faire un câlin géant', nameEs: 'Darse un abrazo gigante', icon: '🤗' },
  { nameFr: 'Lire une histoire courte', nameEs: 'Leer un cuento corto', icon: '📖' },
  { nameFr: 'Faire des bulles de savon', nameEs: 'Hacer pompas de jabón', icon: '🫧' },
  { nameFr: 'Imiter des animaux', nameEs: 'Imitar animales', icon: '🦁' },
  { nameFr: 'Prendre une photo rigolote', nameEs: 'Hacerse una foto divertida', icon: '📸' },
];
