import { describe, expect, it } from 'vitest';
import type { Member, MemberRole, Task } from '../../../shared/types.ts';
import { headsAt, participants } from './dice.ts';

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
  it('ne garde que les rôles demandés par les tâches « À faire »', () => {
    const task = (crew: Task['crew'], done: boolean): Task => ({
      id: 1, nameFr: 'T', nameEs: '', icon: '🧸', done, frequency: 'daily', crew, sameAs: null, position: 0, memberIds: [],
    });
    const members = [member(1), member(2, 'child')];
    const ids = (tasks: Task[]) => participants({ members, tasks, lang: 'fr' }).map((m) => m.id);
    expect(ids([task('adult', false), task('child', true)])).toEqual([1]);
    expect(ids([task('child_adult', false)])).toEqual([1, 2]);
  });
});
