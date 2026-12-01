import { useState, type FormEvent } from 'react';
import type { Surprise, SurpriseFields } from '../../../../shared/types.ts';
import { SURPRISE_EMOJIS } from '../../common/lib/emojis.ts';
import { Bi } from '../../common/ui/Bi.tsx';
import { both, t } from '../../common/lib/i18n.ts';
import { PictureView } from '../../common/ui/Picture.tsx';
import { EmojiPicker } from './EmojiPicker.tsx';
import { FormActions } from './FormActions.tsx';

interface Props {
  surprise?: Surprise;
  onSave: (input: SurpriseFields) => void;
  onCancel: () => void;
}

export function SurpriseForm({ surprise, onSave, onCancel }: Props) {
  const [nameFr, setNameFr] = useState(surprise?.nameFr ?? '');
  const [nameEs, setNameEs] = useState(surprise?.nameEs ?? '');
  const [icon, setIcon] = useState(surprise?.icon ?? SURPRISE_EMOJIS[0]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (nameFr.trim()) onSave({ nameFr: nameFr.trim(), nameEs: nameEs.trim(), icon });
  };

  return (
    <form className={surprise ? 'edit-form' : 'edit-form edit-form-new'} onSubmit={submit}>
      <div className="edit-fields">
        {!surprise && <h3 className="edit-title"><Bi text={t.newSurprise} /></h3>}
        <label className="field">
          <span className="field-label">{both(t.nameFr)}</span>
          <input value={nameFr} onChange={(e) => setNameFr(e.target.value)} lang="fr" required autoFocus />
        </label>
        <label className="field">
          <span className="field-label">{both(t.nameEs)}</span>
          <input value={nameEs} onChange={(e) => setNameEs(e.target.value)} lang="es" />
        </label>
        <div className="field">
          <span className="field-label">{both(t.picture)}</span>
          <EmojiPicker value={icon} emojis={SURPRISE_EMOJIS} onChange={setIcon} />
        </div>
        <FormActions canSave={nameFr.trim() !== ''} onCancel={onCancel} />
      </div>
      <aside className="edit-preview">
        <span className="field-label">{both(t.preview)}</span>
        <PictureView value={icon} size={110} />
        <strong>{nameFr || '…'}</strong>
      </aside>
    </form>
  );
}
