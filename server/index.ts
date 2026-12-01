import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './adapters/http/app.ts';
import { createSqliteStore } from './adapters/sqlite/sqliteStore.ts';
import { applyFamilyCrews, importFamilyTasks } from './application/familyTasks.ts';
import { applyDueReset } from './application/reset.ts';
import { seed } from './application/seed.ts';
import { isValidTime, localParts, type ResetConfig } from './domain/reset.ts';

const port = Number(process.env.PORT ?? 8090);
const dataDir = process.env.DATA_DIR ?? './data/kanban';
const staticDir = process.env.STATIC_DIR ?? 'dist/web';
const reset: ResetConfig = {
  time: process.env.RESET_TIME ?? '03:00',
  timeZone: process.env.TZ ?? 'Europe/Paris',
};
if (!isValidTime(reset.time)) throw new Error(`RESET_TIME invalide : "${reset.time}" (attendu HH:MM)`);

const photosDir = join(dataDir, 'photos');
mkdirSync(photosDir, { recursive: true });
const store = createSqliteStore(join(dataDir, 'kanban.db'));
seed(store);
const imported = importFamilyTasks(store);
if (imported > 0) console.log(`Tâches de la famille ajoutées : ${imported}`);
const adjusted = applyFamilyCrews(store);
if (adjusted > 0) console.log(`Réglages de la famille appliqués : ${adjusted}`);

const checkReset = () => {
  if (applyDueReset(store, new Date(), reset)) console.log(`Remise à zéro des tâches récurrentes (${new Date().toISOString()})`);
};
checkReset(); // rattrapage si le serveur était éteint à l'heure prévue
const timer = setInterval(checkReset, 60_000);

const familyCode = process.env.FAMILY_CODE?.trim() || undefined;
const today = () => localParts(new Date(), reset.timeZone).date;
const app = createApp({ store, photosDir, familyCode, today, staticDir: existsSync(staticDir) ? staticDir : undefined });
const server = serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, () =>
  console.log(`Kanban familial sur http://0.0.0.0:${port} (données : ${dataDir}, remise à zéro : ${reset.time} ${reset.timeZone})`),
);

const shutdown = () => {
  clearInterval(timer);
  server.close();
  store.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
