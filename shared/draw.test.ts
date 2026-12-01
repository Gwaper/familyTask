import { describe, expect, it } from 'vitest';
import type { Board, Member, MemberRole, Task, TaskCrew } from './types.ts';
import { drawAssignments, drawLang } from './draw.ts';
import { canFollow } from './links.ts';

const member = (id: number, role: MemberRole): Member => ({ id, name: `m${id}`, color: '#000', avatar: '🙂', role, position: id });
const task = (id: number, crew: TaskCrew, done = false): Task => ({
  id, nameFr: `t${id}`, nameEs: '', icon: '🧸', done, frequency: 'daily', crew, sameAs: null, position: id, memberIds: [],
});

const papa = member(1, 'adult');
const maman = member(2, 'adult');
const lea = member(3, 'child');
const roles = (board: Board, ids: number[] = []) => ids.map((id) => board.members.find((m) => m.id === id)?.role);

describe('drawAssignments', () => {
  it('respecte le type de chaque tâche', () => {
    const board: Board = { members: [papa, maman, lea], tasks: [task(1, 'adult'), task(2, 'child_adult'), task(3, 'child')], lang: 'fr' };
    const result = drawAssignments(board);
    expect(roles(board, result.get(1))).toEqual(['adult']);
    expect(roles(board, result.get(2))).toEqual(['child', 'adult']);
    expect(roles(board, result.get(3))).toEqual(['child']);
  });

  it('équilibre les tâches entre les membres du même rôle', () => {
    const board: Board = { members: [papa, maman], tasks: [1, 2, 3, 4].map((id) => task(id, 'adult')), lang: 'fr' };
    const counts = [...drawAssignments(board).values()].flat().reduce(
      (acc, id) => acc.set(id, (acc.get(id) ?? 0) + 1),
      new Map<number, number>(),
    );
    expect(counts).toEqual(new Map([[1, 2], [2, 2]]));
  });

  it('ignore les tâches finies', () => {
    const board: Board = { members: [papa], tasks: [task(1, 'adult', true), task(2, 'adult')], lang: 'fr' };
    expect([...drawAssignments(board).keys()]).toEqual([2]);
  });

  it('laisse vide un rôle sans aucun membre', () => {
    const board: Board = { members: [papa], tasks: [task(1, 'child'), task(2, 'child_adult')], lang: 'fr' };
    const result = drawAssignments(board);
    expect(result.get(1)).toEqual([]);
    expect(result.get(2)).toEqual([papa.id]);
  });

  it('départage les égalités avec le hasard fourni', () => {
    const board: Board = { members: [papa, maman], tasks: [task(1, 'adult')], lang: 'fr' };
    expect(drawAssignments(board, () => 0).get(1)).toEqual([papa.id]);
    expect(drawAssignments(board, () => 0.99).get(1)).toEqual([maman.id]);
  });
});

describe('tâches liées', () => {
  const menu = task(2, 'adult');
  const courses: Task = { ...task(1, 'adult'), sameAs: 2 };

  it('donne la même personne aux deux tâches, quel que soit leur ordre', () => {
    const board: Board = { members: [papa, maman], tasks: [courses, menu, task(3, 'adult'), task(4, 'adult')], lang: 'fr' };
    for (let i = 0; i < 30; i++) {
      const result = drawAssignments(board);
      expect(result.get(1)).toEqual(result.get(2));
      // L'équilibre est conservé : l'autre adulte reçoit les deux tâches restantes.
      expect(result.get(3)).toEqual(result.get(4));
      expect(result.get(3)).not.toEqual(result.get(1));
    }
  });

  it('reprend la personne de la tâche suivie même si elle est déjà finie', () => {
    const board: Board = { members: [papa, maman], tasks: [courses, { ...menu, done: true, memberIds: [maman.id] }], lang: 'fr' };
    for (let i = 0; i < 10; i++) expect(drawAssignments(board).get(1)).toEqual([maman.id]);
  });

  it('ne reprend que la personne du bon rôle', () => {
    const board: Board = { members: [papa, maman, lea], tasks: [{ ...courses, crew: 'child_adult' }, menu], lang: 'fr' };
    const result = drawAssignments(board);
    expect(result.get(1)).toEqual([lea.id, ...(result.get(2) ?? [])]);
  });
});

describe('canFollow', () => {
  const tasks: Task[] = [task(1, 'adult'), { ...task(2, 'adult'), sameAs: 1 }, task(3, 'adult')];

  it('accepte une tâche libre, refuse soi-même, une tâche inconnue et les chaînes', () => {
    expect(canFollow(tasks, 3, 1)).toBe(true);
    expect(canFollow(tasks, undefined, 1)).toBe(true);
    expect(canFollow(tasks, 2, 1)).toBe(true); // lien déjà en place
    expect(canFollow(tasks, 1, 1)).toBe(false);
    expect(canFollow(tasks, 3, 99)).toBe(false);
    expect(canFollow(tasks, 3, 2)).toBe(false);
    expect(canFollow(tasks, 1, 3)).toBe(false);
  });
});

describe('drawLang', () => {
  it('tire FR ou ES', () => {
    expect(drawLang(() => 0)).toBe('fr');
    expect(drawLang(() => 0.99)).toBe('es');
  });
});
