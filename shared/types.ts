/** Emoji, `icon:cats` (icône dessinée), ou `photo:<fichier>` pour une photo de /data/kanban/photos. */
export type Picture = string;

/** Langue prioritaire de la partie : titres principaux dans cette langue, l'autre en secondaire. */
export const LANGS = ['fr', 'es'] as const;
export type Lang = (typeof LANGS)[number];

/** Partie en famille (dés, sons, confettis), ou simple tirage entre adultes. */
export const MODES = ['family', 'parents'] as const;
export type Mode = (typeof MODES)[number];

/** Univers d'une partie, à tour de rôle dans cet ordre : chats, jardin, coffre, tope-là. */
export const UNIVERSES = ['cats', 'garden', 'chest', 'highfive'] as const;
export type Universe = (typeof UNIVERSES)[number];

/** Petite activité en famille (2 ou 3 minutes), dans le coffre. */
export interface Surprise {
  id: number;
  nameFr: string;
  nameEs: string;
  icon: string;
  position: number;
}
export type SurpriseFields = Pick<Surprise, 'nameFr' | 'nameEs' | 'icon'>;
export type SurpriseInput = Pick<Surprise, 'nameFr' | 'icon'> & Partial<SurpriseFields>;

/** Jardin de la famille, gardé d'une partie à l'autre : il grandit et ne perd jamais rien. */
export interface Garden {
  flowers: number;
  animals: number;
}

/** Dernière partie en famille. */
export interface Game {
  /** Nombre de parties lancées : décide quel enfant lance quel dé à la prochaine. */
  count: number;
  /** Tâches choisies pour cette partie (celles restées d'une partie précédente n'en font pas partie). */
  taskIds: number[];
  /** Arrêtée avant la fin (« On s'arrête là »), ou remplacée par une session parents. */
  stopped: boolean;
  /** Dé rigolo : la tâche qui l'a, et le rang du défi sorti (null tant que le dé n'est pas lancé). */
  fun: { taskId: number; challenge: number | null } | null;
  universe: Universe;
  /** Étapes finies au moins une fois (une tâche remise à faire y reste). */
  finished: number[];
  /** La fin de partie a déjà eu lieu : son animal ou sa surprise ne compte qu'une fois. */
  rewarded: boolean;
  /** Surprise sortie du coffre, copiée : elle reste même si on la modifie ensuite dans ⚙️. */
  surprise: SurpriseFields | null;
}
export const NO_GAME: Game = {
  count: 0, taskIds: [], stopped: false, fun: null, universe: 'cats', finished: [], rewarded: false, surprise: null,
};

export const MEMBER_ROLES = ['adult', 'child'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

/** Qui fait la tâche : un adulte, un enfant accompagné d'un adulte, ou un enfant seul. */
export const TASK_CREWS = ['adult', 'child_adult', 'child'] as const;
export type TaskCrew = (typeof TASK_CREWS)[number];

/** De temps en temps (pas de remise à zéro), tous les jours, ou une fois par semaine (le dimanche). */
export const FREQUENCIES = ['once', 'daily', 'weekly'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

/** Rôles à tirer au sort pour chaque type de tâche (une personne par rôle). */
export const CREW_ROLES: Record<TaskCrew, MemberRole[]> = {
  adult: ['adult'],
  child_adult: ['child', 'adult'],
  child: ['child'],
};

export interface Member {
  id: number;
  name: string;
  color: string;
  avatar: Picture;
  role: MemberRole;
  position: number;
}

export interface Task {
  id: number;
  nameFr: string;
  /** Chaîne vide si pas de traduction : on n'affiche et ne lit alors que le français. */
  nameEs: string;
  icon: Picture;
  done: boolean;
  frequency: Frequency;
  crew: TaskCrew;
  /** Id de la tâche dont on reprend les personnes au tirage (« même personne que »), ou null. */
  sameAs: number | null;
  /** Posée sur le tableau (choisie pour une session) ; les autres tâches n'apparaissent que dans le choix. */
  picked: boolean;
  /** Dernier jour où la tâche a été finie (« AAAA-MM-JJ »), modifiable dans ⚙️. null : aucune date connue. */
  lastDone: string | null;
  position: number;
  memberIds: number[];
}

export interface Board {
  members: Member[];
  tasks: Task[];
  /** Tirée au sort par le premier dé ; 'fr' tant qu'aucun tirage n'a eu lieu. */
  lang: Lang;
  mode: Mode;
  game: Game;
  garden: Garden;
  surprises: Surprise[];
}

export type MemberFields = Pick<Member, 'name' | 'color' | 'avatar' | 'role'>;
export type MemberInput = Pick<Member, 'name' | 'color' | 'avatar'> & Partial<MemberFields>;
export type TaskFields = Pick<Task, 'nameFr' | 'nameEs' | 'icon' | 'frequency' | 'done' | 'crew' | 'sameAs' | 'picked' | 'lastDone'>;
export type TaskInput = Pick<Task, 'nameFr' | 'icon'> & Partial<TaskFields>;

/** Défi rigolo : une façon de faire la tâche (voix, bruit, petit rôle), sans étape en plus et sans courir. */
export interface Challenge {
  emoji: string;
  fr: string;
  es: string;
}

/** Listes ordonnées du tableau : routes `/api/<table>/:id` et `/api/<table>/order`. */
export const ORDERED_TABLES = ['tasks', 'members', 'surprises'] as const;
export type OrderedTable = (typeof ORDERED_TABLES)[number];

/** Réponse de `POST /api/draw` : langue prioritaire (inchangée entre parents), univers, puis [id de tâche, ids des membres tirés]. */
export interface DrawResult {
  lang: Lang;
  universe: Universe;
  assignments: [number, number[]][];
}

export const PHOTO_PREFIX = 'photo:';
/** Icône dessinée des deux chats, un blanc et un marron. */
export const CATS_ICON = 'icon:cats';
