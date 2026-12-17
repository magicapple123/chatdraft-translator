import type { MessageKey } from '../i18n/en';
import { styleChoices, styleLabels, type StyleChoice } from './settings/style-choices';
import type { ResolvedStyleSample } from './settings/style-samples';

interface PopupStyleSectionProps {
  readonly choice: StyleChoice;
  readonly customStyles: readonly { readonly id: string; readonly name: string | null }[];
  readonly selectedCustomId: string;
  readonly targetLanguage: string | null;
  readonly builtInChoice: string | undefined;
  readonly resolvedSample: ResolvedStyleSample;
  readonly styleDirty: boolean;
  readonly saving: boolean;
  text(key: MessageKey): string;
  onChoose(label: StyleChoice): void;
  onChooseCustom(id: string): void;
  onSave(): void;
  onDiscard(): void;
  onCreateCustom(): void;
}

export function PopupStyleSection({
  choice,
  customStyles,
  selectedCustomId,
  targetLanguage,
  builtInChoice,
  resolvedSample,
  styleDirty,
  saving,
  text,
  onChoose,
  onChooseCustom,
  onSave,
  onDiscard,
  onCreateCustom,
}: PopupStyleSectionProps) {
  return (
    <section className="popup-section">
      <h2>{text('translationStyle')}</h2>
      <div className="styles popup-styles" role="group" aria-label={text('translationStyle')}>
        {styleChoices.map((label) => (
          <button
            key={label}
            id={'popup-style-option-' + label}
            type="button"
            aria-pressed={choice === label}
            disabled={saving}
            onClick={() => onChoose(label)}
          >
            {text(styleLabels[label])}
          </button>
        ))}
      </div>
      {choice === 'custom' && (
        <div className="popup-custom-style">
          {customStyles.length === 0 ? (
            <p className="custom-style-empty">{text('popupNoCustomStyles')}</p>
          ) : (
            <select
              id="popup-custom-style"
              aria-label={text('popupChooseCustomStyle')}
              value={selectedCustomId}
              disabled={saving}
              onChange={(event) => onChooseCustom(event.currentTarget.value)}
            >
              {!selectedCustomId && (
                <option value="" disabled>
                  {text('popupChooseCustomStyle')}
                </option>
              )}
              {customStyles.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.name ?? text('customStyleUntitled')}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="link-button" onClick={onCreateCustom}>
            {text('customStyleCreate')}
          </button>
        </div>
      )}
      <div className="preview popup-preview" hidden={builtInChoice === undefined}>
        <div className="bubble" lang={resolvedSample.language} dir="auto">
          {resolvedSample.text}
        </div>
        <span aria-hidden="true">→</span>
        <div className="bubble preview-output" lang={targetLanguage ?? undefined} dir="auto">
          {builtInChoice ?? ''}
        </div>
      </div>
      <small id="popup-style-note" className="popup-note">
        {builtInChoice !== undefined && resolvedSample.sameLanguage
          ? text('styleNoteSameLanguage')
          : builtInChoice !== undefined
            ? text('styleNoteSample')
            : choice === 'custom'
              ? text('styleNoteCustom')
              : text('styleNoteUnavailable')}
      </small>
      {styleDirty && (
        <div className="popup-style-actions">
          <button type="button" disabled={saving} onClick={onDiscard}>
            {text('discardChanges')}
          </button>
          <button type="button" className="primary-button" disabled={saving} onClick={onSave}>
            {text('saveCustomization')}
          </button>
        </div>
      )}
    </section>
  );
}
