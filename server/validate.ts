import { isDate } from '../shared/due.ts';
import { FREQUENCIES, MEMBER_ROLES, MODES, TASK_CREWS, type Mode, type MemberFields, type SurpriseFields, type TaskFields } from '../shared/types.ts';

type FieldKind = 'string' | 'boolean' | 'id' | 'date';
type Spec<T> = { [K in keyof T]: FieldKind };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `id` : un id entier, ou null (aucun). `date` : « AAAA-MM-JJ », ou null (inconnue). */
function hasKind(value: unknown, kind: FieldKind): boolean {
  if (kind === 'id') return value === null || Number.isInteger(value);
  if (kind === 'date') return value === null || (typeof value === 'string' && isDate(value));
  return typeof value === kind;
}

/**
 * Lit les champs connus d'un corps JSON. Les champs absents sont ignorés,
 * un champ du mauvais type rend le corps invalide (null). Les textes sont nettoyés (trim).
 */
function readFields<T>(body: unknown, spec: Spec<T>): Partial<T> | null {
  if (!isObject(body)) return null;
  const entries: [string, unknown][] = [];
  for (const [key, kind] of Object.entries(spec) as [string, FieldKind][]) {
    const value = body[key];
    if (value === undefined) continue;
    if (!hasKind(value, kind)) return null;
    entries.push([key, typeof value === 'string' ? value.trim() : value]);
  }
  return Object.fromEntries(entries) as Partial<T>;
}

const TASK_SPEC: Spec<TaskFields> = {
  nameFr: 'string', nameEs: 'string', icon: 'string', frequency: 'string', done: 'boolean', crew: 'string',
  sameAs: 'id', picked: 'boolean', lastDone: 'date',
};
const MEMBER_SPEC: Spec<MemberFields> = { name: 'string', color: 'string', avatar: 'string', role: 'string' };

const SURPRISE_SPEC: Spec<SurpriseFields> = { nameFr: 'string', nameEs: 'string', icon: 'string' };

/** Un champ obligatoire fourni doit être non vide (ex. on ne peut pas vider le nom français). */
const requiredNotEmpty = <T>(fields: Partial<T> | null, keys: (keyof T)[], creating: boolean): Partial<T> | null =>
  fields && keys.every((k) => (fields[k] === undefined ? !creating : fields[k] !== '')) ? fields : null;

/** Un champ à valeurs fixes fourni doit faire partie des valeurs autorisées. */
const oneOf = <T>(fields: Partial<T> | null, key: keyof T, allowed: readonly unknown[]): Partial<T> | null =>
  fields && (fields[key] === undefined || allowed.includes(fields[key])) ? fields : null;

export const readTask = (body: unknown, creating: boolean) =>
  oneOf(
    oneOf(requiredNotEmpty(readFields(body, TASK_SPEC), ['nameFr', 'icon'], creating), 'crew', TASK_CREWS),
    'frequency', FREQUENCIES,
  );

export const readMember = (body: unknown, creating: boolean) =>
  oneOf(requiredNotEmpty(readFields(body, MEMBER_SPEC), ['name', 'color', 'avatar'], creating), 'role', MEMBER_ROLES);

export const readSurprise = (body: unknown, creating: boolean) =>
  requiredNotEmpty(readFields(body, SURPRISE_SPEC), ['nameFr', 'icon'], creating);

/** Lit une liste d'ids entiers sous la clé donnée, ou null. */
export function readIds(body: unknown, key: string): number[] | null {
  if (!isObject(body)) return null;
  const ids = body[key];
  return Array.isArray(ids) && ids.every(Number.isInteger) ? (ids as number[]) : null;
}

/** Lit `{ mode }`, ou null. */
export const readMode = (body: unknown): Mode | null =>
  oneOf(readFields<{ mode: Mode }>(body, { mode: 'string' }), 'mode', MODES)?.mode ?? null;

/** Lit `{ code }` (connexion par code famille), ou null. */
export const readCode = (body: unknown): string | null => readFields<{ code: string }>(body, { code: 'string' })?.code ?? null;
