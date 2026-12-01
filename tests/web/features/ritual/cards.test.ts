import { describe, expect, it } from 'vitest';
import { cardLayout, MAX_CARD, MIN_CARD } from '../../../../web/src/features/ritual/cards.ts';

const space = (width: number, height: number) => ({ width, height, columnGap: 16, rowGap: 22 });

describe('cardLayout', () => {
  it('garde de grands post-it quand il y a peu de tâches', () => {
    expect(cardLayout(2, space(700, 500)).card).toBe(MAX_CARD);
  });

  it('réduit les post-it pour que 7 tâches tiennent sans défiler', () => {
    const { columns, card } = cardLayout(7, space(660, 500));
    const rows = Math.ceil(7 / columns);
    expect(card).toBeGreaterThanOrEqual(MIN_CARD);
    expect(columns * card + (columns - 1) * 16).toBeLessThanOrEqual(660);
    expect(rows * (125 + 0.675 * card) + (rows - 1) * 22).toBeLessThanOrEqual(500);
  });

  it('met plusieurs post-it par ligne sur téléphone, et ne dépasse jamais la largeur', () => {
    const { columns, card } = cardLayout(7, space(307, 0));
    expect(columns).toBe(2);
    expect(columns * card + 16).toBeLessThanOrEqual(307);
    expect(cardLayout(7, space(252, 300)).columns).toBe(2);
    expect(cardLayout(3, space(100, 0))).toMatchObject({ columns: 1, card: 100 });
  });
});
