import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { Lang } from '../../../shared/types.ts';
import { ordered, t } from '../i18n.ts';
import { cardLayout } from './cards.ts';

export type ColumnKind = 'todo' | 'done';

const HEADER = {
  todo: { icon: '📌', text: t.todo },
  done: { icon: '🏆', text: t.done },
};

/** `action` : bouton facultatif posé sur le liège, à droite de l'étiquette. */
interface Props {
  kind: ColumnKind;
  lang: Lang;
  /** Nombre de tâches du tableau, dans les deux colonnes : la taille des post-it ne change pas quand on les déplace. */
  count: number;
  action?: ReactNode;
  /** Sous les post-it, toujours visible. */
  footer?: ReactNode;
  children: ReactNode;
}

/** Adapte la taille des post-it à la place disponible (et à ses changements). */
function useCardStyle(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || count === 0) return setStyle(undefined);
    const update = () => {
      const css = getComputedStyle(element);
      const px = (value: string) => parseFloat(value) || 0;
      const { columns, card, scale } = cardLayout(count, {
        width: element.clientWidth - px(css.paddingLeft) - px(css.paddingRight),
        // Colonnes empilées (téléphone) : la hauteur dépend du contenu, elle ne limite rien.
        height: css.overflowY === 'visible' ? 0 : element.clientHeight - px(css.paddingTop) - px(css.paddingBottom),
        columnGap: px(css.columnGap),
        rowGap: px(css.rowGap),
      });
      setStyle({ gridTemplateColumns: `repeat(${columns}, ${card}px)`, '--k': scale } as CSSProperties);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [count]);
  return { ref, style };
}

export function Column({ kind, lang, count, action, footer, children }: Props) {
  const cards = useCardStyle(count);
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
      <div ref={cards.ref} className="column-cards" style={cards.style}>{children}</div>
      {footer}
    </section>
  );
}
