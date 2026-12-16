import { useState } from 'react';

import type { MessageKey } from '../i18n/en';
import { isValidCustomGuidance } from '../translation/styles';
import type { CustomStyle, CustomStyleChange } from '../settings/custom-styles';
import { SettingsDialog } from './settings/SettingsDialog';

export type CustomStyleDialogState =
  | { readonly mode: 'create' }
  | { readonly mode: 'edit'; readonly style: CustomStyle }
  | { readonly mode: 'delete'; readonly style: CustomStyle };

interface CustomStyleDialogProps {
  readonly state: CustomStyleDialogState;
  readonly styles: readonly CustomStyle[];
  readonly selectedId: string | undefined;
  readonly limitReached: boolean;
  text(key: MessageKey): string;
  onClose(): void;
  submit(change: CustomStyleChange): Promise<boolean>;
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function CustomStyleDialog({
  state,
  styles,
  selectedId,
  limitReached,
  text,
  onClose,
  submit,
}: CustomStyleDialogProps) {
  const initial = state.mode === 'edit' ? state.style : undefined;
  const [name, setName] = useState(initial?.name ?? '');
  const [guidance, setGuidance] = useState(initial?.guidance ?? '');
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  if (state.mode === 'delete') {
    const selected = state.style.id === selectedId;
    return (
      <SettingsDialog
        open
        title={text('customStyleDelete')}
        closeLabel={text('cancelEdit')}
        onClose={onClose}
      >
        <p>{text(selected ? 'customStyleDeleteConfirmSelected' : 'customStyleDeleteConfirm')}</p>
        <div className="dialog-actions">
          <button type="button" onClick={onClose} data-autofocus>
            {text('cancelEdit')}
          </button>
          <button
            type="button"
            className="primary"
            disabled={saving}
            onClick={() => {
              setSaving(true);
              void submit({ operation: 'delete', id: state.style.id }).then((ok) => {
                setSaving(false);
                if (ok) onClose();
              });
            }}
          >
            {text('customStyleDelete')}
          </button>
        </div>
      </SettingsDialog>
    );
  }

  const trimmed = name.trim();
  const bytes = byteLength(guidance);
  const duplicate = styles.some(
    (style) =>
      style.id !== (state.mode === 'edit' ? state.style.id : undefined) &&
      style.name !== null &&
      style.name.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  const nameError = !trimmed
    ? text('customStyleNameInvalid')
    : trimmed.length > 40
      ? text('customStyleNameInvalid')
      : duplicate
        ? text('customStyleNameDuplicate')
        : undefined;
  const guidanceValid = isValidCustomGuidance(guidance);
  const canSubmit =
    !nameError && guidanceValid && !saving && (state.mode === 'edit' || !limitReached);

  async function onSave(): Promise<void> {
    if (state.mode !== 'create' && state.mode !== 'edit') return;
    if (!canSubmit) return;
    setSaving(true);
    setFormError(undefined);
    const change: CustomStyleChange =
      state.mode === 'create'
        ? { operation: 'add', name: trimmed, guidance }
        : { operation: 'edit', id: state.style.id, name: trimmed, guidance };
    const ok = await submit(change);
    setSaving(false);
    if (ok) onClose();
    else setFormError(text('settingsConflict'));
  }

  return (
    <SettingsDialog
      open
      title={text(state.mode === 'create' ? 'customStyleCreate' : 'customStyleEdit')}
      closeLabel={text('cancelEdit')}
      error={
        formError ??
        (limitReached && state.mode === 'create' ? text('customStyleLimit') : undefined)
      }
      onClose={onClose}
    >
      <form
        className="custom-style-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void onSave();
        }}
      >
        <label htmlFor="custom-style-name">{text('customStyleName')}</label>
        <input
          id="custom-style-name"
          type="text"
          maxLength={40}
          autoComplete="off"
          placeholder={text('customStyleNamePlaceholder')}
          value={name}
          aria-invalid={name.length > 0 && nameError !== undefined ? true : undefined}
          aria-describedby={nameError && name.length > 0 ? 'custom-style-name-error' : undefined}
          data-autofocus
          onChange={(event) => setName(event.currentTarget.value)}
        />
        {name.length > 0 && nameError && (
          <p id="custom-style-name-error" className="form-error" role="alert">
            {nameError}
          </p>
        )}
        <label htmlFor="custom-style-guidance">{text('customStyleGuidance')}</label>
        <textarea
          id="custom-style-guidance"
          rows={4}
          placeholder={text('customGuidancePlaceholder')}
          value={guidance}
          aria-invalid={guidance.length > 0 && !guidanceValid ? true : undefined}
          onChange={(event) => setGuidance(event.currentTarget.value)}
        />
        <small className="style-byte-count">
          {text('styleByteCount').replace('{bytes}', String(bytes))}
        </small>
        {!guidanceValid && (
          <p className="form-error" role="alert">
            {text('styleNoteInvalid')}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>
            {text('cancelEdit')}
          </button>
          <button type="submit" className="primary" disabled={!canSubmit}>
            {text('customStyleSave')}
          </button>
        </div>
      </form>
    </SettingsDialog>
  );
}
