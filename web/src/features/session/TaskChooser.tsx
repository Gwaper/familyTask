import { useState } from 'react';
import { localDate } from '../../../../shared/due.ts';
import { canStart, withChild } from '../../../../shared/session.ts';
import type { Board, Mode, Task } from '../../../../shared/types.ts';
import { toggleId, assignedMembers } from '../../common/lib/board.ts';
import { Bi } from '../../common/ui/Bi.tsx';
import { DueBadge, LastDone } from '../../common/ui/DueBadge.tsx';
import { both, ordered, t, type Bilingual } from '../../common/lib/i18n.ts';
import { CheckIcon } from '../../common/ui/icons.tsx';
import { CREW_CHOICES } from '../manage/roles.ts';
import { Avatar, PictureView } from '../../common/ui/Picture.tsx';
import { postItStyle } from '../ritual/postit.ts';
import { chooserGroups, type ChooserGroup } from './groups.ts';

const GROUP_TITLES: Record<ChooserGroup, Bilingual> = {
  onBoard: t.stillOnBoard, weekly: t.weekly, others: t.otherTasks, done: t.alreadyDone,
};

interface Props {
  board: Board;
  mode: Mode;
  onStart: (ids: number[]) => void;
  /** Retire du tableau une tâche restée d'une session précédente. */
  onRemove: (task: Task) => void;
  onClose: () => void;
}

/** Choix des tâches de la session, par images : commun à la partie en famille et à la session parents. */
export function TaskChooser({ board, mode, onStart, onRemove, onClose }: Props) {
  const [selected, setSelected] = useState<number[]>([]);
  const lang = mode === 'family' ? board.lang : 'fr';
  const chosen = board.tasks.filter((task) => selected.includes(task.id));
  const ids = chosen.map((task) => task.id);
  const ready = canStart(board, mode, ids);
  const title = ordered(mode === 'family' ? t.chooseFamily : t.chooseParents, lang);
  /** Pourquoi le bouton est grisé, ou ce qui manquera à la partie. */
  const hint = ids.length === 0 ? t.needTask
    : !ready ? t.needAdult
    : mode === 'family' && !chosen.some(withChild) ? t.noChildTask
    : null;

  const renderTile = (task: Task, removable: boolean) => {
    const name = ordered({ fr: task.nameFr, es: task.nameEs }, lang);
    const isSelected = selected.includes(task.id);
    return (
      <div key={task.id} className={isSelected ? 'tile selected' : 'tile'} style={postItStyle(task.id)}>
        <button className="tile-main" aria-pressed={isSelected} onClick={() => setSelected(toggleId(selected, task.id))}>
          <span className="emoji-blob"><PictureView value={task.icon} size={52} /></span>
          <strong>{name.main}</strong>
          {name.sub && <span className="tile-sub">{name.sub}</span>}
          <LastDone task={task} lang={lang} />
          <span className="tile-people">
            {removable
              ? assignedMembers(board, task).map((m) => <Avatar key={m.id} member={m} size={32} />)
              : mode === 'family' && <span title={both(CREW_CHOICES[task.crew].label)}>{CREW_CHOICES[task.crew].emoji}</span>}
          </span>
        </button>
        <DueBadge task={task} />
        {isSelected && <span className="tile-check" aria-hidden="true"><CheckIcon /></span>}
        {removable && !isSelected && (
          <button className="tile-remove" onClick={() => onRemove(task)} aria-label={both(t.removeFromBoard)} title={both(t.removeFromBoard)}>
            <span>✕</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="manage chooser" role="dialog" aria-label={both(mode === 'family' ? t.chooseFamily : t.chooseParents)}>
      <div className="sheet">
        <h2 className="manage-title">
          <span>{title.main}</span>
          <span className="manage-title-es">{title.sub}</span>
        </h2>
        {chooserGroups(board.tasks, localDate()).map(([group, tasks]) => {
          const heading = ordered(GROUP_TITLES[group], lang);
          return (
            <section key={group} className="chooser-group">
              <h3>{heading.main} <span>{heading.sub}</span></h3>
              {group === 'onBoard' && <p className="chooser-note">{ordered(t.stillOnBoardHint, lang).main}</p>}
              <div className="tiles">{tasks.map((task) => renderTile(task, group === 'onBoard'))}</div>
            </section>
          );
        })}
        <footer className="chooser-bar">
          <button className="pill-button pill-quiet" onClick={onClose}><Bi text={t.cancel} lang={lang} /></button>
          <span className="chooser-count" aria-live="polite">
            {hint
              ? ordered(hint, lang).main
              : mode === 'family'
                ? `🧒 ${chosen.filter(withChild).length} · 🧑 ${chosen.filter((task) => !withChild(task)).length}`
                : `✓ ${ids.length}`}
          </span>
          <button className="pill-button pill-add chooser-start" disabled={!ready} onClick={() => onStart(ids)}>
            <span className="pill-button-dot" aria-hidden="true">{mode === 'family' ? '🎲' : <CheckIcon />}</span>
            <Bi text={mode === 'family' ? t.rollDice : t.drawNow} lang={lang} />
          </button>
        </footer>
      </div>
    </div>
  );
}
