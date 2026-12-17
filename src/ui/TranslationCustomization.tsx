import { useEffect, useState } from 'react';

import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import { isBuiltInStyleId, type CustomStyleChange } from '../settings/custom-styles';
import type { PreferencesPatch } from '../settings/translation-preferences';
import type { BuiltInStyleId } from '../translation/styles';
import { CustomStyleDialog, type CustomStyleDialogState } from './CustomStyleDialog';
import { SettingGroup } from './settings/settings-controls';
import { styleChoices, styleLabels, type StyleChoice } from './settings/style-choices';
import { resolveStyleSample, styleSample } from './settings/style-samples';

interface TranslationCustomizationProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch, confirmation?: MessageKey): Promise<boolean>;
  customStyle(change: CustomStyleChange): Promise<boolean>;
  revealCustom?: number | undefined;
  onPendingChange?(dirty: boolean): void;
}

export function TranslationCustomization({
  preferences,
  disabled,
  text,
  save,
  customStyle,
  revealCustom,
  onPendingChange,
}: TranslationCustomizationProps) {
  const savedIsCustom = !isBuiltInStyleId(preferences.styleId);
  const savedChoice: StyleChoice = savedIsCustom
    ? 'custom'
    : (preferences.styleId as BuiltInStyleId);
  const defaultCustomId = savedIsCustom
    ? preferences.styleId
    : (preferences.customStyles[0]?.id ?? '');
  const [pendingChoice, setPendingChoice] = useState<StyleChoice | null>(
    revealCustom !== undefined ? 'custom' : null,
  );
  const [pendingCustomId, setPendingCustomId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<{ state: CustomStyleDialogState; nonce: number }>();
  const targetLanguage = preferences.targetLanguage;
  const choice = pendingChoice ?? savedChoice;
  const selectedCustomId = pendingCustomId ?? defaultCustomId;

  const customStyles = preferences.customStyles;
  const selectedSample = choice === 'custom' ? undefined : styleSample(targetLanguage, choice);
  const resolvedSample = resolveStyleSample(targetLanguage);
  const dirty =
    choice === 'custom' ? selectedCustomId !== preferences.styleId : choice !== savedChoice;
  const invalid = choice === 'custom' && customStyles.length === 0;
  const note =
    choice === 'custom'
      ? text(customStyles.length === 0 ? 'styleNoteUnavailable' : 'styleNoteCustom')
      : selectedSample !== undefined && resolvedSample.sameLanguage
        ? text('styleNoteSameLanguage')
        : selectedSample !== undefined
          ? text('styleNoteSample')
          : text('styleNoteUnavailable');
  const disabledForSave = disabled || saving || !dirty || invalid;

  useEffect(() => {
    onPendingChange?.(dirty);
  }, [dirty, onPendingChange]);

  function openDialog(state: CustomStyleDialogState): void {
    setDialog((previous) => ({ state, nonce: (previous?.nonce ?? 0) + 1 }));
  }

  async function submit(): Promise<void> {
    if (disabledForSave || invalid) return;
    setSaving(true);
    const target = choice === 'custom' ? selectedCustomId : choice;
    const ok = await save({ styleId: target }, 'styleSaved');
    setSaving(false);
    if (ok) {
      setPendingChoice(null);
      setPendingCustomId(null);
    }
  }

  function discard(): void {
    setPendingChoice(null);
    setPendingCustomId(null);
    requestAnimationFrame(() => {
      document.getElementById('style-option-' + savedChoice)?.focus();
    });
  }

  return (
    <SettingGroup id="translation-style-heading" title={text('customizationHeading')} icon="pen">
      <div className="styles" role="group" aria-label={text('translationStyle')}>
        {styleChoices.map((label) => (
          <button
            key={label}
            id={'style-option-' + label}
            type="button"
            aria-pressed={choice === label}
            disabled={disabled || saving}
            onClick={() => setPendingChoice(label)}
          >
            {text(styleLabels[label])}
          </button>
        ))}
      </div>
      {choice === 'custom' && (
        <div className="custom-style-list">
          <h3 className="custom-style-list-heading">{text('customStylesHeading')}</h3>
          {customStyles.length === 0 ? (
            <p className="custom-style-empty">{text('customStyleEmpty')}</p>
          ) : (
            <ul className="custom-style-items">
              {customStyles.map((style) => (
                <li key={style.id} className="custom-style-item">
                  <label className="custom-style-choice">
                    <input
                      type="radio"
                      name="custom-style-choice"
                      value={style.id}
                      checked={selectedCustomId === style.id}
                      disabled={disabled || saving}
                      onChange={() => setPendingCustomId(style.id)}
                    />
                    <span>{style.name ?? text('customStyleUntitled')}</span>
                  </label>
                  <button
                    type="button"
                    className="link-button"
                    disabled={disabled || saving}
                    onClick={() => openDialog({ mode: 'edit', style })}
                  >
                    {text('customStyleEdit')}
                  </button>
                  <button
                    type="button"
                    className="link-button danger"
                    disabled={disabled || saving}
                    onClick={() => openDialog({ mode: 'delete', style })}
                  >
                    {text('customStyleDelete')}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            id="custom-style-create"
            type="button"
            className="custom-style-create"
            disabled={disabled || saving || customStyles.length >= 20}
            onClick={() => openDialog({ mode: 'create' })}
          >
            {text('customStyleCreate')}
          </button>
          {customStyles.length >= 20 && <p className="form-error">{text('customStyleLimit')}</p>}
        </div>
      )}
      <div className="preview" hidden={selectedSample === undefined}>
        <div className="bubble" lang={resolvedSample.language} dir="auto">
          {resolvedSample.text}
        </div>
        <span aria-hidden="true">→</span>
        <div
          id="style-preview-output"
          className="bubble preview-output"
          lang={targetLanguage ?? undefined}
          dir="auto"
        >
          {selectedSample ?? ''}
        </div>
      </div>
      <div className="row style-footer">
        <small id="style-note">{note}</small>
        <div className="actions">
          <button type="button" hidden={!dirty} disabled={disabled || saving} onClick={discard}>
            {text('discardChanges')}
          </button>
          <button
            type="button"
            className="primary"
            disabled={disabledForSave}
            onClick={() => void submit()}
          >
            {text('saveCustomization')}
          </button>
        </div>
      </div>
      {dialog && (
        <CustomStyleDialog
          key={dialog.nonce}
          state={dialog.state}
          styles={customStyles}
          selectedId={preferences.styleId}
          limitReached={customStyles.length >= 20}
          text={text}
          onClose={() => setDialog(undefined)}
          submit={async (change) => {
            const ok = await customStyle(change);
            if (ok) {
              setPendingChoice(null);
              setPendingCustomId(null);
            }
            return ok;
          }}
        />
      )}
    </SettingGroup>
  );
}
