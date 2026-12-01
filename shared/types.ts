/** Emoji, `icon:cats` (icône dessinée), ou `photo:<fichier>` pour une photo de /data/kanban/photos. */
export type Picture = string;

/** Langue prioritaire de la partie : titres principaux dans cette langue, l'autre en secondaire. */
export const LANGS = ['fr', 'es'] as const;
export type Lang = (typeof LANGS)[number];

/** Partie en famille (dés, sons, confettis), ou simple tirage entre adultes. */
export const MODES = ['family', 'parents'] as const;
export type Mode = (typeof MODES)[number];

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
}
export const NO_GAME: Game = { count: 0, taskIds: [], stopped: false, fun: null };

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
}

export type MemberFields = Pick<Member, 'name' | 'color' | 'avatar' | 'role'>;
export type MemberInput = Pick<Member, 'name' | 'color' | 'avatar'> & Partial<MemberFields>;
export type TaskFields = Pick<Task, 'nameFr' | 'nameEs' | 'icon' | 'frequency' | 'done' | 'crew' | 'sameAs' | 'picked'>;
export type TaskInput = Pick<Task, 'nameFr' | 'icon'> & Partial<TaskFields>;

export const PHOTO_PREFIX = 'photo:';
/** Icône dessinée des deux chats, un blanc et un marron. */
export const CATS_ICON = 'icon:cats';
