import type { Task } from './types.ts';

/** Une tâche hebdomadaire est à faire à partir de 7 jours après la dernière fois. */
const DUE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');

/** Date du jour sur cet appareil, « AAAA-MM-JJ ». */
export const localDate = (now = new Date()): string =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** « AAAA-MM-JJ » d'un jour qui existe (pas de 30 février). */
export function isDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Jours du calendrier entre deux dates « AAAA-MM-JJ » (0 si `date` est aujourd'hui ou plus tard). */
export const daysBetween = (date: string, today: string): number =>
  Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / -DAY_MS));

/** Jours depuis la dernière fois, ou null si aucune date n'est connue. */
export const daysSince = (task: Task, today: string): number | null =>
  task.lastDone ? daysBetween(task.lastDone, today) : null;

/** Rappel 🔔 : tâche hebdomadaire pas encore finie, faite il y a 7 jours ou plus, ou sans date connue. */
export function isDue(task: Task, today: string): boolean {
  if (task.frequency !== 'weekly' || task.done) return false;
  const days = daysSince(task, today);
  return days === null || days >= DUE_DAYS;
}

/** Les plus anciennes d'abord (sans date en premier) ; à égalité, l'ordre ne change pas. */
export const oldestFirst = (tasks: Task[], today: string): Task[] => {
  const age = (task: Task) => daysSince(task, today) ?? Number.MAX_SAFE_INTEGER;
  return [...tasks].sort((a, b) => age(b) - age(a));
};
