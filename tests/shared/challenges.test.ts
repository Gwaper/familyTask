import { describe, expect, it } from 'vitest';
import { challengesFor, nextChallenge, pickFunTask } from '../../shared/challenges.ts';
import { TASK_CHALLENGES } from '../../shared/content/challenges.ts';
import type { Task } from '../../shared/types.ts';

const task = (id: number, crew: Task['crew']): Task => ({
  id, nameFr: `T${id}`, nameEs: '', icon: '🧸', done: false, frequency: 'once', crew,
  sameAs: null, picked: true, lastDone: null, position: id, memberIds: [],
});

describe('challengesFor', () => {
  it('a 4 défis différents par tâche, en deux langues et avec 4 images différentes', () => {
    for (const list of [...Object.values(TASK_CHALLENGES), challengesFor({ nameFr: 'Autre tâche' })]) {
      expect(new Set(list.map((c) => c.emoji)).size).toBe(4);
      expect(new Set(list.map((c) => c.fr)).size).toBe(4);
      expect(list.every((c) => c.fr && c.es)).toBe(true);
    }
  });

  it('retrouve les défis par le nom, sinon en donne des passe-partout', () => {
    expect(challengesFor({ nameFr: ' ranger les JOUETS ' })).toBe(TASK_CHALLENGES['Ranger les jouets']);
    expect(challengesFor({ nameFr: 'Autre tâche' })[0].emoji).toBe('🤖');
  });
});

describe('pickFunTask', () => {
  it('choisit une tâche de la partie avec un enfant, jamais une tâche d’adulte', () => {
    const tasks = [task(1, 'adult'), task(2, 'child'), task(3, 'child_adult'), task(4, 'child')];
    expect(pickFunTask(tasks, [1, 2, 3], () => 0)).toBe(2);
    expect(pickFunTask(tasks, [1, 2, 3], () => 0.99)).toBe(3);
    expect(pickFunTask(tasks, [1])).toBeNull();
  });
});

describe('nextChallenge', () => {
  it('fait passer les 4 défis avant d’en revoir un, et ne répète jamais le dernier', () => {
    for (let run = 0; run < 50; run++) {
      let used: number[] = [];
      const drawn: number[] = [];
      for (let i = 0; i < 12; i++) {
        const next = nextChallenge(used, 4);
        used = next.used;
        drawn.push(next.challenge);
      }
      expect([...drawn.slice(0, 4)].sort()).toEqual([0, 1, 2, 3]);
      expect([...drawn.slice(4, 8)].sort()).toEqual([0, 1, 2, 3]);
      expect(drawn.every((c, i) => i === 0 || c !== drawn[i - 1])).toBe(true);
    }
  });
});
