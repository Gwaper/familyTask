import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Board } from '../../../../shared/types.ts';
import { createApp, photoFileName } from '../../../../server/adapters/http/app.ts';
import { memoryStore } from '../../../helpers.ts';

let app: ReturnType<typeof createApp>;
const send = (method: string, path: string, body?: unknown) =>
  app.request(path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
const board = async (): Promise<Board> => (await send('GET', '/api/board')).json();

beforeEach(() => {
  app = createApp({ store: memoryStore(), photosDir: '/nonexistent' });
});

describe('API', () => {
  it('crée une tâche sans nom espagnol, la finit puis la supprime', async () => {
    const res = await send('POST', '/api/tasks', { nameFr: '  Se brosser les dents ', icon: '🪥' });
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect((await board()).tasks.find((t) => t.id === id)).toMatchObject({ nameFr: 'Se brosser les dents', nameEs: '' });
    expect((await send('PATCH', `/api/tasks/${id}`, { done: true })).status).toBe(200);
    expect((await board()).tasks.find((t) => t.id === id)?.done).toBe(true);
    expect((await send('DELETE', `/api/tasks/${id}`)).status).toBe(200);
    expect((await send('DELETE', `/api/tasks/${id}`)).status).toBe(404);
  });

  it('refuse les corps invalides', async () => {
    expect((await send('POST', '/api/tasks', { nameFr: '', icon: '🧸' })).status).toBe(400);
    expect((await send('POST', '/api/tasks', { nameFr: 'X' })).status).toBe(400);
    expect((await send('PATCH', '/api/tasks/1', { done: 'oui' })).status).toBe(400);
    expect((await send('POST', '/api/members', { name: 'Léa' })).status).toBe(400);
    expect((await send('PUT', '/api/tasks/1/members', { memberIds: ['a'] })).status).toBe(400);
  });

  it('attribue plusieurs membres et remet à zéro manuellement', async () => {
    const { members, tasks } = await board();
    const ids = members.map((m) => m.id);
    await send('PUT', `/api/tasks/${tasks[0].id}/members`, { memberIds: ids });
    await send('PATCH', `/api/tasks/${tasks[0].id}`, { done: true });
    await send('POST', '/api/reset');
    expect((await board()).tasks[0]).toMatchObject({ done: false, memberIds: ids });
  });

  it('tire au sort les tâches choisies selon adulte / enfant', async () => {
    const res = await send('POST', '/api/members', { name: 'Léa', color: '#22c55e', avatar: '👧', role: 'child' });
    const { id: lea } = await res.json();
    const { tasks } = await board();
    await send('PATCH', `/api/tasks/${tasks[0].id}`, { crew: 'child' });
    await send('PATCH', `/api/tasks/${tasks[1].id}`, { done: true });
    const drawn = await send('POST', '/api/draw', { mode: 'family', taskIds: [tasks[0].id] });
    expect(drawn.status).toBe(200);
    const { lang } = await drawn.json();
    expect(['fr', 'es']).toContain(lang);
    expect((await board()).lang).toBe(lang);
    const after = (await board()).tasks;
    expect(after[0].memberIds).toEqual([lea]);
    expect(after[1].memberIds).toEqual([]);
    expect(after.map((t) => t.picked)).toEqual([true, false]);
  });

  it('session parents : un adulte par tâche, langue inchangée, puis retour au mode famille', async () => {
    const { tasks } = await board();
    const ids = tasks.map((t) => t.id);
    await send('PATCH', `/api/tasks/${ids[0]}`, { crew: 'child' });
    for (let i = 0; i < 10; i++) {
      expect((await send('POST', '/api/draw', { mode: 'parents', taskIds: ids })).status).toBe(200);
      const after = await board();
      expect([after.mode, after.lang]).toEqual(['parents', 'fr']);
      expect(after.tasks.map((t) => t.memberIds.length)).toEqual([1, 1]);
      expect(after.tasks[0].crew).toBe('child');
    }
    expect((await send('PUT', '/api/mode', { mode: 'family' })).status).toBe(200);
    expect((await board()).mode).toBe('family');
    expect((await send('PUT', '/api/mode', { mode: 'enfants' })).status).toBe(400);
  });

  it('retient la partie en cours, son arrêt, et ne compte pas les sessions parents', async () => {
    const [a, b] = (await board()).tasks.map((t) => t.id);
    expect((await board()).game).toMatchObject({ count: 0, taskIds: [], stopped: false, fun: null });
    await send('PATCH', `/api/tasks/${a}`, { crew: 'child' });
    await send('POST', '/api/draw', { mode: 'family', taskIds: [a] });
    expect((await board()).game).toMatchObject({ count: 1, taskIds: [a], stopped: false, fun: { taskId: a, challenge: null } });
    expect((await send('POST', '/api/game/stop')).status).toBe(200);
    expect((await board()).game).toMatchObject({ count: 1, taskIds: [a], stopped: true });
    expect((await board()).tasks[0]).toMatchObject({ picked: true, done: false });
    await send('POST', '/api/draw', { mode: 'family', taskIds: [a, b] });
    expect((await board()).game).toMatchObject({ count: 2, taskIds: [a, b], stopped: false });
    await send('POST', '/api/draw', { mode: 'parents', taskIds: [b] });
    expect((await board()).game).toMatchObject({ count: 2, taskIds: [a, b], stopped: true });
  });

  it('lance le dé rigolo une fois par partie, et fait passer les 4 défis avant d’en revoir un', async () => {
    const [a] = (await board()).tasks.map((t) => t.id);
    const roll = () => send('POST', '/api/game/challenge');
    expect((await roll()).status).toBe(404); // aucune partie
    await send('PATCH', `/api/tasks/${a}`, { crew: 'child' });
    const drawn: number[] = [];
    for (let i = 0; i < 4; i++) {
      await send('POST', '/api/draw', { mode: 'family', taskIds: [a] });
      const { challenge } = await (await roll()).json();
      expect(await (await roll()).json()).toEqual({ challenge }); // déjà lancé : même défi
      expect((await board()).game.fun).toEqual({ taskId: a, challenge });
      drawn.push(challenge);
    }
    expect(drawn.sort()).toEqual([0, 1, 2, 3]);

    await send('POST', '/api/draw', { mode: 'family', taskIds: [a] });
    await send('PATCH', `/api/tasks/${a}`, { done: true });
    expect((await roll()).status).toBe(404); // tâche déjà finie
    await send('PATCH', `/api/tasks/${a}`, { done: false });
    await send('POST', '/api/game/stop');
    expect((await roll()).status).toBe(404); // partie arrêtée
  });

  it('gère les surprises, et fait avancer l’univers quand une tâche est finie', async () => {
    const res = await send('POST', '/api/surprises', { nameFr: ' Chanter ', icon: '🎤' });
    expect(res.status).toBe(201);
    const { id } = await res.json();
    const find = async () => (await board()).surprises.find((s) => s.id === id);
    expect(await find()).toMatchObject({ nameFr: 'Chanter', nameEs: '' });
    expect((await send('PATCH', `/api/surprises/${id}`, { nameEs: 'Cantar' })).status).toBe(200);
    expect((await find())?.nameEs).toBe('Cantar');
    expect((await send('POST', '/api/surprises', { nameFr: '', icon: '🎤' })).status).toBe(400);
    expect((await send('PATCH', '/api/surprises/999', { nameFr: 'X' })).status).toBe(404);
    expect((await send('DELETE', `/api/surprises/${id}`)).status).toBe(200);
    expect(await find()).toBeUndefined();

    const [a] = (await board()).tasks.map((t) => t.id);
    await send('PATCH', `/api/tasks/${a}`, { crew: 'child' });
    await send('POST', '/api/draw', { mode: 'family', taskIds: [a] });
    const second = await (await send('POST', '/api/draw', { mode: 'family', taskIds: [a] })).json();
    expect(second.universe).toBe('garden');
    await send('PATCH', `/api/tasks/${a}`, { done: true });
    expect((await board()).garden).toEqual({ flowers: 1, animals: 1 });
  });

  it('refuse une session sans tâche valide, accepte une partie sans tâche avec un enfant', async () => {
    const [a] = (await board()).tasks.map((t) => t.id);
    const draw = async (body?: unknown) => (await send('POST', '/api/draw', body)).status;
    expect(await draw()).toBe(400);
    expect(await draw({ mode: 'parents', taskIds: [] })).toBe(400);
    expect(await draw({ mode: 'parents', taskIds: [a, 999] })).toBe(400);
    expect((await board()).tasks.some((t) => t.picked)).toBe(false);
    expect(await draw({ mode: 'family', taskIds: [a] })).toBe(200); // tâche d'adulte seul
  });

  it('enregistre la fréquence et le lien entre deux tâches, et refuse les valeurs invalides', async () => {
    const [a, b] = (await board()).tasks.map((t) => t.id);
    expect((await send('PATCH', `/api/tasks/${a}`, { frequency: 'weekly', sameAs: b })).status).toBe(200);
    expect((await board()).tasks[0]).toMatchObject({ frequency: 'weekly', sameAs: b });
    expect((await send('PATCH', `/api/tasks/${b}`, { sameAs: a })).status).toBe(400);
    expect((await send('PATCH', `/api/tasks/${b}`, { sameAs: 'x' })).status).toBe(400);
    expect((await send('PATCH', `/api/tasks/${b}`, { frequency: 'monthly' })).status).toBe(400);
    expect((await send('POST', '/api/tasks', { nameFr: 'X', icon: '🧸', sameAs: 999 })).status).toBe(400);
    expect((await send('PATCH', `/api/tasks/${a}`, { sameAs: null })).status).toBe(200);
    expect((await board()).tasks[0].sameAs).toBeNull();
  });

  it('refuse un rôle ou un type de tâche inconnu', async () => {
    expect((await send('POST', '/api/members', { name: 'Léa', color: '#000', avatar: '👧', role: 'bebe' })).status).toBe(400);
    expect((await send('PATCH', '/api/tasks/1', { crew: 'tous' })).status).toBe(400);
  });

  it('liste zéro photo si le dossier est absent et refuse les chemins hors du dossier', async () => {
    expect(await (await send('GET', '/api/photos')).json()).toEqual([]);
    expect((await send('GET', '/photos/..%2F..%2Fetc%2Fpasswd')).status).toBe(404);
  });
});

describe('caractérisation : membres, ordre, messages d’erreur', () => {
  it('modifie puis supprime un membre, et renvoie 404 ensuite', async () => {
    const { id } = await (await send('POST', '/api/members', { name: 'Léa', color: '#22c55e', avatar: '👧' })).json();
    const patched = await send('PATCH', `/api/members/${id}`, { name: ' Lou ', role: 'child' });
    expect([patched.status, await patched.json()]).toEqual([200, { ok: true }]);
    expect((await board()).members.find((m) => m.id === id)).toMatchObject({ name: 'Lou', role: 'child', avatar: '👧' });
    expect((await send('PATCH', `/api/members/${id}`, { name: '' })).status).toBe(400);
    expect((await send('DELETE', `/api/members/${id}`)).status).toBe(200);
    const missing = await send('PATCH', `/api/members/${id}`, { name: 'Lou' });
    expect([missing.status, await missing.json()]).toEqual([404, { error: 'not found' }]);
    expect((await send('DELETE', `/api/members/${id}`)).status).toBe(404);
  });

  it('réordonne les tâches, les membres et les surprises', async () => {
    const before = await board();
    const reversed = {
      tasks: before.tasks.map((t) => t.id).reverse(),
      members: before.members.map((m) => m.id).reverse(),
      surprises: before.surprises.map((s) => s.id).reverse(),
    };
    for (const [table, ids] of Object.entries(reversed)) {
      const res = await send('PUT', `/api/${table}/order`, { ids });
      expect([res.status, await res.json()]).toEqual([200, { ok: true }]);
    }
    const after = await board();
    expect(after.tasks.map((t) => t.id)).toEqual(reversed.tasks);
    expect(after.members.map((m) => m.id)).toEqual(reversed.members);
    expect(after.surprises.map((s) => s.id)).toEqual(reversed.surprises);
    const invalid = await send('PUT', '/api/tasks/order', { ids: ['a'] });
    expect([invalid.status, await invalid.json()]).toEqual([400, { error: 'invalid body' }]);
  });
});

describe('caractérisation : front buildé', () => {
  beforeEach(() => {
    const dir = mkdtempSync(join(tmpdir(), 'kanban-web-'));
    writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Kanban</title>');
    writeFileSync(join(dir, 'app.js'), 'console.log(1);');
    // serveStatic attend un dossier relatif au répertoire courant.
    app = createApp({ store: memoryStore(), photosDir: '/nonexistent', staticDir: relative(process.cwd(), dir) });
  });

  it('sert les fichiers, renvoie index.html pour les adresses du front, et garde l’API', async () => {
    const script = await send('GET', '/app.js');
    expect([script.status, await script.text()]).toEqual([200, 'console.log(1);']);
    for (const path of ['/', '/gestion', '/manage']) {
      const page = await send('GET', path);
      expect([page.status, await page.text()]).toEqual([200, '<!doctype html><title>Kanban</title>']);
    }
    expect((await send('GET', '/api/health')).status).toBe(200);
  });
});

describe('code famille', () => {
  beforeEach(() => {
    app = createApp({ store: memoryStore(), photosDir: '/nonexistent', familyCode: 'soleil' });
  });

  it("refuse l'API et les photos sans cookie, laisse passer health", async () => {
    expect((await send('GET', '/api/board')).status).toBe(401);
    expect((await send('GET', '/photos/a.jpg')).status).toBe(401);
    expect((await send('GET', '/api/health')).status).toBe(200);
  });

  it('refuse un mauvais code, accepte le bon et pose un cookie valable', async () => {
    expect((await send('POST', '/api/login', { code: 'lune' })).status).toBe(401);
    expect((await send('POST', '/api/login', {})).status).toBe(401);
    const res = await send('POST', '/api/login', { code: ' soleil ' });
    expect(res.status).toBe(200);
    const cookie = res.headers.get('Set-Cookie') ?? '';
    expect(cookie).toMatch(/HttpOnly/);
    const authed = await app.request('/api/board', { headers: { Cookie: cookie.split(';')[0] } });
    expect(authed.status).toBe(200);
  });
});

describe('upload de photos', () => {
  let photosDir: string;
  const upload = (name: string, size = 10) => {
    const form = new FormData();
    form.append('file', new File([new Uint8Array(size)], name));
    return app.request('/api/photos', { method: 'POST', body: form });
  };

  beforeEach(() => {
    photosDir = mkdtempSync(join(tmpdir(), 'kanban-photos-'));
    app = createApp({ store: memoryStore(), photosDir });
  });

  it("enregistre l'image sous un nom sûr et la liste", async () => {
    const res = await upload('Photo Léa.JPG');
    expect(res.status).toBe(201);
    const { file } = await res.json();
    expect(file).toMatch(/^\d+-photo-l-a\.jpg$/);
    expect(readdirSync(photosDir)).toEqual([file]);
    expect(await (await send('GET', '/api/photos')).json()).toEqual([file]);
  });

  it('refuse un fichier non image ou trop gros', async () => {
    expect((await upload('script.sh')).status).toBe(400);
    expect((await upload('grosse.jpg', 6 * 1024 * 1024)).status).toBe(413);
    expect(readdirSync(photosDir)).toEqual([]);
  });

  it('nettoie le nom de fichier', () => {
    expect(photoFileName('../../etc/Mon Doudou!.png', 1)).toBe('1-mon-doudou-.png');
  });
});

describe('dernière fois', () => {
  let day = '2026-12-01';
  let id = 0;
  const patch = async (body: unknown) => (await send('PATCH', `/api/tasks/${id}`, body)).status;
  const lastDone = async () => (await board()).tasks.find((t) => t.id === id)?.lastDone;

  beforeEach(async () => {
    day = '2026-12-01';
    app = createApp({ store: memoryStore(), photosDir: '/nonexistent', today: () => day });
    id = (await (await send('POST', '/api/tasks', { nameFr: 'Arroser', icon: '🌱', frequency: 'weekly' })).json()).id;
  });

  it('note le jour où la tâche est finie, et reprend la date d’avant si on annule le jour même', async () => {
    expect(await lastDone()).toBeNull();
    await patch({ done: true });
    expect(await lastDone()).toBe('2026-12-01');
    await patch({ done: false });
    expect(await lastDone()).toBeNull();

    await patch({ done: true });
    day = '2026-12-08';
    await patch({ done: false }); // pour la refaire : ce n'est pas une annulation
    expect(await lastDone()).toBe('2026-12-01');
    await patch({ done: true });
    await patch({ done: true }); // deux écrans envoient la même chose
    expect(await lastDone()).toBe('2026-12-08');
    await patch({ done: false });
    expect(await lastDone()).toBe('2026-12-01');
  });

  it('garde la date avec une nouvelle session, la remise à zéro ou une autre modification', async () => {
    await patch({ done: true });
    await send('POST', '/api/draw', { mode: 'parents', taskIds: [id] });
    expect(await lastDone()).toBe('2026-12-01');
    await patch({ frequency: 'daily', done: true });
    await send('POST', '/api/reset');
    await patch({ nameFr: 'Arroser les plantes' });
    expect(await lastDone()).toBe('2026-12-01');
  });

  it('accepte une date saisie à la main, ou aucune, et refuse une date impossible', async () => {
    expect(await patch({ lastDone: '2026-11-20' })).toBe(200);
    expect(await lastDone()).toBe('2026-11-20');
    expect(await patch({ lastDone: '2026-02-30' })).toBe(400);
    expect(await patch({ lastDone: 'hier' })).toBe(400);
    expect(await patch({ lastDone: null })).toBe(200);
    expect(await lastDone()).toBeNull();
  });
});

describe('fichiers statiques', () => {
  it('fait vérifier la page à chaque visite, et garde les fichiers versionnés', async () => {
    const staticDir = mkdtempSync(join(tmpdir(), 'web-'));
    mkdirSync(join(staticDir, 'assets'));
    writeFileSync(join(staticDir, 'index.html'), '<!doctype html><title>Tâches</title>');
    writeFileSync(join(staticDir, 'sw.js'), '// sw');
    writeFileSync(join(staticDir, 'assets', 'index-abc.js'), '// app');
    const web = createApp({ store: memoryStore(), photosDir: '/nonexistent', staticDir });
    const cache = async (path: string) => {
      const res = await web.request(path);
      expect(res.status).toBe(200);
      return res.headers.get('Cache-Control');
    };
    expect(await cache('/')).toBe('no-cache');
    expect(await cache('/gestion')).toBe('no-cache');
    expect(await cache('/sw.js')).toBe('no-cache');
    expect(await cache('/assets/index-abc.js')).toContain('immutable');
    expect(await cache('/assets/ancien.js')).toBe('no-cache'); // disparu : c'est la page qui est renvoyée
  });
});
