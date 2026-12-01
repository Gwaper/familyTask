import type {
  Board, Frequency, Game, Garden, MemberFields, MemberInput, OrderedTable, SurpriseFields, SurpriseInput, TaskFields, TaskInput,
} from '../../shared/types.ts';

/**
 * Stockage du tableau : seule porte de sortie des cas d'usage (`application/`).
 * Les `update*` et `setTaskMembers` renvoient false si la ligne n'existe pas.
 */
export interface BoardStore {
  getBoard(): Board;
  getMeta(key: string): string | undefined;
  setMeta(key: string, value: string): void;
  /** Exécute `fn` d'un bloc ; dans une transaction déjà ouverte, `fn` en fait simplement partie. */
  transaction<T>(fn: () => T): T;

  createTask(input: TaskInput): number;
  updateTask(id: number, patch: Partial<TaskFields>): boolean;
  createMember(input: MemberInput): number;
  updateMember(id: number, patch: Partial<MemberFields>): boolean;
  createSurprise(input: SurpriseInput): number;
  updateSurprise(id: number, patch: Partial<SurpriseFields>): boolean;
  /** Supprime une ligne et ses attributions. */
  deleteRow(table: OrderedTable, id: number): boolean;
  /** Remplace les personnes attribuées à une tâche (les ids inconnus sont ignorés). */
  setTaskMembers(taskId: number, memberIds: number[]): boolean;
  /** Réordonne selon la liste d'ids fournie (position = index dans la liste). */
  reorder(table: OrderedTable, ids: number[]): void;
  /**
   * Note le jour où une tâche est finie. Si elle est remise à faire le jour même (erreur), la date d'avant revient.
   * Une tâche remise à faire plus tard, par la remise à zéro ou par une nouvelle session, garde sa date.
   */
  recordDone(id: number, done: boolean, today: string): void;

  /**
   * Les tâches finies de cette fréquence sont de nouveau à faire : elles quittent le tableau et redeviennent
   * disponibles dans le choix. Celles encore à faire, les attributions et les autres tâches ne changent pas.
   */
  resetTasks(frequency: Exclude<Frequency, 'once'>): void;
  /** Début de session (même règle que `pickTasks`) : les tâches finies quittent le tableau, les choisies y sont posées, à faire. */
  placeOnBoard(ids: number[]): void;
  setGame(game: Game): void;
  setGarden(garden: Garden): void;

  close(): void;
}
