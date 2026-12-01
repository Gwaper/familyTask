import type { MouseEvent } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { Lang, Member, Task } from '../../../../shared/types.ts';
import { DueBadge } from '../../common/ui/DueBadge.tsx';
import { both, ordered, t } from '../../common/lib/i18n.ts';
import { Avatar, PictureView } from '../../common/ui/Picture.tsx';
import { say, useCanSpeak } from '../../common/lib/speech.ts';
import { ArrowIcon, CheckIcon, PersonIcon, SpeakIcon } from '../../common/ui/icons.tsx';
import { postItStyle } from './postit.ts';

/** Au-delà, le nom prend 3 lignes ou plus sur un petit post-it. */
const LONG_NAME = 30;

interface Props {
  task: Task;
  members: Member[];
  lang: Lang;
  celebrate: boolean;
  /** Dé rigolo posé sur ce post-it : `emoji` du défi sorti, ou null si le dé n'est pas encore lancé. */
  fun?: { emoji: string | null; onTap: () => void };
  onOpen: () => void;
  onMove: () => void;
}

/** Contenu visuel d'une carte : partagé entre la carte et sa copie pendant le glisser. */
export function CardContent({ task, members, lang, fun, onOpen, onMove }: Omit<Props, 'celebrate'>) {
  const canSpeak = useCanSpeak();
  // Les boutons de la carte ne doivent pas ouvrir la bulle d'avatars.
  const handle = (action: () => void) => (event: MouseEvent) => {
    event.stopPropagation();
    action();
  };
  const moveLabel = both(task.done ? t.todo : t.done);
  const isLong = Math.max(task.nameFr.length, task.nameEs.length) > LONG_NAME;
  const name = ordered({ fr: task.nameFr, es: task.nameEs }, lang);

  return (
    <div className={isLong ? 'card-main card-long' : 'card-main'} onClick={onOpen}>
      {canSpeak && (
        <button className="card-speak" onClick={handle(() => say({ fr: task.nameFr, es: task.nameEs }, lang))} aria-label={both(t.listen)}>
          <SpeakIcon />
        </button>
      )}
      <DueBadge task={task} />
      {fun && !task.done && (
        <button
          className={fun.emoji ? 'card-fun' : 'card-fun card-fun-new'}
          onClick={handle(fun.onTap)}
          aria-label={both(fun.emoji ? t.funAgain : t.funDie)}
        >
          <span>{fun.emoji ?? '🎲'}</span>
        </button>
      )}
      {task.done && <span className="card-check" aria-hidden="true"><CheckIcon /></span>}
      <div className="card-body">
        <span className="card-icon"><PictureView value={task.icon} size={72} /></span>
        <div className="name-main">{name.main}</div>
        {name.sub && <div className="name-sub">{name.sub}</div>}
      </div>
      <div className="card-foot">
        <div className="card-avatars">
          {members.length > 0
            ? members.map((m) => <Avatar key={m.id} member={m} size={48} />)
            : <span className="avatar avatar-empty"><PersonIcon /></span>}
        </div>
        <button className="card-move" onClick={handle(onMove)} aria-label={moveLabel} title={moveLabel}>
          <span className="card-move-dot"><ArrowIcon back={task.done} /></span>
        </button>
      </div>
    </div>
  );
}

export function TaskCard(props: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.task.id });
  const className = ['card', props.task.done && 'card-done', isDragging && 'card-dragging', props.celebrate && 'card-pop']
    .filter(Boolean)
    .join(' ');
  return (
    <div ref={setNodeRef} className={className} style={postItStyle(props.task.id)} {...attributes} {...listeners}>
      <CardContent {...props} />
    </div>
  );
}
