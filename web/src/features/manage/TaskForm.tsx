import { useState, type FormEvent, type ReactNode } from 'react';
import type { Lang, Task, TaskInput } from '../../../../shared/types.ts';
import { localDate } from '../../../../shared/due.ts';
import { canFollow } from '../../../../shared/links.ts';
import { TASK_EMOJIS } from '../../common/lib/emojis.ts';
import { Bi } from '../../common/ui/Bi.tsx';
import { both, t, type Bilingual } from '../../common/lib/i18n.ts';
import { SpeakIcon } from '../../common/ui/icons.tsx';
import { PictureView } from '../../common/ui/Picture.tsx';
import { postItStyle } from '../ritual/postit.ts';
import { say, useCanSpeak } from '../../common/lib/speech.ts';
import { ChoiceGroup } from './ChoiceGroup.tsx';
import { EmojiPicker } from './EmojiPicker.tsx';
import { FormActions } from './FormActions.tsx';
import { CREW_CHOICES, FREQUENCY_CHOICES } from './roles.ts';

interface Props {
  task?: Task;
  /** Toutes les tâches, pour choisir celle à suivre au tirage. */
  tasks: Task[];
  onSave: (input: TaskInput) => void;
  onCancel: () => void;
}

export function TaskForm({ task, tasks, onSave, onCancel }: Props) {
  const [nameFr, setNameFr] = useState(task?.nameFr ?? '');
  const [nameEs, setNameEs] = useState(task?.nameEs ?? '');
  const [icon, setIcon] = useState(task?.icon ?? TASK_EMOJIS[0]);
  const [frequency, setFrequency] = useState(task?.frequency ?? 'daily');
  const [crew, setCrew] = useState(task?.crew ?? 'adult');
  const [sameAs, setSameAs] = useState(task?.sameAs ?? null);
  const [lastDone, setLastDone] = useState(task?.lastDone ?? null);
  const leaders = tasks.filter((other) => canFollow(tasks, task?.id, other.id));
  const canSpeak = useCanSpeak();
  const setters = { fr: setNameFr, es: setNameEs };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!nameFr.trim()) return;
    // Date envoyée seulement si elle a changé ici : la tâche a pu être finie sur un autre écran entre-temps.
    const dateChange = lastDone === (task?.lastDone ?? null) ? {} : { lastDone };
    onSave({ nameFr: nameFr.trim(), nameEs: nameEs.trim(), icon, frequency, crew, sameAs, ...dateChange });
  };

  const nameField = (lang: Lang, label: Bilingual, value: string, extra?: ReactNode) => (
    <label className="field">
      <span className="field-label">{both(label)}</span>
      <span className="input-row">
        <input
          value={value}
          onChange={(e) => setters[lang](e.target.value)}
          lang={lang}
          required={lang === 'fr'}
          autoFocus={lang === 'fr'}
        />
        {extra}
      </span>
    </label>
  );

  return (
    <form className={task ? 'edit-form' : 'edit-form edit-form-new'} onSubmit={submit}>
      <div className="edit-fields">
        {!task && <h3 className="edit-title"><Bi text={t.newTask} /></h3>}
        {nameField('fr', t.nameFr, nameFr)}
        {nameField('es', t.nameEs, nameEs, canSpeak && (
          <button type="button" className="icon-button" onClick={() => say({ fr: nameFr, es: nameEs }, 'es')} aria-label={both(t.listen)} title={both(t.listen)}>
            <SpeakIcon />
          </button>
        ))}
        <ChoiceGroup title={t.frequency} choices={FREQUENCY_CHOICES} value={frequency} onChange={setFrequency} />
        {frequency === 'weekly' && (
          <label className="field">
            <span className="field-label">{both(t.lastDone)}</span>
            <input type="date" value={lastDone ?? ''} max={localDate()} onChange={(e) => setLastDone(e.target.value || null)} />
          </label>
        )}
        <ChoiceGroup title={t.crew} choices={CREW_CHOICES} value={crew} onChange={setCrew} />
        {leaders.length > 0 && (
          <label className="field">
            <span className="field-label">{both(t.sameAs)}</span>
            <select value={sameAs ?? ''} onChange={(e) => setSameAs(e.target.value ? Number(e.target.value) : null)}>
              <option value="">{both(t.noLink)}</option>
              {leaders.map((other) => (
                <option key={other.id} value={other.id}>{both({ fr: other.nameFr, es: other.nameEs })}</option>
              ))}
            </select>
          </label>
        )}
        <div className="field">
          <span className="field-label">{both(t.picture)}</span>
          <EmojiPicker value={icon} emojis={TASK_EMOJIS} onChange={setIcon} washed />
        </div>
        <FormActions canSave={nameFr.trim() !== ''} onCancel={onCancel} />
      </div>
      <aside className="edit-preview">
        <span className="field-label">{both(t.preview)}</span>
        <div className="preview-postit" style={postItStyle(task?.id ?? 0)}>
          <span className="emoji-blob"><PictureView value={icon} size={44} /></span>
          <strong>{nameFr || '…'}</strong>
          {nameEs && <span>{nameEs}</span>}
        </div>
      </aside>
    </form>
  );
}
