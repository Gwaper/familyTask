import { beforeEach, describe, expect, it } from 'vitest';
import { createTask, deleteRow, getBoard, openDb, setTaskMembers, updateTask, type Db } from './db.ts';
import { FAMILY_TASKS, importFamilyTasks } from './familyTasks.ts';

describe('importFamilyTasks', () => {
  let db: Db;
  const find = (name: string) => getBoard(db).tasks.find((t) => t.nameFr === name);

  beforeEach(() => {
    db = openDb(':memory:');
  });

  it('ajoute les 12 tâches à un tableau vide, avec les courses liées au menu', () => {
    for (const { id } of getBoard(db).tasks) deleteRow(db, 'tasks', id);
    expect(importFamilyTasks(db)).toBe(12);
    const { tasks } = getBoard(db);
    expect(tasks.map((t) => t.nameFr)).toEqual(FAMILY_TASKS.map((t) => t.nameFr));
    expect(tasks.every((t) => !t.done && t.nameEs !== '' && t.memberIds.length === 0)).toBe(true);
    expect(tasks.filter((t) => t.sameAs !== null).map((t) => t.nameFr)).toEqual(['Faire les courses']);
    expect(find('Faire les courses')?.sameAs).toBe(find('Choisir le menu')?.id);
  });

  it('ne modifie ni ne supprime les tâches existantes, et évite les doublons', () => {
    const menu = createTask(db, { nameFr: ' choisir le MENU', icon: '🍕', frequency: 'daily', crew: 'child' });
    updateTask(db, menu, { done: true });
    setTaskMembers(db, menu, [getBoard(db).members[0].id]);
    const before = getBoard(db).tasks;
    expect(importFamilyTasks(db)).toBe(10); // « Ranger les jouets » et le menu existent déjà
    expect(getBoard(db).tasks.slice(0, before.length)).toEqual(before);
    expect(find('Faire les courses')?.sameAs).toBe(menu);
  });

  it('ne crée pas de chaîne si le menu suit déjà une autre tâche', () => {
    createTask(db, { nameFr: 'Choisir le menu', icon: '📝', sameAs: getBoard(db).tasks[0].id });
    importFamilyTasks(db);
    expect(find('Faire les courses')?.sameAs).toBeNull();
  });

  it('ne s’exécute qu’une fois : une tâche supprimée ne revient pas', () => {
    importFamilyTasks(db);
    deleteRow(db, 'tasks', find('Laver le sol')?.id ?? 0);
    expect(importFamilyTasks(db)).toBe(0);
    expect(find('Laver le sol')).toBeUndefined();
  });
});
