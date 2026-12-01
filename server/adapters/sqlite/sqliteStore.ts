import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import {
  NO_GAME, type Board, type Garden, type Surprise, type Game, type Member, type MemberRole, type Task, type TaskCrew, type Frequency,
  type OrderedTable,
} from '../../../shared/types.ts';
import type { BoardStore } from '../../ports/BoardStore.ts';

type Row = Record<string, SQLOutputValue>;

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

/**
 * Migration des bases créées avant l'ajout d'une colonne (CREATE TABLE IF NOT EXISTS ne les modifie pas).
 * Renvoie true si la colonne vient d'être ajoutée.
 */
function addColumnIfMissing(db: DatabaseSync, table: OrderedTable, column: string, definition: string): boolean {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (columns.some((c) => c.name === column)) return false;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  return true;
}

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

const flag = (value: boolean | undefined): number => (value ? 1 : 0);

/** Ouvre (ou crée) la base SQLite, avec le schéma et les migrations à jour. `':memory:'` pour les tests. */
export function createSqliteStore(file: string): BoardStore {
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

  const nextPosition = (table: OrderedTable): number =>
    Number(db.prepare(`SELECT COALESCE(MAX(position) + 1, 0) AS next FROM ${table}`).get()?.next ?? 0);

  const getMeta = (key: string): string | undefined => {
    const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
    return row ? String(row.value) : undefined;
  };

  const setMeta = (key: string, value: string): void => {
    db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run(key, value);
  };

  const getGame = (): Game => {
    const saved = getMeta('game');
    // Écrit uniquement par setGame ; NO_GAME complète les champs absents des parties enregistrées avant leur ajout.
    return saved === undefined ? NO_GAME : { ...NO_GAME, ...(JSON.parse(saved) as Partial<Game>) };
  };

  const getBoard = (): Board => {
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
      lang: getMeta('lang') === 'es' ? 'es' : 'fr',
      mode: getMeta('mode') === 'parents' ? 'parents' : 'family',
      game: getGame(),
      garden: JSON.parse(getMeta('garden') ?? '{"flowers":0,"animals":0}') as Garden, // écrit par setGarden
      surprises: db.prepare('SELECT * FROM surprises ORDER BY position, id').all().map(toSurprise),
    };
  };

  let depth = 0;
  const transaction = <T>(fn: () => T): T => {
    if (depth > 0) return fn();
    db.exec('BEGIN');
    depth++;
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    } finally {
      depth--;
    }
  };

  return {
    getBoard,
    getMeta,
    setMeta,
    transaction,

    createTask(input) {
      const result = db.prepare(
        'INSERT INTO tasks (name_fr, name_es, icon, done, frequency, crew, same_as, picked, last_done, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ).run(
        input.nameFr, input.nameEs ?? '', input.icon, flag(input.done), input.frequency ?? 'once', input.crew ?? 'adult',
        input.sameAs ?? null, flag(input.picked), input.lastDone ?? null, nextPosition('tasks'),
      );
      return Number(result.lastInsertRowid);
    },

    updateTask(id, patch) {
      const current = getBoard().tasks.find((t) => t.id === id);
      if (!current) return false;
      const next = { ...current, ...patch };
      db.prepare(
        'UPDATE tasks SET name_fr = ?, name_es = ?, icon = ?, done = ?, frequency = ?, crew = ?, same_as = ?, picked = ?, last_done = ? WHERE id = ?',
      ).run(
        next.nameFr, next.nameEs, next.icon, flag(next.done), next.frequency, next.crew, next.sameAs, flag(next.picked),
        next.lastDone, id,
      );
      return true;
    },

    createMember(input) {
      const result = db.prepare('INSERT INTO members (name, color, avatar, role, position) VALUES (?, ?, ?, ?, ?)')
        .run(input.name, input.color, input.avatar, input.role ?? 'adult', nextPosition('members'));
      return Number(result.lastInsertRowid);
    },

    updateMember(id, patch) {
      const current = getBoard().members.find((m) => m.id === id);
      if (!current) return false;
      const next = { ...current, ...patch };
      db.prepare('UPDATE members SET name = ?, color = ?, avatar = ?, role = ? WHERE id = ?')
        .run(next.name, next.color, next.avatar, next.role, id);
      return true;
    },

    createSurprise(input) {
      const result = db.prepare('INSERT INTO surprises (name_fr, name_es, icon, position) VALUES (?, ?, ?, ?)')
        .run(input.nameFr, input.nameEs ?? '', input.icon, nextPosition('surprises'));
      return Number(result.lastInsertRowid);
    },

    updateSurprise(id, patch) {
      const current = getBoard().surprises.find((s) => s.id === id);
      if (!current) return false;
      const next = { ...current, ...patch };
      db.prepare('UPDATE surprises SET name_fr = ?, name_es = ?, icon = ? WHERE id = ?').run(next.nameFr, next.nameEs, next.icon, id);
      return true;
    },

    // Les attributions liées disparaissent par ON DELETE CASCADE.
    deleteRow: (table, id) => Number(db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id).changes) > 0,

    setTaskMembers(taskId, memberIds) {
      if (!db.prepare('SELECT 1 FROM tasks WHERE id = ?').get(taskId)) return false;
      transaction(() => {
        db.prepare('DELETE FROM task_members WHERE task_id = ?').run(taskId);
        const insert = db.prepare(
          'INSERT OR IGNORE INTO task_members (task_id, member_id) SELECT ?, id FROM members WHERE id = ?',
        );
        for (const memberId of memberIds) insert.run(taskId, memberId);
      });
      return true;
    },

    reorder(table, ids) {
      const update = db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`);
      transaction(() => ids.forEach((id, index) => update.run(index, id)));
    },

    recordDone(id, done, today) {
      if (done) {
        db.prepare('UPDATE tasks SET prev_done = last_done, last_done = ? WHERE id = ? AND last_done IS NOT ?').run(today, id, today);
      } else {
        db.prepare('UPDATE tasks SET last_done = prev_done WHERE id = ? AND last_done = ?').run(id, today);
      }
    },

    resetTasks(frequency) {
      db.prepare('UPDATE tasks SET done = 0, picked = 0 WHERE done = 1 AND frequency = ?').run(frequency);
    },

    placeOnBoard(ids) {
      transaction(() => {
        db.prepare('UPDATE tasks SET picked = 0 WHERE done = 1').run();
        const pick = db.prepare('UPDATE tasks SET picked = 1, done = 0 WHERE id = ?');
        for (const id of ids) pick.run(id);
      });
    },

    setGame: (game) => setMeta('game', JSON.stringify(game)),
    setGarden: (garden) => setMeta('garden', JSON.stringify(garden)),
    close: () => db.close(),
  };
}
