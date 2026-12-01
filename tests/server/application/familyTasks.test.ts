import { beforeEach, describe, expect, it } from 'vitest';
import { applyFamilyCrews, importFamilyTasks } from '../../../server/application/familyTasks.ts';
import { FAMILY_TASK_BATCHES } from '../../../server/content/familyTasks.ts';
import type { BoardStore } from '../../../server/ports/BoardStore.ts';
import { memoryStore } from '../../helpers.ts';

describe('importFamilyTasks', () => {
  let store: BoardStore;
  const find = (name: string) => store.getBoard().tasks.find((t) => t.nameFr === name);

  beforeEach(() => {
    store = memoryStore();
  });

  it('ajoute les 13 tâches à un tableau vide, avec les courses liées au menu', () => {
    for (const { id } of store.getBoard().tasks) store.deleteRow('tasks', id);
    expect(importFamilyTasks(store)).toBe(13);
    const { tasks } = store.getBoard();
    expect(tasks.map((t) => t.nameFr)).toEqual(FAMILY_TASK_BATCHES.flat().map((t) => t.nameFr));
    expect(tasks.every((t) => !t.done && t.nameEs !== '' && t.memberIds.length === 0)).toBe(true);
    expect(tasks.filter((t) => t.sameAs !== null).map((t) => t.nameFr)).toEqual(['Faire les courses']);
    expect(find('Faire les courses')?.sameAs).toBe(find('Choisir le menu')?.id);
  });

  it('ne modifie ni ne supprime les tâches existantes, et évite les doublons', () => {
    const menu = store.createTask({ nameFr: ' choisir le MENU', icon: '🍕', frequency: 'daily', crew: 'child' });
    store.updateTask(menu, { done: true });
    store.setTaskMembers(menu, [store.getBoard().members[0].id]);
    const before = store.getBoard().tasks;
    expect(importFamilyTasks(store)).toBe(11); // « Ranger les jouets » et le menu existent déjà
    expect(store.getBoard().tasks.slice(0, before.length)).toEqual(before);
    expect(find('Faire les courses')?.sameAs).toBe(menu);
  });

  it('ne crée pas de chaîne si le menu suit déjà une autre tâche', () => {
    store.createTask({ nameFr: 'Choisir le menu', icon: '📝', sameAs: store.getBoard().tasks[0].id });
    importFamilyTasks(store);
    expect(find('Faire les courses')?.sameAs).toBeNull();
  });

  it('n’ajoute que les nouveaux lots à une base qui a déjà importé le premier', () => {
    store.setMeta('family_tasks', '1');
    expect(importFamilyTasks(store)).toBe(1);
    expect(find('Changer les serviettes')).toMatchObject({ frequency: 'weekly', crew: 'child_adult' });
    expect(find('Choisir le menu')).toBeUndefined();
    expect(store.getMeta('family_tasks')).toBe('2');
  });

  it('ne s’exécute qu’une fois : une tâche supprimée ne revient pas', () => {
    importFamilyTasks(store);
    store.deleteRow('tasks', find('Laver le sol')?.id ?? 0);
    expect(importFamilyTasks(store)).toBe(0);
    expect(find('Laver le sol')).toBeUndefined();
  });
});

describe('applyFamilyCrews', () => {
  it('applique les réglages choisis une seule fois, sans écraser un autre choix', () => {
    const store = memoryStore();
    importFamilyTasks(store);
    const find = (name: string) => store.getBoard().tasks.find((t) => t.nameFr === name);
    store.updateTask(find('Ranger les livres')?.id ?? 0, { crew: 'child_adult' });

    expect(applyFamilyCrews(store)).toBe(2);
    expect(find('Ranger les jouets')?.crew).toBe('child');
    expect(find('Lancer / étendre une lessive')?.crew).toBe('child_adult');
    expect(find('Ranger les livres')?.crew).toBe('child_adult');
    expect(find('Laver le sol')?.crew).toBe('adult');

    store.updateTask(find('Ranger les jouets')?.id ?? 0, { crew: 'adult' });
    expect(applyFamilyCrews(store)).toBe(0);
    expect(find('Ranger les jouets')?.crew).toBe('adult');
  });
});
