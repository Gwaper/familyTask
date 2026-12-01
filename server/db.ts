import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import { challengesFor, nextChallenge, pickFunTask } from '../shared/challenges.ts';
import { nextUniverse } from '../shared/session.ts';
import { drawAssignments } from '../shared/draw.ts';
import {
  NO_GAME, type Garden, type Surprise, type SurpriseFields, type SurpriseInput, type Board, type Frequency, type Game, type Lang, type Member, type MemberInput, type MemberFields,
  type MemberRole, type Mode, type Task, type TaskCrew, type TaskFields, type TaskInput,
} from '../shared/types.ts';

export type Db = DatabaseSync;
type Row = Record<string, SQLOutputValue>;
export type OrderedTable = 'tasks' | 'members' | 'surprises';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  avatar TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'adult',
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY,
  name_fr TEXT NOT NULL,
  name_es TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  frequency TEXT NOT NULL DEFAULT 'once',
  crew TEXT NOT NULL DEFAULT 'adult',
  same_as INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
  picked INTEGER NOT NULL DEFAULT 0,
  last_done TEXT,
  prev_done TEXT,
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS task_members (
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, member_id)
);
CREATE TABLE IF NOT EXISTS surprises (
  id INTEGER PRIMARY KEY,
  name_fr TEXT NOT NULL,
  name_es TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL,
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export function openDb(file: string): Db {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  addColumnIfMissing(db, 'members', 'role', "TEXT NOT NULL DEFAULT 'adult'");
  addColumnIfMissing(db, 'tasks', 'crew', "TEXT NOT NULL DEFAULT 'adult'");
  addColumnIfMissing(db, 'tasks', 'same_as', 'INTEGER REFERENCES tasks(id) ON DELETE SET NULL');
  addColumnIfMissing(db, 'tasks', 'picked', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'tasks', 'last_done', 'TEXT');
  addColumnIfMissing(db, 'tasks', 'prev_done', 'TEXT');
  // Anciennes bases : « recurring » (0/1) devient « frequency » ; l'ancienne colonne reste, inutilisée.
  if (addColumnIfMissing(db, 'tasks', 'frequency', "TEXT NOT NULL DEFAULT 'once'")) {
    db.exec("UPDATE tasks SET frequency = 'daily' WHERE recurring = 1");
  }
  if (!getMeta(db, 'seeded')) seed(db);
  if (!getMeta(db, 'surprises_seeded')) seedSurprises(db);
  return db;
}

/**
 * Migration des bases créées avant l'ajout d'une colonne (CREATE TABLE IF NOT EXISTS ne les modifie pas).
 * Renvoie true si la colonne vient d'être ajoutée.
 */
function addColumnIfMissing(db: Db, table: OrderedTable, column: string, definition: string): boolean {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (columns.some((c) => c.name === column)) return false;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  return true;
}

/** Seed initial, joué une seule fois : on ne recrée rien si la famille vide ensuite le tableau. */
function seed(db: Db): void {
  transaction(db, () => {
    createMember(db, { name: 'Papa', color: '#4f7cff', avatar: '👨' });
    createMember(db, { name: 'Maman', color: '#ff8a3d', avatar: '👩' });
    createTask(db, { nameFr: 'Ranger les jouets', nameEs: 'Recoger los juguetes', icon: '🧸', frequency: 'daily' });
    createTask(db, { nameFr: 'Ranger les livres', nameEs: 'Recoger los libros', icon: '📚', frequency: 'daily' });
    setMeta(db, 'seeded', '1');
  });
}

/** Surprises de départ, ajoutées une seule fois : on ne recrée rien si la famille les supprime ensuite. */
function seedSurprises(db: Db): void {
  transaction(db, () => {
    createSurprise(db, { nameFr: 'Danser sur une chanson', nameEs: 'Bailar una canción', icon: '💃' });
    createSurprise(db, { nameFr: 'Faire un câlin géant', nameEs: 'Darse un abrazo gigante', icon: '🤗' });
    createSurprise(db, { nameFr: 'Lire une histoire courte', nameEs: 'Leer un cuento corto', icon: '📖' });
    createSurprise(db, { nameFr: 'Faire des bulles de savon', nameEs: 'Hacer pompas de jabón', icon: '🫧' });
    createSurprise(db, { nameFr: 'Imiter des animaux', nameEs: 'Imitar animales', icon: '🦁' });
    createSurprise(db, { nameFr: 'Prendre une photo rigolote', nameEs: 'Hacerse una foto divertida', icon: '📸' });
    setMeta(db, 'surprises_seeded', '1');
  });
}

export function transaction<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// ---------- meta ----------

export function getMeta(db: Db, key: string): string | undefined {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? String(row.value) : undefined;
}

export function setMeta(db: Db, key: string, value: string): void {
  db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, value);
}

// ---------- lecture ----------

const toMember = (r: Row): Member => ({
  id: Number(r.id),
  name: String(r.name),
  color: String(r.color),
  avatar: String(r.avatar),
  role: String(r.role) as MemberRole,
  position: Number(r.position),
});

const toTask = (r: Row, memberIds: number[]): Task => ({
  id: Number(r.id),
  nameFr: String(r.name_fr),
  nameEs: String(r.name_es),
  icon: String(r.icon),
  done: r.done === 1,
  frequency: String(r.frequency) as Frequency,
  crew: String(r.crew) as TaskCrew,
  sameAs: r.same_as === null ? null : Number(r.same_as),
  picked: r.picked === 1,
  lastDone: r.last_done === null ? null : String(r.last_done),
  position: Number(r.position),
  memberIds,
});

const toSurprise = (r: Row): Surprise => ({
  id: Number(r.id),
  nameFr: String(r.name_fr),
  nameEs: String(r.name_es),
  icon: String(r.icon),
  position: Number(r.position),
});

export function getBoard(db: Db): Board {
  const members = db.prepare('SELECT * FROM members ORDER BY position, id').all().map(toMember);
  const links = db.prepare(
    `SELECT tm.task_id, tm.member_id FROM task_members tm
     JOIN members m ON m.id = tm.member_id ORDER BY m.position, m.id`,
  ).all();
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY position, id').all().map((r) =>
    toTask(r, links.filter((l) => l.task_id === r.id).map((l) => Number(l.member_id))),
  );
  return {
    members,
    tasks,
    lang: getMeta(db, 'lang') === 'es' ? 'es' : 'fr',
    mode: getMeta(db, 'mode') === 'parents' ? 'parents' : 'family',
    game: getGame(db),
    garden: JSON.parse(getMeta(db, 'garden') ?? '{"flowers":0,"animals":0}') as Garden, // écrit par setGarden
    surprises: db.prepare('SELECT * FROM surprises ORDER BY position, id').all().map(toSurprise),
  };
}

function getGame(db: Db): Game {
  const saved = getMeta(db, 'game');
  // Écrit uniquement par setGame ; NO_GAME complète les champs absents des parties enregistrées avant leur ajout.
  return saved === undefined ? NO_GAME : { ...NO_GAME, ...(JSON.parse(saved) as Partial<Game>) };
}

export const setGame = (db: Db, game: Game): void => setMeta(db, 'game', JSON.stringify(game));
export const setGarden = (db: Db, garden: Garden): void => setMeta(db, 'garden', JSON.stringify(garden));

/** Arrête la partie en cours ; ses tâches restent sur le tableau. */
export const stopGame = (db: Db): void => setGame(db, { ...getGame(db), stopped: true });

/**
 * Lance le dé rigolo et renvoie le rang du défi (le même si le dé a déjà été lancé, par exemple sur un autre écran).
 * null si la partie n'a pas de dé à lancer. `meta.challenges` retient les défis sortis : { id de tâche: rangs }.
 */
export function rollChallenge(db: Db): number | null {
  const game = getGame(db);
  const { fun } = game;
  if (!fun || game.stopped) return null;
  if (fun.challenge !== null) return fun.challenge;
  const task = getBoard(db).tasks.find((t) => t.id === fun.taskId);
  if (!task || !task.picked || task.done) return null;
  return transaction(db, () => {
    const history = JSON.parse(getMeta(db, 'challenges') ?? '{}') as Record<string, number[]>;
    const { challenge, used } = nextChallenge(history[task.id] ?? [], challengesFor(task).length);
    setMeta(db, 'challenges', JSON.stringify({ ...history, [task.id]: used }));
    setGame(db, { ...game, fun: { ...fun, challenge } });
    return challenge;
  });
}

// ---------- écriture ----------

function nextPosition(db: Db, table: OrderedTable): number {
  const row = db.prepare(`SELECT COALESCE(MAX(position) + 1, 0) AS next FROM ${table}`).get();
  return Number(row?.next ?? 0);
}

const flag = (value: boolean | undefined): number => (value ? 1 : 0);

export function createTask(db: Db, input: TaskInput): number {
  const result = db.prepare(
    'INSERT INTO tasks (name_fr, name_es, icon, done, frequency, crew, same_as, picked, last_done, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    input.nameFr, input.nameEs ?? '', input.icon, flag(input.done), input.frequency ?? 'once', input.crew ?? 'adult',
    input.sameAs ?? null, flag(input.picked), input.lastDone ?? null, nextPosition(db, 'tasks'),
  );
  return Number(result.lastInsertRowid);
}

/** Met à jour les champs fournis. Renvoie false si la tâche n'existe pas. */
export function updateTask(db: Db, id: number, patch: Partial<TaskFields>): boolean {
  const current = getBoard(db).tasks.find((t) => t.id === id);
  if (!current) return false;
  const next = { ...current, ...patch };
  db.prepare(
    'UPDATE tasks SET name_fr = ?, name_es = ?, icon = ?, done = ?, frequency = ?, crew = ?, same_as = ?, picked = ?, last_done = ? WHERE id = ?',
  ).run(
    next.nameFr, next.nameEs, next.icon, flag(next.done), next.frequency, next.crew, next.sameAs, flag(next.picked),
    next.lastDone, id,
  );
  return true;
}

/**
 * Note le jour où une tâche est finie. Si elle est remise à faire le jour même (erreur), la date d'avant revient.
 * Une tâche remise à faire plus tard, par la remise à zéro ou par une nouvelle session, garde sa date.
 */
export function recordDone(db: Db, id: number, done: boolean, today: string): void {
  if (done) {
    db.prepare('UPDATE tasks SET prev_done = last_done, last_done = ? WHERE id = ? AND last_done IS NOT ?').run(today, id, today);
  } else {
    db.prepare('UPDATE tasks SET last_done = prev_done WHERE id = ? AND last_done = ?').run(id, today);
  }
}

export function createMember(db: Db, input: MemberInput): number {
  const result = db.prepare('INSERT INTO members (name, color, avatar, role, position) VALUES (?, ?, ?, ?, ?)')
    .run(input.name, input.color, input.avatar, input.role ?? 'adult', nextPosition(db, 'members'));
  return Number(result.lastInsertRowid);
}

export function updateMember(db: Db, id: number, patch: Partial<MemberFields>): boolean {
  const current = getBoard(db).members.find((m) => m.id === id);
  if (!current) return false;
  const next = { ...current, ...patch };
  db.prepare('UPDATE members SET name = ?, color = ?, avatar = ?, role = ? WHERE id = ?')
    .run(next.name, next.color, next.avatar, next.role, id);
  return true;
}

export function createSurprise(db: Db, input: SurpriseInput): number {
  const result = db.prepare('INSERT INTO surprises (name_fr, name_es, icon, position) VALUES (?, ?, ?, ?)')
    .run(input.nameFr, input.nameEs ?? '', input.icon, nextPosition(db, 'surprises'));
  return Number(result.lastInsertRowid);
}

export function updateSurprise(db: Db, id: number, patch: Partial<SurpriseFields>): boolean {
  const current = getBoard(db).surprises.find((s) => s.id === id);
  if (!current) return false;
  const next = { ...current, ...patch };
  db.prepare('UPDATE surprises SET name_fr = ?, name_es = ?, icon = ? WHERE id = ?').run(next.nameFr, next.nameEs, next.icon, id);
  return true;
}

/** Supprime une ligne ; les attributions liées disparaissent par ON DELETE CASCADE. */
export function deleteRow(db: Db, table: OrderedTable, id: number): boolean {
  return Number(db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id).changes) > 0;
}

/** Remplace les personnes attribuées à une tâche (les ids inconnus sont ignorés). */
export function setTaskMembers(db: Db, taskId: number, memberIds: number[]): boolean {
  if (!db.prepare('SELECT 1 FROM tasks WHERE id = ?').get(taskId)) return false;
  transaction(db, () => replaceTaskMembers(db, taskId, memberIds));
  return true;
}

/**
 * Démarre une session : pose les tâches choisies sur le tableau (même règle que `pickTasks`) et les tire au sort,
 * en une seule transaction. `lang` : langue tirée en famille ; undefined entre parents (langue inchangée).
 */
export function startSession(db: Db, mode: Mode, ids: number[], lang?: Lang): Map<number, number[]> {
  return transaction(db, () => {
    db.prepare('UPDATE tasks SET picked = 0 WHERE done = 1').run();
    const pick = db.prepare('UPDATE tasks SET picked = 1, done = 0 WHERE id = ?');
    for (const id of ids) pick.run(id);
    setMeta(db, 'mode', mode);
    if (lang) setMeta(db, 'lang', lang);
    if (mode === 'family') {
      // Tire aussi la tâche du dé rigolo ; aucune si la partie n'a pas de tâche avec un enfant.
      const taskId = pickFunTask(getBoard(db).tasks, ids);
      const fun = taskId === null ? null : { taskId, challenge: null };
      const last = getGame(db);
      setGame(db, { ...NO_GAME, count: last.count + 1, taskIds: ids, fun, universe: nextUniverse(last, taskId !== null) });
    } else {
      stopGame(db);
    }
    const assignments = drawAssignments(getBoard(db), ids, mode);
    assignments.forEach((memberIds, taskId) => replaceTaskMembers(db, taskId, memberIds));
    return assignments;
  });
}

function replaceTaskMembers(db: Db, taskId: number, memberIds: number[]): void {
  db.prepare('DELETE FROM task_members WHERE task_id = ?').run(taskId);
  const insert = db.prepare(
    'INSERT OR IGNORE INTO task_members (task_id, member_id) SELECT ?, id FROM members WHERE id = ?',
  );
  for (const memberId of memberIds) insert.run(taskId, memberId);
}

/** Réordonne selon la liste d'ids fournie (position = index dans la liste). */
export function reorder(db: Db, table: OrderedTable, ids: number[]): void {
  const update = db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`);
  transaction(db, () => ids.forEach((id, index) => update.run(index, id)));
}

/**
 * Les tâches finies de cette fréquence sont de nouveau à faire : elles quittent le tableau et redeviennent
 * disponibles dans le choix. Celles encore à faire, les attributions et les autres tâches ne changent pas.
 */
export function resetTasks(db: Db, frequency: Exclude<Frequency, 'once'>): void {
  db.prepare('UPDATE tasks SET done = 0, picked = 0 WHERE done = 1 AND frequency = ?').run(frequency);
}
