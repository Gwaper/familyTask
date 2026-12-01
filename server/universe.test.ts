import { beforeEach, describe, expect, it } from 'vitest';
import { UNIVERSES } from '../shared/types.ts';
import { createSurprise, createTask, deleteRow, getBoard, openDb, resetTasks, startSession, stopGame, updateTask, type Db } from './db.ts';
import { recordStep } from './universe.ts';

let db: Db;
let kids: number[];
let adult: number;
const game = () => getBoard(db).game;
const garden = () => getBoard(db).garden;
const finish = (id: number) => {
  updateTask(db, id, { done: true });
  recordStep(db, id);
};
/** Lance des parties jusqu'à tomber sur cet univers. */
const playIn = (universe: string) => {
  do startSession(db, 'family', [...kids, adult], 'fr');
  while (game().universe !== universe);
};

beforeEach(() => {
  db = openDb(':memory:');
  kids = ['A', 'B'].map((nameFr) => createTask(db, { nameFr, icon: '🧸', crew: 'child', frequency: 'daily' }));
  adult = createTask(db, { nameFr: 'C', icon: '🪣' });
});

describe('tour des univers', () => {
  it('passe les quatre univers à tour de rôle, sans compter les sessions parents', () => {
    const seen = Array.from({ length: 8 }, () => {
      startSession(db, 'family', kids, 'fr');
      startSession(db, 'parents', kids);
      return game().universe;
    });
    expect(seen).toEqual([...UNIVERSES, ...UNIVERSES]);
  });
});

describe('partie sans tâche avec un enfant', () => {
  it('n’a ni étape ni dé rigolo, et n’use pas le tour d’un univers', () => {
    startSession(db, 'family', [adult], 'fr');
    expect(game()).toMatchObject({ count: 1, fun: null });
    startSession(db, 'family', kids, 'fr');
    expect(game().universe).toBe('cats');
    startSession(db, 'family', [adult], 'fr');
    finish(adult);
    expect(game().rewarded).toBe(false);
    startSession(db, 'family', kids, 'fr');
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
    updateTask(db, kids[0], { done: false });
    expect(garden().flowers).toBe(1);
    finish(kids[0]);
    expect(garden().flowers).toBe(1);
    finish(kids[1]);
    updateTask(db, kids[1], { done: false });
    finish(kids[1]);
    expect(garden()).toEqual({ flowers: 2, animals: 1 });
    resetTasks(db, 'daily');
    stopGame(db);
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
    const names = getBoard(db).surprises.map((s) => s.nameFr);
    expect(names).toHaveLength(6);
    expect(new Set(Array.from({ length: 6 }, open))).toEqual(new Set(names));
  });

  it('s’ouvre aussi avec une seule surprise ou aucune, et garde celle déjà tirée', () => {
    for (const { id } of getBoard(db).surprises) deleteRow(db, 'surprises', id);
    expect(open()).toBeUndefined();
    expect(game().rewarded).toBe(true);
    const id = createSurprise(db, { nameFr: 'Danser', nameEs: 'Bailar', icon: '💃' });
    expect([open(), open()]).toEqual(['Danser', 'Danser']);
    deleteRow(db, 'surprises', id);
    expect(game().surprise).toEqual({ nameFr: 'Danser', nameEs: 'Bailar', icon: '💃' });
  });
});
