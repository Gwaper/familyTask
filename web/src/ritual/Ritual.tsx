import { useEffect, useRef, useState } from 'react';
import { MANAGE_PATH } from '../routes.ts';
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { drawAssignments } from '../../../shared/draw.ts';
import { pickTasks } from '../../../shared/session.ts';
import type { Board, Lang, Mode, Task } from '../../../shared/types.ts';
import { api } from '../api.ts';
import { allDone, assignedMembers, patchTask, toggleId } from '../board.ts';
import { launchConfetti, playAllDoneSound, playDoneSound } from '../celebrate.ts';
import { participants } from './dice.ts';
import { DiceRoll, type RollPhase } from './DiceRoll.tsx';
import { both, ordered, t } from '../i18n.ts';
import { say } from '../speech.ts';
import { TaskChooser } from '../session/TaskChooser.tsx';
import type { Mutate } from '../useBoard.ts';
import { AvatarPicker } from './AvatarPicker.tsx';
import { DieIcon, GearIcon, PeopleIcon } from '../icons.tsx';
import { postItStyle } from './postit.ts';
import { CardContent, TaskCard } from './TaskCard.tsx';
import { Column, type ColumnKind } from './Column.tsx';

interface Props {
  board: Board;
  mutate: Mutate;
  setPaused: (paused: boolean) => void;
}

/** Après un glisser, le navigateur peut émettre un clic : on l'ignore pendant ce délai. */
const CLICK_AFTER_DRAG_MS = 300;
/** Durée de rotation de chaque dé, pause après son arrêt, et rythme des avatars qui défilent. */
const ROLL_MS = 1800;
/** Le dé des tâches tourne plus longtemps : deux tours complets, le temps de reconnaître les têtes. */
const TASKS_ROLL_MS = 2800;
const LANDED_MS = 1400;
const ROLL_TICK_MS = 150;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Ritual({ board, mutate, setPaused }: Props) {
  const [picker, setPicker] = useState<{ taskId: number; ask: boolean } | null>(null);
  const [celebrated, setCelebrated] = useState<number | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const lastDragEnd = useRef(0);
  /** Choix des tâches ouvert, pour une partie en famille ou une session parents. */
  const [choosing, setChoosing] = useState<Mode | null>(null);
  /** Tâches tirées au sort pendant l'animation. */
  const [rolledIds, setRolledIds] = useState<number[]>([]);
  const [phase, setPhase] = useState<RollPhase | null>(null);
  /** Langue sortie au premier dé, affichée avant que le tableau ne soit rechargé. */
  const [rolledLang, setRolledLang] = useState<Lang | null>(null);
  /** Attributions affichées pendant l'animation (tirages provisoires, puis le vrai tirage). */
  const [preview, setPreview] = useState<Map<number, number[]> | null>(null);
  const lang = rolledLang ?? board.lang;
  const onBoard = board.tasks.filter((task) => task.picked);

  useEffect(() => {
    if (phase !== 'tasks') return;
    const timer = setInterval(() => setPreview(drawAssignments(board, rolledIds, 'family')), ROLL_TICK_MS);
    return () => clearInterval(timer);
  }, [phase, board, rolledIds]);

  // Léger délai d'appui au doigt pour laisser le défilement fonctionner.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const findTask = (id: number) => board.tasks.find((task) => task.id === id);

  function setDone(task: Task, done: boolean) {
    if (task.done === done) return;
    void mutate(() => api.updateTask(task.id, { done }), (b) => patchTask(b, task.id, { done }));
    if (!done) return setCelebrated(null);

    setCelebrated(task.id);
    if (allDone(patchTask(board, task.id, { done }).tasks.filter((other) => other.picked))) {
      playAllDoneSound();
      launchConfetti();
    } else {
      playDoneSound();
    }
    if (task.memberIds.length === 0) {
      setPicker({ taskId: task.id, ask: true });
      say(t.whoDidIt);
    }
  }

  /**
   * Les deux tirages sont faits par le serveur en un appel ; l'écran les montre l'un après l'autre :
   * le dé de la langue tourne puis s'arrête, puis celui des tâches. Polling suspendu pendant ce temps.
   */
  function drawTasks(ids: number[]) {
    if (phase) return;
    setRolledIds(ids);
    setPaused(true);
    setPhase('lang');
    void mutate(async () => {
      const [result] = await Promise.all([api.draw('family', ids), wait(ROLL_MS)]);
      setRolledLang(result.lang);
      setPhase('langDone');
      await wait(LANDED_MS);
      setPhase('tasks');
      await wait(TASKS_ROLL_MS);
      setPreview(new Map(result.assignments));
      setPhase('tasksDone');
      await wait(LANDED_MS);
    }, (b) => ({ ...b, tasks: pickTasks(b.tasks, ids) })).finally(() => {
      setPhase(null);
      setRolledLang(null);
      setPreview(null);
      setPaused(false);
    });
  }

  function startSession(mode: Mode, ids: number[]) {
    setChoosing(null);
    if (mode === 'family') drawTasks(ids);
    else void mutate(() => api.draw('parents', ids));
  }

  function removeFromBoard(task: Task) {
    void mutate(() => api.updateTask(task.id, { picked: false }), (b) => patchTask(b, task.id, { picked: false }));
  }

  function toggleMember(task: Task, memberId: number) {
    const memberIds = toggleId(task.memberIds, memberId);
    void mutate(() => api.setTaskMembers(task.id, memberIds), (b) => patchTask(b, task.id, { memberIds }));
  }

  function openPicker(task: Task) {
    if (Date.now() - lastDragEnd.current > CLICK_AFTER_DRAG_MS) setPicker({ taskId: task.id, ask: false });
  }

  function endDrag() {
    setDraggedId(null);
    setPaused(false);
    lastDragEnd.current = Date.now();
  }

  function onDragStart(event: DragStartEvent) {
    setDraggedId(Number(event.active.id));
    setPaused(true);
  }

  function onDragEnd(event: DragEndEvent) {
    endDrag();
    const task = findTask(Number(event.active.id));
    if (task && event.over) setDone(task, event.over.id === 'done');
  }

  const renderColumn = (kind: ColumnKind) => {
    const tasks = onBoard.filter((task) => task.done === (kind === 'done'));
    return (
      <Column
        kind={kind}
        lang={lang}
        action={kind === 'todo' ? (
          <button className="draw-button" onClick={() => setChoosing('family')} disabled={phase !== null} aria-label={both(t.draw)} title={both(t.draw)}>
            <span className="die"><DieIcon /></span>
          </button>
        ) : (
          <>
            <button
              className="manage-link"
              onClick={() => setChoosing('parents')}
              disabled={phase !== null}
              aria-label={both(t.parentsSession)}
              title={both(t.parentsSession)}
            >
              <span className="manage-dot"><PeopleIcon /></span>
              <span className="manage-caption">{ordered(t.parents, lang).main}</span>
            </button>
            <a className="manage-link" href={MANAGE_PATH} aria-label={both(t.manage)} title={both(t.manage)}>
              <span className="manage-dot"><GearIcon /></span>
            </a>
          </>
        )}
      >
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            members={assignedMembers(board, { ...task, memberIds: preview?.get(task.id) ?? task.memberIds })}
            lang={lang}
            celebrate={celebrated === task.id}
            onOpen={() => openPicker(task)}
            onMove={() => setDone(task, !task.done)}
          />
        ))}
        {kind === 'todo' && onBoard.length === 0 && (
          <button className="start-here" onClick={() => setChoosing('family')}>
            <span className="die"><DieIcon /></span>
            <span>{ordered(t.startHere, lang).main}</span>
            <small>{ordered(t.startHere, lang).sub}</small>
          </button>
        )}
        {kind === 'todo' && tasks.length === 0 && onBoard.length > 0 && (
          <div className="all-done" aria-hidden="true">🎉</div>
        )}
      </Column>
    );
  };

  const dragged = draggedId === null ? undefined : findTask(draggedId);
  const pickerTask = picker ? findTask(picker.taskId) : undefined;

  return (
    <main className={['ritual', phase && 'rolling', phase === 'tasks' && 'rolling-tasks'].filter(Boolean).join(' ')}>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={endDrag}>
        <div className="columns">
          {renderColumn('todo')}
          <div className="columns-separator" aria-hidden="true" />
          {renderColumn('done')}
        </div>
        <DragOverlay>
          {dragged && (
            <div className={dragged.done ? 'card card-done card-overlay' : 'card card-overlay'} style={postItStyle(dragged.id)}>
              <CardContent task={dragged} members={assignedMembers(board, dragged)} lang={lang} onOpen={() => {}} onMove={() => {}} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {phase && <DiceRoll phase={phase} lang={lang} members={participants(board, rolledIds)} />}
      {choosing && (
        <TaskChooser
          board={board}
          mode={choosing}
          onStart={(ids) => startSession(choosing, ids)}
          onRemove={removeFromBoard}
          onClose={() => setChoosing(null)}
        />
      )}
      {picker && pickerTask && (
        <AvatarPicker
          task={pickerTask}
          members={board.members}
          lang={lang}
          ask={picker.ask}
          onToggle={(memberId) => toggleMember(pickerTask, memberId)}
          onClose={() => setPicker(null)}
        />
      )}
    </main>
  );
}
