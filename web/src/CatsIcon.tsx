/** Deux chats dessinés (un blanc à taches noires, un marron), en icône ou en marche : aucun emoji ne montre un chat blanc. */

interface Coat {
  fur: string;
  line: string;
  ear: string;
  eye: string;
  /** Couleur des petites taches, s'il en a. */
  spots?: string;
}

const WHITE: Coat = { fur: '#fffdf8', line: '#a89a88', ear: '#f7b9c0', eye: '#3f3a36', spots: '#2f2b2a' };
const BROWN: Coat = { fur: '#a9744a', line: '#6b4327', ear: '#e0a58c', eye: '#2c1c11' };

/** Tête de face, dans un carré de 64 × 60. */
function CatHead({ coat, transform }: { coat: Coat; transform: string }) {
  return (
    <g transform={transform} stroke={coat.line} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path
        fill={coat.fur}
        d="M9 27 8 6c0-3 2.500-4 4.500-2L24 13.500a30 30 0 0 1 16 0L51.500 4c2-2 4.500-1 4.500 2l-1 21c3 4 4 8 4 12 0 12-12 19-27 19S5 51 5 39c0-4 1-8 4-12z"
      />
      <path fill={coat.ear} stroke="none" d="M12.500 20 12 10.500l7.500 6zM51.500 20l.5-9.500-7.500 6z" />
      {coat.spots && (
        <g fill={coat.spots} stroke="none">
          <ellipse cx="16" cy="25" rx="5.500" ry="4" transform="rotate(-25 16 25)" />
          <ellipse cx="40" cy="21" rx="4.500" ry="3" transform="rotate(15 40 21)" />
          <ellipse cx="48" cy="28" rx="2.500" ry="2" />
        </g>
      )}
      <ellipse cx="21" cy="35" rx="3.600" ry="4.600" fill={coat.eye} stroke="none" />
      <ellipse cx="43" cy="35" rx="3.600" ry="4.600" fill={coat.eye} stroke="none" />
      <circle cx="22.300" cy="33.200" r="1.300" fill="#fff" stroke="none" />
      <circle cx="44.300" cy="33.200" r="1.300" fill="#fff" stroke="none" />
      <path fill="#ee8f9b" stroke="none" d="M29 41.500h6c1 0 1.300 1 .7 1.700L33 46c-.6.600-1.400.600-2 0l-2.700-2.800c-.6-.7-.3-1.700.7-1.700z" />
      <path fill="none" d="M32 46.500c0 4-5 5-7 2M32 46.500c0 4 5 5 7 2" />
      <path fill="none" strokeWidth="1.500" d="M14 42 2 40M14 46 3 49M50 42l12-2M50 46l11 3" />
    </g>
  );
}

export function CatsIcon({ size }: { size: number }) {
  return (
    <svg className="picture" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <CatHead coat={WHITE} transform="translate(0 4)" />
      <CatHead coat={BROWN} transform="translate(36 38)" />
    </svg>
  );
}

/** Chat entier qui marche vers la droite, dans un carré de 100 × 88. Les pattes sont animées par le CSS. */
function WalkingCat({ coat, transform }: { coat: Coat; transform: string }) {
  const leg = (x: number, pair: 'a' | 'b') => (
    <rect className={`cat-leg cat-leg-${pair}`} x={x} y="62" width="9" height="22" rx="4.500" fill={coat.fur} />
  );
  return (
    <g transform={transform} stroke={coat.line} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path className="cat-tail" fill="none" strokeWidth="9" d="M14 56C2 50 2 36 8 26" />
      <path className="cat-tail" fill="none" stroke={coat.fur} strokeWidth="5.500" d="M14 56C2 50 2 36 8 26" />
      {leg(18, 'a')}{leg(50, 'b')}
      <ellipse cx="38" cy="58" rx="28" ry="17" fill={coat.fur} />
      {coat.spots && (
        <g fill={coat.spots} stroke="none">
          <ellipse cx="22" cy="53" rx="6" ry="4.500" transform="rotate(-20 22 53)" />
          <ellipse cx="34" cy="62" rx="4.500" ry="3.500" />
          <ellipse cx="36" cy="48" rx="3.500" ry="2.500" />
        </g>
      )}
      {leg(28, 'b')}{leg(40, 'a')}
      <CatHead coat={coat} transform="translate(42 6) scale(0.88)" />
    </g>
  );
}

export function WalkingCats() {
  return (
    <svg className="walking-cats" viewBox="0 0 190 90" aria-hidden="true">
      <WalkingCat coat={WHITE} transform="translate(0 2)" />
      <WalkingCat coat={BROWN} transform="translate(90 2)" />
    </svg>
  );
}
