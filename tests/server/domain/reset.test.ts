import { describe, expect, it } from 'vitest';
import { dueResetDate, isValidTime, lastSunday } from '../../../server/domain/reset.ts';

const config = { time: '03:00', timeZone: 'Europe/Paris' };
// En novembre, Paris = UTC+1 : 02:00Z = 03:00 à Paris.
const at = (iso: string) => new Date(iso);

describe('dueResetDate', () => {
  it('renvoie la veille avant l’heure de remise à zéro, le jour même après', () => {
    expect(dueResetDate(at('2026-11-23T01:59:00Z'), config)).toBe('2026-11-22');
    expect(dueResetDate(at('2026-11-23T02:00:00Z'), config)).toBe('2026-11-23');
    expect(dueResetDate(at('2026-11-23T22:30:00Z'), config)).toBe('2026-11-23');
  });

  it('gère le changement de mois et d’année', () => {
    expect(dueResetDate(at('2027-01-01T00:30:00Z'), config)).toBe('2026-12-31');
  });

  it('gère le passage à l’heure d’été', () => {
    // 29 mars 2026 : 02:00 → 03:00 à Paris (01:00Z).
    expect(dueResetDate(at('2026-03-29T00:59:00Z'), config)).toBe('2026-03-28');
    expect(dueResetDate(at('2026-03-29T01:00:00Z'), config)).toBe('2026-03-29');
  });
});

describe('lastSunday', () => {
  // Le 22 et le 29 novembre 2026 sont des dimanches.
  it('trouve le dernier dimanche, jour même compris', () => {
    expect(['2026-11-28', '2026-11-29', '2026-11-30'].map(lastSunday)).toEqual(['2026-11-22', '2026-11-29', '2026-11-29']);
  });
});

describe('isValidTime', () => {
  it('valide le format HH:MM', () => {
    expect(['03:00', '00:00', '23:59'].every(isValidTime)).toBe(true);
    expect(['3:00', '24:00', '03:60', 'abc'].some(isValidTime)).toBe(false);
  });
});
