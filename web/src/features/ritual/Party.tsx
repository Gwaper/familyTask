import type { Board, Lang } from '../../../../shared/types.ts';
import { WalkingCats } from '../../common/ui/CatsIcon.tsx';
import { ordered, t, UNIVERSE_TEXTS, type Bilingual } from '../../common/lib/i18n.ts';
import { Avatar, PictureView } from '../../common/ui/Picture.tsx';
import { ChestIcon } from './ChestIcon.tsx';
import { animalAt, flowerAt, latest } from './garden.ts';

/** Fin de partie : toutes les tâches des enfants sont finies, ou on s'arrête avant (toujours un bravo). */
export type PartyKind = 'finished' | 'stopped';

const partyTitle = (kind: PartyKind, { game }: Board): Bilingual =>
  kind === 'finished' ? UNIVERSE_TEXTS[game.universe].end : t.bravoStopped;

/** Surprise du coffre, seulement si la partie est allée jusqu'au bout. */
const partySurprise = (kind: PartyKind, { game }: Board): Bilingual | null =>
  kind === 'finished' && game.surprise ? { fr: game.surprise.nameFr, es: game.surprise.nameEs || game.surprise.nameFr } : null;

/** Ce que dit la voix : le bravo, puis la surprise. */
export function partySpeech(kind: PartyKind, board: Board): Bilingual {
  const title = partyTitle(kind, board);
  const surprise = partySurprise(kind, board);
  return surprise ? { fr: `${title.fr} ${surprise.fr} !`, es: `${title.es} ¡${surprise.es}!` } : title;
}

/** Image de la fin de chaque univers. */
function Ending({ board: { game, garden } }: { board: Board }) {
  switch (game.universe) {
    case 'cats':
      return <><span className="party-dancer"><WalkingCats /></span><span>🏡</span></>;
    case 'garden':
      return (
        <span className="party-garden">
          {latest(garden.flowers, 24).map((i) => <span key={i}>{flowerAt(i)}</span>)}
          {latest(garden.animals, 8).map((i) => (
            <span key={`a${i}`} className={i === garden.animals - 1 ? 'party-newcomer' : undefined}>{animalAt(i)}</span>
          ))}
        </span>
      );
    case 'chest':
      return <><ChestIcon open />{game.surprise && <span className="party-dancer"><PictureView value={game.surprise.icon} size={110} /></span>}</>;
    case 'highfive':
      return <><span className="party-dancer">✋</span><span>✨</span><span className="party-dancer">🤚</span></>;
  }
}

interface Props {
  kind: PartyKind;
  board: Board;
  lang: Lang;
  onClose: () => void;
}

/** Toute la famille danse, avec la fin de l'univers si tout est fini. Un tap sur le pouce ferme la fête. */
export function Party({ kind, board, lang, onClose }: Props) {
  const text = ordered(partyTitle(kind, board), lang);
  const surprise = partySurprise(kind, board);
  return (
    <div className="overlay party" role="dialog" aria-label={text.main}>
      <div className="bubble">
        <div className="party-icon party-ending" aria-hidden="true">
          {kind === 'finished' ? <Ending board={board} /> : '👏'}
        </div>
        {surprise && (
          <p className="party-surprise">
            {ordered(surprise, lang).main}
            <small>{ordered(surprise, lang).sub}</small>
          </p>
        )}
        <div className="party-family">
          {board.members.map((member, i) => (
            <span key={member.id} className="party-dancer" style={{ animationDelay: `${i * -0.2}s` }}>
              <Avatar member={member} size={kind === 'finished' ? 90 : 80} />
            </span>
          ))}
        </div>
        <h2>
          {text.main}
          {text.sub && <span className="bubble-sub">{text.sub}</span>}
        </h2>
        <button className="ok-button" onClick={onClose} aria-label={t.ok.fr}>👍</button>
      </div>
    </div>
  );
}
