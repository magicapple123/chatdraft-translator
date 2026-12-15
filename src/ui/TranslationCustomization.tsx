import { useEffect, useState } from 'react';

import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import type { PreferencesPatch } from '../settings/translation-preferences';
import { utf8Bytes } from '../translation/context-budget';
import { builtInStyleIds, isValidCustomGuidance } from '../translation/styles';
import { SettingGroup } from './settings/settings-controls';
import { sampleSource, styleSample } from './settings/style-samples';

type StyleChoice = TranslationSettingsView['preferences']['styleId'];

const styleLabels = {
  natural: 'styleNatural',
  casual: 'styleCasual',
  friendly: 'styleFriendly',
  playful: 'stylePlayful',
  professional: 'styleProfessional',
  literal: 'styleLiteral',
  custom: 'styleCustom',
} as const satisfies Record<StyleChoice, MessageKey>;

const styleChoices: readonly StyleChoice[] = [...builtInStyleIds, 'custom'];

interface TranslationCustomizationProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch, confirmation?: MessageKey): Promise<boolean>;
  onPendingChange?(dirty: boolean): void;
}

export function TranslationCustomization({
  preferences,
  disabled,
  text,
  save,
  onPendingChange,
}: TranslationCustomizationProps) {
  const savedStyle = preferences.styleId;
  const savedGuidance = preferences.customGuidance ?? '';
  const [styleId, setStyleId] = useState<StyleChoice>(savedStyle);
  const [guidance, setGuidance] = useState(savedGuidance);
  const [saving, setSaving] = useState(false);
  const targetLanguage = preferences.targetLanguage;
  const selectedSample = styleId === 'custom' ? undefined : styleSample(targetLanguage, styleId);
  const bytes = utf8Bytes(guidance);
  const invalid = styleId === 'custom' && !isValidCustomGuidance(guidance);
  const dirty = styleId !== savedStyle || (styleId === 'custom' && guidance !== savedGuidance);
  const note = invalid
    ? text('styleNoteInvalid')
    : styleId === 'custom'
      ? text('styleNoteCustom')
      : selectedSample !== undefined
        ? text('styleNoteSample')
        : text('styleNoteUnavailable');
  const disabledForSave = disabled || saving || !dirty || invalid;

  useEffect(() => {
    onPendingChange?.(dirty);
  }, [dirty, onPendingChange]);

  async function submit(): Promise<void> {
    if (disabledForSave) return;
    setSaving(true);
    const ok = await save(
      {
        styleId,
        ...(styleId === 'custom' && { customGuidance: guidance }),
      },
      'styleSaved',
    );
    setSaving(false);
    if (ok) return;
  }

  function discard(): void {
    setStyleId(savedStyle);
    setGuidance(savedGuidance);
    requestAnimationFrame(() => {
      document.getElementById('style-option-' + savedStyle)?.focus();
    });
  }

  return (
    <SettingGroup id="translation-style-heading" title={text('customizationHeading')} icon="pen">
      <div className="styles" role="group" aria-label={text('translationStyle')}>
        {styleChoices.map((choice) => (
          <button
            key={choice}
            id={'style-option-' + choice}
            type="button"
            aria-pressed={styleId === choice}
            disabled={disabled || saving}
            onClick={() => setStyleId(choice)}
          >
            {text(styleLabels[choice])}
          </button>
        ))}
      </div>
      <div className="preview" hidden={selectedSample === undefined}>
        <div className="bubble">{sampleSource(targetLanguage)}</div>
        <span aria-hidden="true">→</span>
        <div
          id="style-preview-output"
          className="bubble preview-output"
          lang={targetLanguage ?? undefined}
        >
          {selectedSample ?? ''}
        </div>
      </div>
      <label className="custom-style" htmlFor="custom-style-guidance" hidden={styleId !== 'custom'}>
        {text('customGuidance')}
        <textarea
          id="custom-style-guidance"
          rows={3}
          placeholder={text('customGuidancePlaceholder')}
          value={guidance}
          disabled={disabled || saving}
          aria-invalid={invalid && bytes > 0 ? true : undefined}
          aria-describedby="custom-guidance-count"
          onChange={(event) => setGuidance(event.currentTarget.value)}
        />
        <small id="custom-guidance-count">
          {text('styleByteCount').replace('{bytes}', String(bytes))}
        </small>
      </label>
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
    </SettingGroup>
  );
}
