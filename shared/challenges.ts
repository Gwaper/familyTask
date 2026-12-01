import { DEFAULT_CHALLENGES, TASK_CHALLENGES } from './content/challenges.ts';
import { withChild } from './session.ts';
import type { Challenge, Task } from './types.ts';

/** Comparaison des noms de tâches, sans tenir compte de la casse ni des espaces autour. */
export const normalizeName = (name: string): string => name.trim().normalize('NFC').toLocaleLowerCase('fr');

const byName = new Map(Object.entries(TASK_CHALLENGES).map(([name, list]) => [normalizeName(name), list]));

export const challengesFor = (task: Pick<Task, 'nameFr'>): Challenge[] =>
  byName.get(normalizeName(task.nameFr)) ?? DEFAULT_CHALLENGES;

/** Tâche de la partie qui reçoit le dé rigolo : une seule, au hasard parmi celles avec un enfant. */
export function pickFunTask(tasks: Task[], ids: number[], random: () => number = Math.random): number | null {
  const eligible = tasks.filter((task) => ids.includes(task.id) && withChild(task));
  return eligible[Math.floor(random() * eligible.length)]?.id ?? null;
}

/**
 * Tire un élément de `all` (non vide) parmi ceux qui ne sont pas encore sortis. Quand tous sont sortis, on
 * recommence, sans redonner tout de suite le dernier (sauf s'il est seul). `used` : éléments sortis, dans l'ordre.
 */
export function nextItem(all: number[], used: number[], random: () => number = Math.random) {
  const pick = (list: number[]) => list[Math.floor(random() * list.length)];
  const fresh = all.filter((i) => !used.includes(i));
  if (fresh.length > 0) {
    const item = pick(fresh);
    return { item, used: [...used, item] };
  }
  const others = all.filter((i) => i !== used[used.length - 1]);
  const item = pick(others.length > 0 ? others : all);
  return { item, used: [item] };
}

/** Tire le rang d'un défi parmi `count` (voir `nextItem`). */
export function nextChallenge(used: number[], count: number, random: () => number = Math.random) {
  const next = nextItem(Array.from({ length: count }, (_, i) => i), used, random);
  return { challenge: next.item, used: next.used };
}
