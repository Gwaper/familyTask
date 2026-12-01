import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { NO_GAME } from '../../../../shared/types.ts';
import { createSqliteStore } from '../../../../server/adapters/sqlite/sqliteStore.ts';
import type { BoardStore } from '../../../../server/ports/BoardStore.ts';
import { memoryStore } from '../../../helpers.ts';

let store: BoardStore;
const tempFile = () => join(mkdtempSync(join(tmpdir(), 'kanban-')), 'kanban.db');
const task = (id: number) => store.getBoard().tasks.find((t) => t.id === id);

beforeEach(() => {
  store = memoryStore();
});

describe('tâches', () => {
  it('change le statut à faire ↔ fini', () => {
    const id = store.createTask({ nameFr: 'Mettre la table', icon: '🍽️' });
    expect(store.updateTask(id, { done: true })).toBe(true);
    expect(task(id)?.done).toBe(true);
    store.updateTask(id, { done: false });
    expect(task(id)?.done).toBe(false);
  });

  it('accepte une tâche sans nom espagnol', () => {
    const id = store.createTask({ nameFr: 'Arroser les plantes', icon: '🌱' });
    expect(task(id)).toMatchObject({ nameFr: 'Arroser les plantes', nameEs: '', frequency: 'once', sameAs: null });
  });

  it('renvoie false pour une tâche inconnue', () => {
    expect(store.updateTask(999, { done: true })).toBe(false);
    expect(store.setTaskMembers(999, [1])).toBe(false);
  });

  it('réordonne', () => {
    const [a, b] = store.getBoard().tasks.map((t) => t.id);
    store.reorder('tasks', [b, a]);
    expect(store.getBoard().tasks.map((t) => t.id)).toEqual([b, a]);
  });
});

describe('attributions', () => {
  it('attribue plusieurs personnes à une même tâche, dans l’ordre des membres', () => {
    const [papa, maman] = store.getBoard().members.map((m) => m.id);
    const [jouets] = store.getBoard().tasks.map((t) => t.id);
    store.setTaskMembers(jouets, [maman, papa]);
    expect(task(jouets)?.memberIds).toEqual([papa, maman]);
  });

  it('ignore les membres inconnus et les doublons', () => {
    const [papa] = store.getBoard().members.map((m) => m.id);
    const [jouets] = store.getBoard().tasks.map((t) => t.id);
    store.setTaskMembers(jouets, [papa, papa, 999]);
    expect(task(jouets)?.memberIds).toEqual([papa]);
  });

  it('retire un membre supprimé de ses attributions', () => {
    const lea = store.createMember({ name: 'Léa', color: '#22c55e', avatar: '👧' });
    const [papa] = store.getBoard().members.map((m) => m.id);
    const [jouets, livres] = store.getBoard().tasks.map((t) => t.id);
    store.setTaskMembers(jouets, [papa, lea]);
    store.setTaskMembers(livres, [lea]);
    expect(store.deleteRow('members', lea)).toBe(true);
    expect(store.getBoard().members.some((m) => m.id === lea)).toBe(false);
    expect(task(jouets)?.memberIds).toEqual([papa]);
    expect(task(livres)?.memberIds).toEqual([]);
  });

  it('supprime les attributions d’une tâche supprimée', () => {
    const file = tempFile();
    const fileStore = createSqliteStore(file);
    const papa = fileStore.createMember({ name: 'Papa', color: '#000', avatar: '👨' });
    const jouets = fileStore.createTask({ nameFr: 'Ranger les jouets', icon: '🧸' });
    fileStore.setTaskMembers(jouets, [papa]);
    fileStore.deleteRow('tasks', jouets);
    fileStore.close();
    const raw = new DatabaseSync(file);
    expect(raw.prepare('SELECT COUNT(*) AS n FROM task_members').get()?.n).toBe(0);
    raw.close();
  });
});

describe('adulte / enfant', () => {
  it('membre adulte et tâche « adulte » par défaut, modifiables', () => {
    const lea = store.createMember({ name: 'Léa', color: '#22c55e', avatar: '👧', role: 'child' });
    const id = store.createTask({ nameFr: 'Mettre la table', icon: '🍽️' });
    expect(store.getBoard().members.map((m) => m.role)).toEqual(['adult', 'adult', 'child']);
    expect(task(id)?.crew).toBe('adult');
    store.updateTask(id, { crew: 'child_adult' });
    store.updateMember(lea, { role: 'adult' });
    expect(task(id)?.crew).toBe('child_adult');
    expect(store.getBoard().members.find((m) => m.id === lea)?.role).toBe('adult');
  });

  it('relit une partie enregistrée avant l’ajout du dé rigolo', () => {
    store.setMeta('game', JSON.stringify({ count: 3, taskIds: [1], stopped: false }));
    expect(store.getBoard().game).toEqual({ ...NO_GAME, count: 3, taskIds: [1] });
  });

  it('supprimer une tâche suivie retire seulement le lien', () => {
    const menu = store.createTask({ nameFr: 'Choisir le menu', icon: '📝' });
    const courses = store.createTask({ nameFr: 'Faire les courses', icon: '🛒', sameAs: menu });
    expect(task(courses)?.sameAs).toBe(menu);
    store.deleteRow('tasks', menu);
    expect(task(courses)?.sameAs).toBeNull();
  });

  it('ajoute les colonnes à une base existante', () => {
    const file = tempFile();
    const old = new DatabaseSync(file);
    old.exec(`
      CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL, avatar TEXT NOT NULL, position INTEGER NOT NULL);
      CREATE TABLE tasks (id INTEGER PRIMARY KEY, name_fr TEXT NOT NULL, name_es TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0, recurring INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL);
      INSERT INTO members (name, color, avatar, position) VALUES ('Papa', '#000', '👨', 0);
      INSERT INTO tasks (name_fr, icon, recurring, position) VALUES ('Ranger', '🧸', 1, 0), ('Garage', '🧰', 0, 1);
    `);
    old.close();
    const migrated = createSqliteStore(file);
    const { members, tasks } = migrated.getBoard();
    expect([members[0].role, tasks[0].crew, tasks[0].sameAs]).toEqual(['adult', 'adult', null]);
    expect(tasks[0].lastDone).toBeNull();
    expect(tasks.slice(0, 2).map((t) => t.frequency)).toEqual(['daily', 'once']);
    migrated.updateTask(tasks[0].id, { frequency: 'weekly' });
    migrated.close();
    // La conversion n'est faite qu'une fois : un redémarrage garde la nouvelle fréquence.
    const reopened = createSqliteStore(file);
    expect(reopened.getBoard().tasks[0].frequency).toBe('weekly');
    reopened.close();
  });
});
