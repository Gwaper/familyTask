import type { ReactNode } from 'react';
import type { Progress } from '../../../shared/session.ts';
import type { Lang } from '../../../shared/types.ts';
import { WalkingCats } from '../CatsIcon.tsx';
import { ordered, t } from '../i18n.ts';

/** Durée du trajet des chats jusqu'à l'étape suivante (même valeur que la transition CSS de .adventure-cats). */
export const WALK_MS = 1600;

const FLOWERS = ['🌷', '🍄', '🌼', '🌿', '🌻'];

interface Props {
  progress: Progress;
  lang: Lang;
  /** « On s'arrête là », tant que la partie continue. */
  action?: ReactNode;
}

/** Chemin de Pastis et Mantequilla : une étape par tâche finie avec un enfant, jusqu'à leur maison. */
export function Adventure({ progress: { done, total }, lang, action }: Props) {
  const steps = Array.from({ length: total }, (_, i) => i + 1);
  const at = (step: number) => `${(step / total) * 100}%`;
  return (
    <section className="adventure">
      <div className="adventure-scene" role="img" aria-label={`${ordered(t.adventure, lang).main} ${done}/${total}`}>
        <div className="adventure-track">
          {steps.map((step) => (
            <span key={step}>
              <span className="adventure-flower" style={{ left: at(step - 0.5) }}>{FLOWERS[step % FLOWERS.length]}</span>
              {step < total && (
                <span className={step <= done ? 'adventure-stone reached' : 'adventure-stone'} style={{ left: at(step) }}>🐾</span>
              )}
            </span>
          ))}
          <span className={done === total ? 'adventure-home reached' : 'adventure-home'}>🏡</span>
          <span className="adventure-cats" style={{ left: at(done) }}>
            {/* La clé relance l'animation des pattes à chaque étape, sans interrompre le trajet. */}
            <span key={done} className="adventure-walk"><WalkingCats /></span>
          </span>
        </div>
      </div>
      {action}
    </section>
  );
}
