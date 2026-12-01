import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Imports de chaque fichier source d'un dossier : relatifs résolus depuis la racine (`server/ports/…`), paquets tels quels. */
function importsOf(folder: string): { file: string; target: string }[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name))
    .flatMap((name) => {
      const file = join(folder, name);
      return [...readFileSync(file, 'utf8').matchAll(/(?:from|import)\s+'([^']+)'/g)].map(([, spec]) => ({
        file,
        target: spec.startsWith('.') ? normalize(join(dirname(file), spec)) : spec,
      }));
    });
}

/** Imports de `folder` qui commencent par l'un des préfixes interdits. */
const forbidden = (folder: string, prefixes: string[]) =>
  importsOf(folder)
    .filter(({ target }) => prefixes.some((prefix) => target.startsWith(prefix)))
    .map(({ file, target }) => `${file} → ${target}`);

const TECHNICAL = ['server/adapters/', 'node:sqlite', 'hono', '@hono/'];

describe('frontières de l’architecture', () => {
  it('le cœur du serveur ne dépend ni des adaptateurs, ni de SQLite, ni de Hono', () => {
    for (const folder of ['server/application', 'server/domain', 'server/ports', 'server/content']) {
      expect(forbidden(folder, TECHNICAL)).toEqual([]);
    }
  });

  it('domaine, ports et contenu ne dépendent pas des cas d’usage', () => {
    for (const folder of ['server/domain', 'server/ports', 'server/content']) {
      expect(forbidden(folder, ['server/application/'])).toEqual([]);
    }
  });

  it('shared/ ne dépend ni du serveur ni de l’écran, et l’écran ne dépend pas du serveur', () => {
    expect(forbidden('shared', ['server/', 'web/', ...TECHNICAL])).toEqual([]);
    expect(forbidden('web/src', ['server/', 'node:'])).toEqual([]);
  });

  it('trouve bien les imports (garde-fou du test lui-même)', () => {
    expect(importsOf('server/application').some(({ target }) => target === 'server/ports/BoardStore.ts')).toBe(true);
  });
});
