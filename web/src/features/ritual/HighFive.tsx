import { useEffect, useState } from 'react';
import type { Lang } from '../../../../shared/types.ts';
import { burstConfetti, playClapSound } from '../../common/lib/celebrate.ts';
import { ordered, t } from '../../common/lib/i18n.ts';

const CLAPPED_MS = 900;
/** Sans tape, la main se ferme toute seule : elle ne bloque jamais la partie. */
const WAIT_MS = 10000;

/** Grande main à taper après une étape : elle s'illumine, claque, puis se ferme. */
export function HighFive({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const [clapped, setClapped] = useState(false);

  useEffect(() => {
    const timer = setTimeout(onClose, clapped ? CLAPPED_MS : WAIT_MS);
    return () => clearTimeout(timer);
  }, [clapped]); // pas `onClose`, recréé à chaque rendu : il relancerait le délai

  const clap = () => {
    if (clapped) return;
    setClapped(true);
    playClapSound();
    burstConfetti(window.innerWidth / 2, window.innerHeight / 2);
  };

  return (
    <div className="dice-stage fun-stage">
      <button className={clapped ? 'big-hand clapped' : 'big-hand'} onClick={clap} aria-label={ordered(t.highFive, lang).main}>
        ✋
      </button>
      <p className="fun-text">
        {ordered(t.highFive, lang).main}
        <small>{ordered(t.highFive, lang).sub}</small>
      </p>
    </div>
  );
}
