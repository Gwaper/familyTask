import type { Board, Lang, MemberFields, MemberInput, Mode, TaskFields, TaskInput } from '../../shared/types.ts';

/** Résultat d'un tirage : langue prioritaire (inchangée entre parents), puis [id de tâche, ids des membres tirés]. */
export interface DrawResult {
  lang: Lang;
  assignments: [number, number[]][];
}

export type Table = 'tasks' | 'members';

/** Le serveur demande le code famille (cookie absent ou périmé). */
export class Unauthorized extends Error {}

async function request<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(path, {
    method,
    headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined || isForm ? body : JSON.stringify(body),
  });
  if (res.status === 401) throw new Unauthorized();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  board: () => request<Board>('GET', '/api/board'),
  login: (code: string) => request('POST', '/api/login', { code }),
  createTask: (input: TaskInput) => request('POST', '/api/tasks', input),
  updateTask: (id: number, patch: Partial<TaskFields>) => request('PATCH', `/api/tasks/${id}`, patch),
  setTaskMembers: (id: number, memberIds: number[]) => request('PUT', `/api/tasks/${id}/members`, { memberIds }),
  createMember: (input: MemberInput) => request('POST', '/api/members', input),
  updateMember: (id: number, patch: Partial<MemberFields>) => request('PATCH', `/api/members/${id}`, patch),
  remove: (table: Table, id: number) => request('DELETE', `/api/${table}/${id}`),
  reset: () => request('POST', '/api/reset'),
  draw: (mode: Mode, taskIds: number[]) => request<DrawResult>('POST', '/api/draw', { mode, taskIds }),
  rollChallenge: () => request<{ challenge: number }>('POST', '/api/game/challenge'),
  stopGame: () => request('POST', '/api/game/stop'),
  setMode: (mode: Mode) => request('PUT', '/api/mode', { mode }),
};
