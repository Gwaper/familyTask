import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MANAGE_PATH } from '../../app/routes.ts';
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { challengesFor } from '../../../../shared/challenges.ts';
import { drawAssignments } from '../../../../shared/draw.ts';
import { diceRollers, gameProgress, isPlaying, isStep, pickTasks, withChild } from '../../../../shared/session.ts';
import type { Board, Challenge, Lang, Member, Mode, Task, Universe } from '../../../../shared/types.ts';
import { api } from '../../common/lib/api.ts';
import { assignedMembers, patchTask, toggleId } from '../../common/lib/board.ts';
import { saveTask } from '../../common/lib/boardActions.ts';
import { burstConfetti, launchConfetti, playAllDoneSound, playDoneSound, playGrowSound, playMeowSound, playUnlockSound } from '../../common/lib/celebrate.ts';
import { Adventure, WALK_MS } from './Adventure.tsx';
import { participants } from './dice.ts';
import { DiceRoll, type RollPhase } from './DiceRoll.tsx';
import { FunDie } from './FunDie.tsx';
import { DueCount } from '../../common/ui/DueBadge.tsx';
import { HighFive } from './HighFive.tsx';
import { Party, partySpeech, type PartyKind } from './Party.tsx';
import { both, ordered, t, UNIVERSE_TEXTS, yourTurn } from '../../common/lib/i18n.ts';
import { say } from '../../common/lib/speech.ts';
import { TaskChooser } from '../session/TaskChooser.tsx';
import type { Mutate } from '../../common/lib/useBoard.ts';
import { AvatarPicker } from './AvatarPicker.tsx';
import { DieIcon, GearIcon, PeopleIcon } from '../../common/ui/icons.tsx';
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
/** Le dé rigolo tourne, puis le défi reste affiché en grand (ou jusqu'à ce qu'on le touche). */
const FUN_ROLL_MS = 3000;
const FUN_SHOWN_MS = 6000;

/** Son d'une étape, après celui de la tâche finie (le tope-là a son claquement de mains). */
const STEP_SOUNDS: Record<Universe, () => void> = {
  cats: playMeowSound, garden: playGrowSound, chest: playUnlockSound, highfive: () => {},
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Ritual({ board, mutate, setPaused }: Props) {
  const [picker, setPicker] = useState<{ taskId: number; ask: boolean } | null>(null);
  const [celebrated, setCelebrated] = useState<number | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  /** Échelle des post-it de la colonne d'origine, pour la copie qui suit le doigt. */
  const [dragScale, setDragScale] = useState('1');
  const lastDragEnd = useRef(0);
  /** Choix des tâches ouvert, pour une partie en famille ou une session parents. */
  const [choosing, setChoosing] = useState<Mode | null>(null);
  /** Tâches tirées au sort pendant l'animation. */
  const [rolledIds, setRolledIds] = useState<number[]>([]);
  const [rollers, setRollers] = useState<[Member | undefined, Member | undefined]>([undefined, undefined]);
  /** Reprend le tirage quand le deuxième dé est touché. */
  const secondRoll = useRef<(() => void) | null>(null);
  /** Grande main à taper ; `last` : la fête suit. */
  const [highFive, setHighFive] = useState<{ last: boolean } | null>(null);
  const [party, setParty] = useState<PartyKind | null>(null);
  /** Dé rigolo affiché en grand ; `challenge` est null tant qu'il tourne. */
  const [funView, setFunView] = useState<{ task: Task; challenge: Challenge | null } | null>(null);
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

  useEffect(() => {
    if (!funView?.challenge) return;
    const timer = setTimeout(() => setFunView(null), FUN_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [funView]);

  // La fête démarre ici, et non au clic : la surprise ou l'animal viennent alors d'être reçus du serveur.
  useEffect(() => {
    if (!party) return;
    if (party === 'finished') {
      playAllDoneSound();
      launchConfetti();
    } else {
      playDoneSound();
      burstConfetti(window.innerWidth / 2, window.innerHeight / 2);
    }
    say(partySpeech(party, board), lang);
  }, [party]);

  // Léger délai d'appui au doigt pour laisser le défilement fonctionner.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const findTask = (id: number) => board.tasks.find((task) => task.id === id);

  function setDone(task: Task, done: boolean) {
    if (task.done === done) return;
    const saved = saveTask(mutate, task.id, { done });
    if (!done) return setCelebrated(null);

    setCelebrated(task.id);
    playDoneSound();
    const { universe } = board.game;
    if (isStep(task, board.game)) {
      STEP_SOUNDS[universe]();
      const last = !isPlaying(patchTask(board, task.id, { done }));
      if (universe === 'highfive') {
        setHighFive({ last });
        if (last || task.memberIds.length > 0) say(t.highFive, lang);
      } else if (last) {
        // L'animation de la dernière étape se termine, puis c'est la fête.
        Promise.all([saved, wait(WALK_MS)]).then(() => setParty('finished'), () => {});
      }
      if (last) return;
    }
    if (task.memberIds.length === 0) {
      setPicker({ taskId: task.id, ask: true });
      say(t.whoDidIt, lang);
    }
  }

  function closeHighFive() {
    setHighFive(null);
    if (highFive?.last) setParty('finished');
  }

  function stopGame() {
    if (!confirm(both(t.confirmStop))) return;
    void mutate(api.stopGame, (b) => ({ ...b, game: { ...b.game, stopped: true } }));
    setParty('stopped');
  }

  function callRoller(roller: Member | undefined, spoken: Lang) {
    say(roller ? yourTurn(roller.name) : t.tapDie, spoken);
  }

  /** Pose les deux dés : rien n'est tiré au sort tant que le premier enfant n'a pas touché le sien. */
  function prepareDice(ids: number[]) {
    const next = diceRollers(board.members, board.game.count);
    setRolledIds(ids);
    setRollers(next);
    setPhase('langReady');
    callRoller(next[0], lang);
  }

  function rollDie() {
    if (phase === 'langReady') drawTasks(rolledIds);
    else secondRoll.current?.();
  }

  /**
   * Les deux tirages sont faits par le serveur en un appel ; l'écran les montre l'un après l'autre :
   * le dé de la langue tourne puis s'arrête, puis celui des tâches, quand le deuxième enfant le touche.
   * Polling suspendu pendant ce temps, pour ne pas dévoiler la répartition.
   */
  function drawTasks(ids: number[]) {
    setPaused(true);
    setPhase('lang');
    void mutate(async () => {
      const [result] = await Promise.all([api.draw('family', ids), wait(ROLL_MS)]);
      setRolledLang(result.lang);
      setPhase('langDone');
      await wait(LANDED_MS);
      setPhase('tasksReady');
      callRoller(rollers[1], result.lang);
      await new Promise<void>((resolve) => { secondRoll.current = resolve; });
      secondRoll.current = null;
      setPhase('tasks');
      await wait(TASKS_ROLL_MS);
      setPreview(new Map(result.assignments));
      setPhase('tasksDone');
      await wait(LANDED_MS);
      if (board.tasks.some((task) => ids.includes(task.id) && withChild(task))) {
        say(UNIVERSE_TEXTS[result.universe].start, result.lang);
      }
    }, (b) => ({ ...b, tasks: pickTasks(b.tasks, ids) })).finally(() => {
      setPhase(null);
      setRolledLang(null);
      setPreview(null);
      setPaused(false);
    });
  }

  function showChallenge(task: Task, index: number) {
    const challenge = challengesFor(task)[index];
    setFunView({ task, challenge });
    say(challenge, lang);
  }

  /** Lance le dé rigolo ; s'il a déjà été lancé, montre et relit son défi. */
  function tapFunDie(task: Task, drawn: number | null) {
    if (funView) return;
    if (drawn !== null) return showChallenge(task, drawn);
    setFunView({ task, challenge: null });
    void mutate(async () => {
      const [{ challenge }] = await Promise.all([api.rollChallenge(), wait(FUN_ROLL_MS)]);
      showChallenge(task, challenge);
    }).catch(() => setFunView(null)); // tâche finie ou partie arrêtée entre-temps : on referme
  }

  function startSession(mode: Mode, ids: number[]) {
    setChoosing(null);
    if (mode === 'family') prepareDice(ids);
    else void mutate(() => api.draw('parents', ids));
  }

  function removeFromBoard(task: Task) {
    void saveTask(mutate, task.id, { picked: false });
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
    const target = event.activatorEvent.target;
    if (target instanceof Element) setDragScale(getComputedStyle(target).getPropertyValue('--k') || '1');
    setPaused(true);
  }

  function onDragEnd(event: DragEndEvent) {
    endDrag();
    const task = findTask(Number(event.active.id));
    if (task && event.over) setDone(task, event.over.id === 'done');
  }

  /** Le dé rigolo du post-it, s'il l'a : un seul par partie, dès que les grands dés sont rangés. */
  function funFor(task: Task) {
    const { fun, stopped } = board.game;
    if (!fun || fun.taskId !== task.id || stopped || phase !== null) return undefined;
    const emoji = fun.challenge === null ? null : challengesFor(task)[fun.challenge]?.emoji ?? null;
    return { emoji, onTap: () => tapFunDie(task, fun.challenge) };
  }

  const renderColumn = (kind: ColumnKind) => {
    const tasks = onBoard.filter((task) => task.done === (kind === 'done'));
    return (
      <Column
        kind={kind}
        lang={lang}
        count={onBoard.length}
        action={kind === 'todo' ? (
          <button className="draw-button" onClick={() => setChoosing('family')} disabled={phase !== null} aria-label={both(t.draw)} title={both(t.draw)}>
            <span className="die"><DieIcon /></span>
            <DueCount tasks={board.tasks} />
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
            fun={funFor(task)}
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

  const progress = gameProgress(board);
  const dragged = draggedId === null ? undefined : findTask(draggedId);
  const pickerTask = picker ? findTask(picker.taskId) : undefined;

  return (
    <main className={['ritual', (phase === 'lang' || phase === 'tasks') && 'rolling', phase === 'tasks' && 'rolling-tasks'].filter(Boolean).join(' ')}>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={endDrag}>
        <div className="columns">
          {renderColumn('todo')}
          <div className="columns-separator" aria-hidden="true" />
          {renderColumn('done')}
        </div>
        <DragOverlay>
          {dragged && (
            <div className={dragged.done ? 'card card-done card-overlay' : 'card card-overlay'} style={{ ...postItStyle(dragged.id), '--k': dragScale } as CSSProperties}>
              <CardContent task={dragged} members={assignedMembers(board, dragged)} lang={lang} onOpen={() => {}} onMove={() => {}} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {progress.total > 0 && phase === null && (
        <Adventure
          board={board}
          progress={progress}
          lang={lang}
          action={isPlaying(board) && (
            <button className="stop-game" onClick={stopGame} aria-label={both(t.stopHere)}>
              <span aria-hidden="true">👋</span>
              <span>{ordered(t.stopHere, lang).main}<small>{ordered(t.stopHere, lang).sub}</small></span>
            </button>
          )}
        />
      )}
      {phase && (
        <DiceRoll
          phase={phase}
          lang={lang}
          members={participants(board, rolledIds)}
          rollers={rollers}
          onRoll={rollDie}
          onCancel={() => setPhase(null)}
        />
      )}
      {funView && <FunDie {...funView} lang={lang} onClose={() => setFunView(null)} />}
      {highFive && <HighFive lang={lang} onClose={closeHighFive} />}
      {party && <Party kind={party} board={board} lang={lang} onClose={() => setParty(null)} />}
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
