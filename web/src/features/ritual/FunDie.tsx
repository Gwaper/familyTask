import { useEffect, useState } from 'react';
import { challengesFor } from '../../../../shared/challenges.ts';
import type { Challenge, Lang, Task } from '../../../../shared/types.ts';
import { playTickSound } from '../../common/lib/celebrate.ts';
import { ordered } from '../../common/lib/i18n.ts';
import { BigDie } from './DiceRoll.tsx';

const FACE_MS = 250;

interface Props {
  task: Task;
  lang: Lang;
  /** Défi sorti, ou null tant que le dé tourne. */
  challenge: Challenge | null;
  onClose: () => void;
}

/** Dé rigolo en grand : les images des 4 défis défilent, puis il s'arrête sur l'un d'eux. Un tap le ferme. */
export function FunDie({ task, lang, challenge, onClose }: Props) {
  const [tick, setTick] = useState(0);
  const faces = challengesFor(task);
  const rolling = challenge === null;

  useEffect(() => {
    if (!rolling) return;
    const timer = setInterval(() => {
      setTick((n) => n + 1);
      playTickSound();
    }, FACE_MS);
    return () => clearInterval(timer);
  }, [rolling]);

  const text = challenge && ordered(challenge, lang);
  return (
    <div className="dice-stage fun-stage" aria-live="polite" onClick={rolling ? undefined : onClose}>
      <BigDie state={rolling ? 'rolling' : 'landed'} lang={lang}>
        <span className="fun-face" aria-hidden="true">{(challenge ?? faces[tick % faces.length]).emoji}</span>
      </BigDie>
      <p className={text ? 'fun-text' : 'fun-text fun-text-hidden'}>
        {text?.main}
        <small>{text?.sub}</small>
      </p>
    </div>
  );
}
