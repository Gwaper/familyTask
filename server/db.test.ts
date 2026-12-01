import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { NO_GAME } from '../shared/types.ts';
import { pickTasks } from '../shared/session.ts';
import {
  createMember, createTask, deleteRow, getBoard, openDb, reorder, setMeta, setTaskMembers, startSession, updateMember, updateTask, type Db,
} from './db.ts';

let db: Db;
const task = (id: number) => getBoard(db).tasks.find((t) => t.id === id);

beforeEach(() => {
  db = openDb(':memory:');
});

describe('seed', () => {
  it('crée 2 parents et 2 tâches récurrentes sans attribution', () => {
    const { members, tasks } = getBoard(db);
    expect(members.map((m) => m.name)).toEqual(['Papa', 'Maman']);
    expect(tasks.map((t) => [t.nameFr, t.nameEs, t.frequency, t.done, t.memberIds])).toEqual([
      ['Ranger les jouets', 'Recoger los juguetes', 'daily', false, []],
      ['Ranger les livres', 'Recoger los libros', 'daily', false, []],
    ]);
  });
});

describe('tâches', () => {
  it('change le statut à faire ↔ fini', () => {
    const id = createTask(db, { nameFr: 'Mettre la table', icon: '🍽️' });
    expect(updateTask(db, id, { done: true })).toBe(true);
    expect(task(id)?.done).toBe(true);
    updateTask(db, id, { done: false });
    expect(task(id)?.done).toBe(false);
  });

  it('accepte une tâche sans nom espagnol', () => {
    const id = createTask(db, { nameFr: 'Arroser les plantes', icon: '🌱' });
    expect(task(id)).toMatchObject({ nameFr: 'Arroser les plantes', nameEs: '', frequency: 'once', sameAs: null });
  });

  it('renvoie false pour une tâche inconnue', () => {
    expect(updateTask(db, 999, { done: true })).toBe(false);
    expect(setTaskMembers(db, 999, [1])).toBe(false);
  });

  it('réordonne', () => {
    const [a, b] = getBoard(db).tasks.map((t) => t.id);
    reorder(db, 'tasks', [b, a]);
    expect(getBoard(db).tasks.map((t) => t.id)).toEqual([b, a]);
  });
});

describe('attributions', () => {
  it('attribue plusieurs personnes à une même tâche, dans l’ordre des membres', () => {
    const [papa, maman] = getBoard(db).members.map((m) => m.id);
    const [jouets] = getBoard(db).tasks.map((t) => t.id);
    setTaskMembers(db, jouets, [maman, papa]);
    expect(task(jouets)?.memberIds).toEqual([papa, maman]);
  });

  it('ignore les membres inconnus et les doublons', () => {
    const [papa] = getBoard(db).members.map((m) => m.id);
    const [jouets] = getBoard(db).tasks.map((t) => t.id);
    setTaskMembers(db, jouets, [papa, papa, 999]);
    expect(task(jouets)?.memberIds).toEqual([papa]);
  });

  it('retire un membre supprimé de ses attributions', () => {
    const lea = createMember(db, { name: 'Léa', color: '#22c55e', avatar: '👧' });
    const [papa] = getBoard(db).members.map((m) => m.id);
    const [jouets, livres] = getBoard(db).tasks.map((t) => t.id);
    setTaskMembers(db, jouets, [papa, lea]);
    setTaskMembers(db, livres, [lea]);
    expect(deleteRow(db, 'members', lea)).toBe(true);
    expect(getBoard(db).members.some((m) => m.id === lea)).toBe(false);
    expect(task(jouets)?.memberIds).toEqual([papa]);
    expect(task(livres)?.memberIds).toEqual([]);
  });

  it('supprime les attributions d’une tâche supprimée', () => {
    const [papa] = getBoard(db).members.map((m) => m.id);
    const [jouets] = getBoard(db).tasks.map((t) => t.id);
    setTaskMembers(db, jouets, [papa]);
    deleteRow(db, 'tasks', jouets);
    expect(db.prepare('SELECT COUNT(*) AS n FROM task_members').get()?.n).toBe(0);
  });

  it('démarre une session : choisies tirées au sort, finies retirées, restantes inchangées', () => {
    const [papa, maman] = getBoard(db).members.map((m) => m.id);
    const [chosen, finished] = getBoard(db).tasks.map((t) => t.id);
    const left = createTask(db, { nameFr: 'Faire les courses', icon: '🛒', picked: true });
    updateTask(db, chosen, { done: true });
    updateTask(db, finished, { done: true, picked: true });
    setTaskMembers(db, chosen, [papa, maman]);
    setTaskMembers(db, left, [papa, maman]);
    const expected = pickTasks(getBoard(db).tasks, [chosen]).map((t) => [t.id, t.picked, t.done]);

    const assignments = startSession(db, 'parents', [chosen]);
    expect([...assignments.keys()]).toEqual([chosen]);
    // Le serveur et la mise à jour optimiste de l'écran appliquent la même règle.
    expect(getBoard(db).tasks.map((t) => [t.id, t.picked, t.done])).toEqual(expected);
    expect(expected).toEqual([[chosen, true, false], [finished, false, true], [left, true, false]]);
    expect(task(chosen)?.memberIds).toEqual(assignments.get(chosen));
    expect(task(left)?.memberIds).toEqual([papa, maman]);
    expect(getBoard(db)).toMatchObject({ mode: 'parents', lang: 'fr' });
  });
});

describe('adulte / enfant', () => {
  it('membre adulte et tâche « adulte » par défaut, modifiables', () => {
    const lea = createMember(db, { name: 'Léa', color: '#22c55e', avatar: '👧', role: 'child' });
    const id = createTask(db, { nameFr: 'Mettre la table', icon: '🍽️' });
    expect(getBoard(db).members.map((m) => m.role)).toEqual(['adult', 'adult', 'child']);
    expect(task(id)?.crew).toBe('adult');
    updateTask(db, id, { crew: 'child_adult' });
    updateMember(db, lea, { role: 'adult' });
    expect(task(id)?.crew).toBe('child_adult');
    expect(getBoard(db).members.find((m) => m.id === lea)?.role).toBe('adult');
  });

  it('relit une partie enregistrée avant l’ajout du dé rigolo', () => {
    setMeta(db, 'game', JSON.stringify({ count: 3, taskIds: [1], stopped: false }));
    expect(getBoard(db).game).toEqual({ ...NO_GAME, count: 3, taskIds: [1] });
  });

  it('supprimer une tâche suivie retire seulement le lien', () => {
    const menu = createTask(db, { nameFr: 'Choisir le menu', icon: '📝' });
    const courses = createTask(db, { nameFr: 'Faire les courses', icon: '🛒', sameAs: menu });
    expect(task(courses)?.sameAs).toBe(menu);
    deleteRow(db, 'tasks', menu);
    expect(task(courses)?.sameAs).toBeNull();
  });

  it('ajoute les colonnes à une base existante', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'kanban-')), 'old.db');
    const old = new DatabaseSync(file);
    old.exec(`
      CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL, avatar TEXT NOT NULL, position INTEGER NOT NULL);
      CREATE TABLE tasks (id INTEGER PRIMARY KEY, name_fr TEXT NOT NULL, name_es TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0, recurring INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL);
      INSERT INTO members (name, color, avatar, position) VALUES ('Papa', '#000', '👨', 0);
      INSERT INTO tasks (name_fr, icon, recurring, position) VALUES ('Ranger', '🧸', 1, 0), ('Garage', '🧰', 0, 1);
    `);
    old.close();
    const migrated = openDb(file);
    const { members, tasks } = getBoard(migrated);
    expect([members[0].role, tasks[0].crew, tasks[0].sameAs]).toEqual(['adult', 'adult', null]);
    expect(tasks[0].lastDone).toBeNull();
    expect(tasks.slice(0, 2).map((t) => t.frequency)).toEqual(['daily', 'once']);
    updateTask(migrated, tasks[0].id, { frequency: 'weekly' });
    migrated.close();
    // La conversion n'est faite qu'une fois : un redémarrage garde la nouvelle fréquence.
    const reopened = openDb(file);
    expect(getBoard(reopened).tasks[0].frequency).toBe('weekly');
    reopened.close();
  });
});
