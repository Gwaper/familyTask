import { useState, type ReactNode } from 'react';
import type { Board, Task } from '../../../shared/types.ts';
import { api } from '../api.ts';
import { patchTask } from '../board.ts';
import { Bi } from '../Bi.tsx';
import { DueBadge, DueCount } from '../DueBadge.tsx';
import { t } from '../i18n.ts';
import { ArrowIcon, CheckIcon, RefreshIcon } from '../icons.tsx';
import { Avatar, PictureView } from '../Picture.tsx';
import { tasksByAdult } from '../session/groups.ts';
import { TaskChooser } from '../session/TaskChooser.tsx';
import type { Mutate } from '../useBoard.ts';

/** Session parents : la liste de chaque adulte, à cocher. Ni dés, ni sons, ni confettis, ni voix. */
export function Parents({ board, mutate }: { board: Board; mutate: Mutate }) {
  const [choosing, setChoosing] = useState(false);
  const { adults, unassigned } = tasksByAdult(board);

  const toggle = (task: Task) => {
    const patch = { done: !task.done };
    void mutate(() => api.updateTask(task.id, patch), (b) => patchTask(b, task.id, patch));
  };

  const renderList = (key: number | string, heading: ReactNode, tasks: Task[]) => (
    <section key={key} className="parent-list">
      <h2>{heading}</h2>
      {tasks.map((task) => (
        <button key={task.id} className="parent-task" role="checkbox" aria-checked={task.done} onClick={() => toggle(task)}>
          <span className="parent-box">{task.done && <CheckIcon />}</span>
          <span className="emoji-blob"><PictureView value={task.icon} size={30} /></span>
          <span className="manage-names">
            <strong>{task.nameFr}</strong>
            {task.nameEs && <span>{task.nameEs}</span>}
            <DueBadge task={task} />
          </span>
        </button>
      ))}
      {tasks.length === 0 && <p className="chooser-note">—</p>}
    </section>
  );

  return (
    <main className="manage">
      <header className="manage-header">
        <button
          className="back-link"
          onClick={() => void mutate(() => api.setMode('family'), (b) => ({ ...b, mode: 'family' }))}
        >
          <span className="back-dot"><ArrowIcon back /></span>
          <Bi text={t.familyMode} />
        </button>
        <h1 className="manage-heading">
          <span className="manage-heading-fr">{t.parentsSession.fr}</span>
          <span className="manage-heading-es">· {t.parentsSession.es}</span>
        </h1>
      </header>
      <div className="sheet">
        <div className="parent-lists">
          {adults.map(({ member, tasks }) =>
            renderList(member.id, <><Avatar member={member} size={48} /> {member.name}</>, tasks))}
          {unassigned.length > 0 && renderList('unassigned', <Bi text={t.noAdult} />, unassigned)}
        </div>
        <footer className="sheet-footer">
          <button className="pill-button pill-add" onClick={() => setChoosing(true)}>
            <span className="pill-button-dot"><RefreshIcon /></span>
            <Bi text={t.newDraw} />
            <DueCount tasks={board.tasks} />
          </button>
        </footer>
      </div>
      {choosing && (
        <TaskChooser
          board={board}
          mode="parents"
          onStart={(ids) => {
            setChoosing(false);
            void mutate(() => api.draw('parents', ids));
          }}
          onRemove={(task) => void mutate(() => api.updateTask(task.id, { picked: false }), (b) => patchTask(b, task.id, { picked: false }))}
          onClose={() => setChoosing(false)}
        />
      )}
    </main>
  );
}
