import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LANGS, type Lang, type Member } from '../../../shared/types.ts';
import { burstConfetti, playLandSound, playTickSound } from '../celebrate.ts';
import { LANG_NAMES, ordered, t } from '../i18n.ts';
import { Avatar } from '../Picture.tsx';
import { headsAt } from './dice.ts';

/** Étapes du tirage : le dé de la langue tourne puis s'arrête, puis celui des tâches. */
export type RollPhase = 'lang' | 'langDone' | 'tasks' | 'tasksDone';

const FACE_TICK_MS = 160;
/** Les têtes changent de place tous les 2 tics : assez lent pour les reconnaître. */
const TICKS_PER_STEP = 2;

/** Points de chaque face (grille 3 × 3, cases numérotées de 0 à 8). */
const PIP_CELLS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};

const randomFace = () => 1 + Math.floor(Math.random() * 6);

function Pips({ face }: { face: number }) {
  return (
    <span className="pips" aria-hidden="true">
      {Array.from({ length: 9 }, (_, cell) => (
        <span key={cell} className={PIP_CELLS[face].includes(cell) ? 'pip' : 'pip pip-empty'} />
      ))}
    </span>
  );
}

/** Têtes des participants à la place des points : elles glissent d'un emplacement à l'autre. */
function Heads({ members, step }: { members: Member[]; step: number }) {
  return (
    <span className="heads" aria-hidden="true">
      {headsAt(members, step).map(({ member, cell }, i) => (
        <span key={i} className="head" style={{ left: `${((cell % 3) + 0.5) * 33.33}%`, top: `${(Math.floor(cell / 3) + 0.5) * 33.33}%` }}>
          <span className="head-upright"><Avatar member={member} size={42} /></span>
        </span>
      ))}
    </span>
  );
}

function LangFace({ lang }: { lang: Lang }) {
  return <span className={`lang-face lang-${lang}`}>{lang.toUpperCase()}</span>;
}

type DieState = 'waiting' | 'rolling' | 'landed';

/** Gros dé : tourne tant que `state` vaut 'rolling', puis atterrit avec une gerbe de confettis. */
function BigDie({ state, caption, children }: { state: DieState; caption?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state !== 'landed' || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    burstConfetti(box.left + box.width / 2, box.top + box.height / 2);
    playLandSound();
  }, [state]);
  return (
    <div className="big-die-slot">
      <div ref={ref} className={`big-die big-die-${state}`}>{children}</div>
      <span className={caption ? 'die-caption' : 'die-caption die-caption-hidden'}>{caption ?? '·'}</span>
    </div>
  );
}

/** Les deux grands dés posés au milieu du tableau pendant le tirage. */
export function DiceRoll({ phase, lang, members }: { phase: RollPhase; lang: Lang; members: Member[] }) {
  const [tick, setTick] = useState(0);
  const [finalFace] = useState(randomFace);
  const spinning = phase === 'lang' || phase === 'tasks';

  useEffect(() => {
    if (!spinning) return;
    const timer = setInterval(() => {
      setTick((n) => n + 1);
      playTickSound();
    }, FACE_TICK_MS);
    return () => clearInterval(timer);
  }, [spinning]);

  const langState: DieState = phase === 'lang' ? 'rolling' : 'landed';
  const tasksState: DieState = phase === 'tasks' ? 'rolling' : phase === 'tasksDone' ? 'landed' : 'waiting';
  const shownLang = phase === 'lang' ? LANGS[tick % LANGS.length] : lang;
  const showHeads = phase === 'tasks' && members.length > 0;
  const go = ordered(t.letsGo, lang);

  return (
    <div className="dice-stage" aria-live="polite">
      <BigDie state={langState} caption={langState === 'landed' ? LANG_NAMES[lang] : undefined}>
        <LangFace lang={shownLang} />
      </BigDie>
      <BigDie state={tasksState} caption={tasksState === 'landed' ? go.main : undefined}>
        {showHeads ? <Heads members={members} step={Math.floor(tick / TICKS_PER_STEP)} /> : <Pips face={finalFace} />}
      </BigDie>
    </div>
  );
}
