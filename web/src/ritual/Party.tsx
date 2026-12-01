import type { Lang, Member } from '../../../shared/types.ts';
import { WalkingCats } from '../CatsIcon.tsx';
import { ordered, t } from '../i18n.ts';
import { Avatar } from '../Picture.tsx';

/** Fin de partie : toutes les tâches des enfants sont finies, ou on s'arrête avant (toujours un bravo). */
export type PartyKind = 'finished' | 'stopped';

export const PARTY_TEXT = { finished: t.bravo, stopped: t.bravoStopped };

interface Props {
  kind: PartyKind;
  members: Member[];
  lang: Lang;
  onClose: () => void;
}

/** Toute la famille danse (avec les chats, arrivés chez eux, si tout est fini). Un tap sur le pouce ferme la fête. */
export function Party({ kind, members, lang, onClose }: Props) {
  const text = ordered(PARTY_TEXT[kind], lang);
  return (
    <div className="overlay party" role="dialog" aria-label={text.main}>
      <div className="bubble">
        {kind === 'finished' ? (
          <div className="party-icon party-cats" aria-hidden="true">
            <span className="party-dancer"><WalkingCats /></span>
            <span>🏡</span>
          </div>
        ) : (
          <div className="party-icon" aria-hidden="true">👏</div>
        )}
        <div className="party-family">
          {members.map((member, i) => (
            <span key={member.id} className="party-dancer" style={{ animationDelay: `${i * -0.2}s` }}>
              <Avatar member={member} size={kind === 'finished' ? 110 : 80} />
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
