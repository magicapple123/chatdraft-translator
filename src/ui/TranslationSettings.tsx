import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import type { UiLocale } from '../settings/preferences';
import type { PreferencesPatch } from '../settings/translation-preferences';
import { SettingGroup, SettingRow, SettingsSwitch } from './settings/settings-controls';

const supportedTargets = [
  'ar',
  'bg',
  'bn',
  'cs',
  'da',
  'de',
  'el',
  'en',
  'es',
  'fa',
  'fi',
  'fil',
  'fr',
  'he',
  'hi',
  'hr',
  'hu',
  'id',
  'it',
  'ja',
  'ko',
  'ms',
  'nl',
  'no',
  'pl',
  'pt',
  'pt-BR',
  'ro',
  'ru',
  'sk',
  'sv',
  'ta',
  'th',
  'tr',
  'uk',
  'ur',
  'vi',
  'zh-CN',
  'zh-TW',
];

interface TranslationSettingsProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly locale: UiLocale;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch): Promise<boolean>;
}

export function TranslationSettings({
  preferences,
  locale,
  disabled,
  text,
  save,
}: TranslationSettingsProps) {
  const { targetLanguage, mode, selectionTranslation } = preferences;
  const names = new Intl.DisplayNames([locale], { type: 'language' });
  const targets = [
    ...new Set(targetLanguage ? [...supportedTargets, targetLanguage] : supportedTargets),
  ]
    .map((value) => ({ value, label: names.of(value) ?? value }))
    .sort((first, second) => first.label.localeCompare(second.label, locale));

  return (
    <SettingGroup
      id="translation-preferences-heading"
      title={text('translationPreferencesHeading')}
      icon="lang"
    >
      <SettingRow
        htmlFor="target-language"
        label={text('targetLanguage')}
        control={
          <select
            id="target-language"
            value={targetLanguage ?? ''}
            disabled={disabled}
            onChange={(event) => {
              if (event.currentTarget.value)
                void save({ targetLanguage: event.currentTarget.value });
            }}
          >
            <option value="" disabled>
              {text('chooseTargetLanguage')}
            </option>
            {targets.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        }
      />
      <SettingRow
        htmlFor="translation-mode"
        label={text('translationMode')}
        description={
          <span id="translation-mode-description">
            {text(mode === 'preview-before-replace' ? 'modePreviewNote' : 'modeInstantNote')}
          </span>
        }
        control={
          <select
            id="translation-mode"
            value={mode}
            aria-describedby="translation-mode-description"
            disabled={disabled}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'instant-replace' || value === 'preview-before-replace') {
                void save({ mode: value });
              }
            }}
          >
            <option value="instant-replace">{text('instantReplace')}</option>
            <option value="preview-before-replace">{text('previewBeforeReplace')}</option>
          </select>
        }
      />
      <SettingRow
        htmlFor="selection-translation"
        label={text('selectionTranslation')}
        description={
          <span id="selection-description">
            {text(selectionTranslation ? 'selectionOnNote' : 'selectionOffNote')}
          </span>
        }
        control={
          <SettingsSwitch
            id="selection-translation"
            checked={selectionTranslation}
            aria-describedby="selection-description"
            disabled={disabled}
            onChange={(event) => void save({ selectionTranslation: event.currentTarget.checked })}
          />
        }
      />
    </SettingGroup>
  );
}
