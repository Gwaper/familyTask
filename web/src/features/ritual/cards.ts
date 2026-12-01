/** Largeur d'un post-it : on agrandit jusqu'à MAX, on ne descend pas sous MIN (le tableau défile alors). */
export const MIN_CARD = 115;
export const MAX_CARD = 264;
/** Largeur pour laquelle les tailles du CSS sont écrites (échelle `--k` = 1). */
const BASE_CARD = 240;
/** Hauteur du contenu d'un post-it (noms sur 2 lignes), d'après le CSS : fixe + part proportionnelle à la largeur. */
const FIXED_HEIGHT = 96;
const HEIGHT_RATIO = 0.61;

/** Un post-it est carré, ou un peu plus haut que large si son contenu l'exige. */
export const cardHeight = (card: number): number => Math.max(card, FIXED_HEIGHT + HEIGHT_RATIO * card);
/** Plus grande largeur dont la hauteur tient dans une ligne (inverse de `cardHeight`). */
const widthForHeight = (height: number): number => Math.min(height, (height - FIXED_HEIGHT) / HEIGHT_RATIO);

export interface Space {
  width: number;
  /** 0 si la hauteur n'est pas limitée (colonnes empilées sur téléphone) : les post-it sont alors petits. */
  height: number;
  columnGap: number;
  rowGap: number;
}

/** Nombre de colonnes et largeur des post-it les plus grands qui tiennent tous sans défiler. */
export function cardLayout(count: number, { width, height, columnGap, rowGap }: Space) {
  const widthFor = (columns: number) => (width - columnGap * (columns - 1)) / columns;
  let best = { columns: 1, card: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const rowHeight = (height - rowGap * (rows - 1)) / rows;
    const card = Math.min(widthFor(columns), widthForHeight(rowHeight), MAX_CARD);
    if (card > best.card) best = { columns, card };
  }
  if (best.card < MIN_CARD) {
    const columns = Math.max(1, Math.floor((width + columnGap) / (MIN_CARD + columnGap)));
    best = { columns, card: Math.min(widthFor(columns), MAX_CARD) };
  }
  const card = Math.floor(best.card);
  return { columns: best.columns, card, scale: card / BASE_CARD };
}
