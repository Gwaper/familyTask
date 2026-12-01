import { describe, expect, it } from 'vitest';
import { flowerAt, gardenView, latest } from '../../../../web/src/features/ritual/garden.ts';

describe('jardin', () => {
  it('sépare les anciennes fleurs, celles de la partie et les pousses', () => {
    expect(gardenView({ flowers: 5, animals: 0 }, 2, 3)).toEqual({ old: [0, 1, 2], fresh: [3, 4], sprouts: 1 });
    expect(gardenView({ flowers: 0, animals: 0 }, 0, 2)).toEqual({ old: [], fresh: [], sprouts: 2 });
  });

  it('montre les plus récentes quand le jardin est grand, toujours avec la même fleur', () => {
    expect(latest(30, 3)).toEqual([27, 28, 29]);
    expect(latest(0, 3)).toEqual([]);
    expect(flowerAt(27)).toBe(flowerAt(27));
  });
});
