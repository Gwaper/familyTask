import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LANGS, type Lang, type Member } from '../../../../shared/types.ts';
import { burstConfetti, playLandSound, playTickSound } from '../../common/lib/celebrate.ts';
import { both, LANG_NAMES, ordered, t, yourTurn } from '../../common/lib/i18n.ts';
import { Avatar } from '../../common/ui/Picture.tsx';
import { headsAt } from './dice.ts';

/** Étapes du tirage : chaque dé attend qu'un enfant le touche, tourne puis s'arrête ; la langue, puis les tâches. */
export type RollPhase = 'langReady' | 'lang' | 'langDone' | 'tasksReady' | 'tasks' | 'tasksDone';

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

type DieState = 'waiting' | 'ready' | 'rolling' | 'landed';

interface BigDieProps {
  state: DieState;
  /** Enfant qui lance ce dé, affiché au-dessus (aucun si la famille n'a pas d'enfant). */
  roller?: Member;
  lang: Lang;
  caption?: string;
  onRoll?: () => void;
  children: ReactNode;
}

/**
 * Gros dé : quand `state` vaut 'ready', il se lance en le touchant (tête et texte compris).
 * Il tourne tant que `state` vaut 'rolling', puis atterrit avec une gerbe de confettis.
 */
export function BigDie({ state, roller, lang, caption, onRoll, children }: BigDieProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const invite = roller ? yourTurn(roller.name) : t.tapDie;
  const text = state === 'ready' ? ordered(invite, lang).main : caption;
  useEffect(() => {
    if (state !== 'landed' || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    burstConfetti(box.left + box.width / 2, box.top + box.height / 2);
    playLandSound();
  }, [state]);
  return (
    <button
      className={`big-die-slot slot-${state}`}
      disabled={state !== 'ready'}
      onClick={onRoll}
      aria-label={state === 'ready' ? both(invite) : undefined}
    >
      <span className="die-roller">
        {roller && <Avatar member={roller} size={84} />}
        {state === 'ready' && <span className="die-hand" aria-hidden="true">👇</span>}
      </span>
      <span ref={ref} className={`big-die big-die-${state}`}>{children}</span>
      <span className={text ? 'die-caption' : 'die-caption die-caption-hidden'}>{text ?? '·'}</span>
    </button>
  );
}

const TASKS_STATES: Record<RollPhase, DieState> = {
  langReady: 'waiting', lang: 'waiting', langDone: 'waiting', tasksReady: 'ready', tasks: 'rolling', tasksDone: 'landed',
};

interface DiceRollProps {
  phase: RollPhase;
  lang: Lang;
  members: Member[];
  rollers: [Member | undefined, Member | undefined];
  onRoll: () => void;
  /** Possible seulement avant le premier lancer : rien n'est encore tiré au sort. */
  onCancel: () => void;
}

/** Les deux grands dés posés au milieu du tableau pendant le tirage. */
export function DiceRoll({ phase, lang, members, rollers, onRoll, onCancel }: DiceRollProps) {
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

  const langState: DieState = phase === 'langReady' ? 'ready' : phase === 'lang' ? 'rolling' : 'landed';
  const tasksState = TASKS_STATES[phase];
  const shownLang = phase === 'lang' ? LANGS[tick % LANGS.length] : lang;
  const showHeads = phase === 'tasks' && members.length > 0;
  const go = ordered(t.letsGo, lang);

  return (
    <div className="dice-stage" aria-live="polite">
      <BigDie state={langState} roller={rollers[0]} lang={lang} onRoll={onRoll} caption={langState === 'landed' ? LANG_NAMES[lang] : undefined}>
        {phase === 'langReady' ? <span className="unknown-face">?</span> : <LangFace lang={shownLang} />}
      </BigDie>
      <BigDie state={tasksState} roller={rollers[1]} lang={lang} onRoll={onRoll} caption={tasksState === 'landed' ? go.main : undefined}>
        {showHeads ? <Heads members={members} step={Math.floor(tick / TICKS_PER_STEP)} /> : <Pips face={finalFace} />}
      </BigDie>
      {phase === 'langReady' && (
        <button className="dice-cancel" onClick={onCancel}>{ordered(t.cancel, lang).main}</button>
      )}
    </div>
  );
}
