import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { Hono, type Context } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import { bodyLimit } from 'hono/body-limit';
import { ORDERED_TABLES, type DrawResult } from '../../../shared/types.ts';
import { drawLang } from '../../../shared/draw.ts';
import { localDate } from '../../../shared/due.ts';
import { canFollow } from '../../../shared/links.ts';
import { canStart } from '../../../shared/session.ts';
import { rollChallenge, startSession, stopGame } from '../../application/session.ts';
import { updateTask } from '../../application/tasks.ts';
import type { BoardStore } from '../../ports/BoardStore.ts';
import { requireFamily, sameToken, setFamilyCookie, tokenFor } from './auth.ts';
import {
  readCode, readIds, readMember, readMode, readNewMember, readNewSurprise, readNewTask, readSurprise, readTask,
} from './validate.ts';

export interface AppOptions {
  store: BoardStore;
  photosDir: string;
  /** Dossier du front buildé, relatif au répertoire courant. Absent en dev (Vite sert le front). */
  staticDir?: string;
  /** Date du jour (« AAAA-MM-JJ ») dans le fuseau de la famille, pour noter quand une tâche est finie. */
  today?: () => string;
  /** Code famille exigé pour l'API et les photos. Absent : accès libre (dev, tests). */
  familyCode?: string;
}

const IMAGE_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Nom de fichier sûr et unique : `1732650000000-photo-lea.jpg`. */
export const photoFileName = (original: string, now: number): string =>
  `${now}-${basename(original).toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}`;

const badRequest = (c: Context) => c.json({ error: 'invalid body' }, 400);
const notFound = (c: Context) => c.json({ error: 'not found' }, 404);
const ok = (c: Context) => c.json({ ok: true });
const idParam = (c: Context): number => Number(c.req.param('id'));
const jsonBody = (c: Context): Promise<unknown> => c.req.json().catch(() => null);

export function createApp({ store, photosDir, staticDir, familyCode, today = localDate }: AppOptions): Hono {
  const app = new Hono();

  if (familyCode) {
    app.use(requireFamily(familyCode));
    app.post('/api/login', async (c) => {
      const token = tokenFor(readCode(await jsonBody(c)) ?? '');
      if (!sameToken(token, tokenFor(familyCode))) return c.json({ error: 'unauthorized' }, 401);
      setFamilyCookie(c, token);
      return ok(c);
    });
  }

  app.get('/api/health', ok);
  app.get('/api/board', (c) => c.json(store.getBoard()));

  // Routes communes aux tâches et aux membres : réordonnancement et suppression.
  for (const table of ORDERED_TABLES) {
    app.put(`/api/${table}/order`, async (c) => {
      const ids = readIds(await jsonBody(c), 'ids');
      if (!ids) return badRequest(c);
      store.reorder(table, ids);
      return ok(c);
    });
    app.delete(`/api/${table}/:id`, (c) => (store.deleteRow(table, idParam(c)) ? ok(c) : notFound(c)));
  }

  /** « Même personne que » : absent ou null, ou bien une tâche que celle-ci peut suivre. */
  const validLink = (sameAs: number | null | undefined, id?: number): boolean =>
    sameAs === undefined || sameAs === null || canFollow(store.getBoard().tasks, id, sameAs);

  app.post('/api/tasks', async (c) => {
    const fields = readNewTask(await jsonBody(c));
    if (!fields || !validLink(fields.sameAs)) return badRequest(c);
    return c.json({ id: store.createTask(fields) }, 201);
  });
  app.patch('/api/tasks/:id', async (c) => {
    const fields = readTask(await jsonBody(c), false);
    if (!fields || !validLink(fields.sameAs, idParam(c))) return badRequest(c);
    if (!updateTask(store, idParam(c), fields, today())) return notFound(c);
    return ok(c);
  });
  app.put('/api/tasks/:id/members', async (c) => {
    const ids = readIds(await jsonBody(c), 'memberIds');
    if (!ids) return badRequest(c);
    return store.setTaskMembers(idParam(c), ids) ? ok(c) : notFound(c);
  });

  app.post('/api/members', async (c) => {
    const fields = readNewMember(await jsonBody(c));
    if (!fields) return badRequest(c);
    return c.json({ id: store.createMember(fields) }, 201);
  });
  app.patch('/api/members/:id', async (c) => {
    const fields = readMember(await jsonBody(c), false);
    if (!fields) return badRequest(c);
    return store.updateMember(idParam(c), fields) ? ok(c) : notFound(c);
  });

  app.post('/api/surprises', async (c) => {
    const fields = readNewSurprise(await jsonBody(c));
    if (!fields) return badRequest(c);
    return c.json({ id: store.createSurprise(fields) }, 201);
  });
  app.patch('/api/surprises/:id', async (c) => {
    const fields = readSurprise(await jsonBody(c), false);
    if (!fields) return badRequest(c);
    return store.updateSurprise(idParam(c), fields) ? ok(c) : notFound(c);
  });

  app.post('/api/reset', (c) => {
    store.resetTasks('daily');
    return ok(c);
  });
  /** Démarre une session avec les tâches choisies. En famille, tire d'abord la langue prioritaire. */
  app.post('/api/draw', async (c) => {
    const body = await jsonBody(c);
    const mode = readMode(body);
    const ids = readIds(body, 'taskIds');
    if (!mode || !ids || !canStart(store.getBoard(), mode, ids)) return badRequest(c);
    const assignments = startSession(store, mode, ids, mode === 'family' ? drawLang() : undefined);
    const { lang, game } = store.getBoard();
    return c.json({ lang, universe: game.universe, assignments: [...assignments] } satisfies DrawResult);
  });
  app.post('/api/game/stop', (c) => {
    stopGame(store);
    return ok(c);
  });
  app.post('/api/game/challenge', (c) => {
    const challenge = rollChallenge(store);
    return challenge === null ? notFound(c) : c.json({ challenge });
  });
  app.put('/api/mode', async (c) => {
    const mode = readMode(await jsonBody(c));
    if (!mode) return badRequest(c);
    store.setMeta('mode', mode);
    return ok(c);
  });

  app.get('/api/photos', async (c) => {
    const files = await readdir(photosDir).catch(() => []);
    return c.json(files.filter((f) => extname(f).toLowerCase() in IMAGE_TYPES).sort());
  });
  app.post(
    '/api/photos',
    bodyLimit({ maxSize: MAX_PHOTO_BYTES, onError: (c) => c.json({ error: 'too large' }, 413) }),
    async (c) => {
      const { file } = await c.req.parseBody();
      if (!(file instanceof File) || !(extname(file.name).toLowerCase() in IMAGE_TYPES)) return badRequest(c);
      const name = photoFileName(file.name, Date.now());
      await writeFile(join(photosDir, name), Buffer.from(await file.arrayBuffer()));
      return c.json({ file: name }, 201);
    },
  );
  app.get('/photos/:file', async (c) => {
    const file = basename(c.req.param('file')); // empêche toute sortie du dossier photos
    const type = IMAGE_TYPES[extname(file).toLowerCase()];
    const data = type ? await readFile(join(photosDir, file)).catch(() => null) : null;
    if (!data) return notFound(c);
    return c.body(data, 200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' });
  });

  if (staticDir) {
    // Le navigateur vérifie toujours s'il y a une nouvelle version de la page ; sinon, il peut garder l'ancienne
    // après une mise en ligne. Les fichiers de /assets changent de nom à chaque version : ils se gardent sans risque
    // (sauf la page renvoyée à la place d'un ancien fichier disparu).
    app.use('/*', async (c, next) => {
      await next();
      const isPage = c.res.headers.get('Content-Type')?.startsWith('text/html') ?? false;
      const keep = c.req.path.startsWith('/assets/') && !isPage;
      c.header('Cache-Control', keep ? 'public, max-age=31536000, immutable' : 'no-cache');
    });
    app.use('/*', serveStatic({ root: staticDir }));
    app.get('*', serveStatic({ path: join(staticDir, 'index.html') }));
  }

  return app;
}
