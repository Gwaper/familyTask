import type { ReactNode } from 'react';
import type { Progress } from '../../../../shared/session.ts';
import type { Board, Lang, Universe } from '../../../../shared/types.ts';
import { WalkingCats } from '../../common/ui/CatsIcon.tsx';
import { ordered, UNIVERSE_TEXTS } from '../../common/lib/i18n.ts';
import { ChestIcon } from './ChestIcon.tsx';
import { animalAt, flowerAt, gardenView, latest } from './garden.ts';

/** Durée de l'animation d'une étape avant la fête (même valeur que la transition CSS de .adventure-cats). */
export const WALK_MS = 1600;

const PATH_FLOWERS = ['🌷', '🍄', '🌼', '🌿', '🌻'];

interface SceneProps {
  board: Board;
  progress: Progress;
}

/** Les deux chats avancent d'un pas par étape, jusqu'à leur maison. */
function CatsScene({ progress: { done, total } }: SceneProps) {
  const steps = Array.from({ length: total }, (_, i) => i + 1);
  const at = (step: number) => `${(step / total) * 100}%`;
  return (
    <div className="adventure-track">
      {steps.map((step) => (
        <span key={step}>
          <span className="adventure-flower" style={{ left: at(step - 0.5) }}>{PATH_FLOWERS[step % PATH_FLOWERS.length]}</span>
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
  );
}

/** Une pousse devient une fleur à chaque étape, à côté des fleurs et des animaux des parties d'avant. */
function GardenScene({ board: { game, garden }, progress }: SceneProps) {
  const { old, fresh, sprouts } = gardenView(garden, game.finished.length, progress.total);
  return (
    <>
      <span className="garden-old">
        {latest(garden.animals, 4).map((i) => <span key={`a${i}`}>{animalAt(i)}</span>)}
        {old.map((i) => <span key={i}>{flowerAt(i)}</span>)}
      </span>
      <span className="scene-steps">
        {fresh.map((i) => <span key={i} className="scene-step reached">{flowerAt(i)}</span>)}
        {Array.from({ length: sprouts }, (_, i) => <span key={`s${i}`} className="scene-step garden-sprout">🌱</span>)}
      </span>
    </>
  );
}

/** Un cadenas s'ouvre à chaque étape ; le coffre s'ouvre avec le dernier. */
function ChestScene({ progress: { done, total } }: SceneProps) {
  return (
    <>
      <span className="scene-steps">
        {Array.from({ length: total }, (_, i) => (
          <span key={`${i}${i < done}`} className={i < done ? 'scene-step reached' : 'scene-step'}>{i < done ? '🔓' : '🔒'}</span>
        ))}
      </span>
      <ChestIcon open={done === total} />
    </>
  );
}

/** Une main s'illumine à chaque étape. */
function HighFiveScene({ progress: { done, total } }: SceneProps) {
  return (
    <span className="scene-steps">
      {Array.from({ length: total }, (_, i) => (
        <span key={`${i}${i < done}`} className={i < done ? 'scene-step hand reached' : 'scene-step hand'}>✋</span>
      ))}
    </span>
  );
}

const SCENES: Record<Universe, (props: SceneProps) => ReactNode> = {
  cats: CatsScene, garden: GardenScene, chest: ChestScene, highfive: HighFiveScene,
};

interface Props extends SceneProps {
  lang: Lang;
  /** « On s'arrête là », tant que la partie continue. */
  action?: ReactNode;
}

/** Univers de la partie, en bas du tableau. Même règle pour tous : une tâche finie avec un enfant = une étape. */
export function Adventure({ board, progress, lang, action }: Props) {
  const { universe } = board.game;
  const Scene = SCENES[universe];
  const label = `${ordered(UNIVERSE_TEXTS[universe].name, lang).main} ${progress.done}/${progress.total}`;
  return (
    <section className="adventure">
      <div className={`adventure-scene scene-${universe}`} role="img" aria-label={label}>
        <Scene board={board} progress={progress} />
      </div>
      {action}
    </section>
  );
}
