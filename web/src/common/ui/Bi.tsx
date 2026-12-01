import type { Lang } from '../../../../shared/types.ts';
import { ordered, type Bilingual } from '../lib/i18n.ts';

/** Libellé bilingue : `lang` (le français par défaut) en premier, l'autre langue un peu plus petite. */
export function Bi({ text, lang = 'fr' }: { text: Bilingual; lang?: Lang }) {
  const { main, sub } = ordered(text, lang);
  return (
    <span className="bi">
      <span className="bi-fr">{main}</span>
      {sub && <span className="bi-es">{sub}</span>}
    </span>
  );
}
