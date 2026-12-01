import { beforeEach, describe, expect, it } from 'vitest';
import { UNIVERSES } from '../../../shared/types.ts';
import { startSession, stopGame } from '../../../server/application/session.ts';
import type { BoardStore } from '../../../server/ports/BoardStore.ts';
import { memoryStore } from '../../helpers.ts';
import { recordStep } from '../../../server/application/universe.ts';

let store: BoardStore;
let kids: number[];
let adult: number;
const game = () => store.getBoard().game;
const garden = () => store.getBoard().garden;
const finish = (id: number) => {
  store.updateTask(id, { done: true });
  recordStep(store, id);
};
/** Lance des parties jusqu'à tomber sur cet univers. */
const playIn = (universe: string) => {
  do startSession(store, 'family', [...kids, adult], 'fr');
  while (game().universe !== universe);
};

beforeEach(() => {
  store = memoryStore();
  kids = ['A', 'B'].map((nameFr) => store.createTask({ nameFr, icon: '🧸', crew: 'child', frequency: 'daily' }));
  adult = store.createTask({ nameFr: 'C', icon: '🪣' });
});

describe('tour des univers', () => {
  it('passe les quatre univers à tour de rôle, sans compter les sessions parents', () => {
    const seen = Array.from({ length: 8 }, () => {
      startSession(store, 'family', kids, 'fr');
      startSession(store, 'parents', kids);
      return game().universe;
    });
    expect(seen).toEqual([...UNIVERSES, ...UNIVERSES]);
  });
});

describe('partie sans tâche avec un enfant', () => {
  it('n’a ni étape ni dé rigolo, et n’use pas le tour d’un univers', () => {
    startSession(store, 'family', [adult], 'fr');
    expect(game()).toMatchObject({ count: 1, fun: null });
    startSession(store, 'family', kids, 'fr');
    expect(game().universe).toBe('cats');
    startSession(store, 'family', [adult], 'fr');
    finish(adult);
    expect(game().rewarded).toBe(false);
    startSession(store, 'family', kids, 'fr');
    expect(game().universe).toBe('garden');
  });
});

describe('jardin', () => {
  it('fait pousser une fleur par étape, puis un animal à la fin, sans compter les tâches d’adulte', () => {
    playIn('garden');
    finish(adult);
    expect(garden()).toEqual({ flowers: 0, animals: 0 });
    finish(kids[0]);
    expect(garden()).toEqual({ flowers: 1, animals: 0 });
    finish(kids[1]);
    expect(garden()).toEqual({ flowers: 2, animals: 1 });
  });

  it('ne perd rien et ne compte pas deux fois : tâche remise à faire, remise à zéro, arrêt, autre univers', () => {
    playIn('garden');
    finish(kids[0]);
    store.updateTask(kids[0], { done: false });
    expect(garden().flowers).toBe(1);
    finish(kids[0]);
    expect(garden().flowers).toBe(1);
    finish(kids[1]);
    store.updateTask(kids[1], { done: false });
    finish(kids[1]);
    expect(garden()).toEqual({ flowers: 2, animals: 1 });
    store.resetTasks('daily');
    stopGame(store);
    playIn('chest');
    finish(kids[0]);
    expect(garden()).toEqual({ flowers: 2, animals: 1 });
    playIn('garden');
    finish(kids[0]);
    expect(garden()).toEqual({ flowers: 3, animals: 1 });
  });
});

describe('coffre', () => {
  const open = () => {
    playIn('chest');
    finish(kids[0]);
    expect(game().surprise).toBeNull();
    finish(kids[1]);
    return game().surprise?.nameFr;
  };

  it('propose 6 surprises au départ, et les fait toutes passer avant d’en revoir une', () => {
    const names = store.getBoard().surprises.map((s) => s.nameFr);
    expect(names).toHaveLength(6);
    expect(new Set(Array.from({ length: 6 }, open))).toEqual(new Set(names));
  });

  it('s’ouvre aussi avec une seule surprise ou aucune, et garde celle déjà tirée', () => {
    for (const { id } of store.getBoard().surprises) store.deleteRow('surprises', id);
    expect(open()).toBeUndefined();
    expect(game().rewarded).toBe(true);
    const id = store.createSurprise({ nameFr: 'Danser', nameEs: 'Bailar', icon: '💃' });
    expect([open(), open()]).toEqual(['Danser', 'Danser']);
    store.deleteRow('surprises', id);
    expect(game().surprise).toEqual({ nameFr: 'Danser', nameEs: 'Bailar', icon: '💃' });
  });
});
