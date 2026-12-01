import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { Lang } from '../../../shared/types.ts';
import { ordered, t } from '../i18n.ts';

export type ColumnKind = 'todo' | 'done';

const HEADER = {
  todo: { icon: '📌', text: t.todo },
  done: { icon: '🏆', text: t.done },
};

/** `action` : bouton facultatif posé sur le liège, à droite de l'étiquette. */
interface Props {
  kind: ColumnKind;
  lang: Lang;
  action?: ReactNode;
  children: ReactNode;
}

export function Column({ kind, lang, action, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: kind });
  const { icon, text } = HEADER[kind];
  const { main, sub } = ordered(text, lang);
  return (
    <section ref={setNodeRef} className={`column column-${kind}${isOver ? ' column-over' : ''}`}>
      <h2 className="column-head">
        <span className="column-label">
          <span className="column-icon" aria-hidden="true">{icon}</span>
          <span className="column-main">{main}</span>
          {sub && <span className="column-sub">· {sub}</span>}
        </span>
        {action && <span className="column-action">{action}</span>}
      </h2>
      <div className="column-cards">{children}</div>
    </section>
  );
}
