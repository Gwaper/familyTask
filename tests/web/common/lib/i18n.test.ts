import { describe, expect, it } from 'vitest';
import { ordered } from '../../../../web/src/common/lib/i18n.ts';

describe('ordered', () => {
  const todo = { fr: 'À faire', es: 'Por hacer' };

  it('met la langue tirée en titre principal', () => {
    expect(ordered(todo, 'fr')).toEqual({ main: 'À faire', sub: 'Por hacer' });
    expect(ordered(todo, 'es')).toEqual({ main: 'Por hacer', sub: 'À faire' });
  });

  it('garde le français en principal quand il manque l’espagnol', () => {
    expect(ordered({ fr: 'Ranger', es: '' }, 'es')).toEqual({ main: 'Ranger', sub: '' });
  });

  it('n’affiche pas deux fois un texte identique', () => {
    expect(ordered({ fr: 'OK', es: 'OK' }, 'es')).toEqual({ main: 'OK', sub: '' });
  });
});
