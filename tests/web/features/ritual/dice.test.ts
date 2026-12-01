import { describe, expect, it } from 'vitest';
import type { Member, MemberRole, Task } from '../../../../shared/types.ts';
import { headsAt, participants } from '../../../../web/src/features/ritual/dice.ts';

const member = (id: number, role: MemberRole = 'adult'): Member =>
  ({ id, name: `m${id}`, color: '#000', avatar: '🙂', role, position: id });
const family = (size: number) => Array.from({ length: size }, (_, i) => member(i + 1));

describe('headsAt', () => {
  it('montre chacun autant de fois, sur des emplacements différents', () => {
    for (const size of [1, 2, 3, 4, 5, 6]) {
      const heads = headsAt(family(size), 3);
      const shown = family(size).map((m) => heads.filter((h) => h.member.id === m.id).length);
      expect(new Set(shown).size).toBe(1);
      expect(new Set(heads.map((h) => h.cell)).size).toBe(heads.length);
    }
  });

  it('déplace chaque tête d’un emplacement à l’étape suivante', () => {
    const [before, after] = [headsAt(family(3), 0), headsAt(family(3), 1)];
    expect(after.map((h) => h.member.id)).toEqual(before.map((h) => h.member.id));
    expect(after.every((h, i) => h.cell !== before[i].cell)).toBe(true);
  });

  it('fait passer tout le monde au-delà de 6 personnes, et accepte une famille vide', () => {
    const seen = [0, 1, 2].flatMap((step) => headsAt(family(8), step)).map((h) => h.member.id);
    expect(new Set(seen).size).toBe(8);
    expect(headsAt([], 0)).toEqual([]);
  });
});

describe('participants', () => {
  it('ne garde que les rôles demandés par les tâches choisies', () => {
    const task = (id: number, crew: Task['crew']): Task => ({
      id, nameFr: 'T', nameEs: '', icon: '🧸', done: false, frequency: 'daily', crew, sameAs: null, picked: true, lastDone: null, position: 0, memberIds: [],
    });
    const members = [member(1), member(2, 'child')];
    const tasks = [task(1, 'adult'), task(2, 'child'), task(3, 'child_adult')];
    const ids = (chosen: number[]) => participants({ members, tasks }, chosen).map((m) => m.id);
    expect(ids([1])).toEqual([1]);
    expect(ids([2])).toEqual([2]);
    expect(ids([3])).toEqual([1, 2]);
  });
});
