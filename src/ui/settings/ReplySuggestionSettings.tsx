import { useState } from 'react';

import type { MessageKey } from '../../i18n/en';
import type { TranslationSettingsView } from '../../runtime/settings-protocol';
import type { PreferencesPatch } from '../../settings/translation-preferences';
import { SiteSupport } from '../site-mark';
import { contextStatus } from './context-status';
import { SettingGroup, SettingRow, SettingsSwitch } from './settings-controls';

interface ReplySuggestionSettingsProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly discordGranted: boolean;
  readonly instagramGranted: boolean;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch, confirmation?: MessageKey): Promise<boolean>;
}

export function ReplySuggestionSettings({
  preferences,
  discordGranted,
  instagramGranted,
  disabled,
  text,
  save,
}: ReplySuggestionSettingsProps) {
  const [saving, setSaving] = useState(false);
  const enabled = preferences.replySuggestionsEnabled;
  const mode = preferences.replySuggestionMode;
  const status = contextStatus({ preferences, discordGranted, instagramGranted }, text);
  const available = status.contextActive;
  const blocked = disabled || saving || !available;

  async function toggle(next: boolean): Promise<void> {
    if (blocked) return;
    setSaving(true);
    await save({ replySuggestionsEnabled: next });
    setSaving(false);
  }

  async function changeMode(next: string): Promise<void> {
    if (blocked || (next !== 'choose-candidates' && next !== 'direct-replace')) return;
    setSaving(true);
    await save({ replySuggestionMode: next });
    setSaving(false);
  }

  return (
    <SettingGroup
      id="reply-suggestions-heading"
      title={text('replySuggestionsHeading')}
      icon="chat"
      badge={text('experimentalBadge')}
    >
      <SettingRow
        htmlFor="reply-suggestions-enabled"
        label={text('replySuggestionsToggle')}
        description={
          <span id="reply-suggestions-description">
            <span>{text('replySuggestionsDescription')}</span>
            <SiteSupport text={text} />
          </span>
        }
        control={
          <SettingsSwitch
            id="reply-suggestions-enabled"
            checked={enabled}
            aria-describedby="reply-suggestions-description"
            disabled={blocked}
            onChange={(event) => void toggle(event.currentTarget.checked)}
          />
        }
      />
      {!available && (
        <p id="reply-suggestions-unavailable" className="setting-note" role="status">
          {text('replySuggestionsNeedsContext')}
        </p>
      )}
      <SettingRow
        htmlFor="reply-suggestion-mode"
        label={text('replySuggestionMode')}
        description={
          <span id="reply-suggestion-mode-description">
            {text(
              mode === 'direct-replace'
                ? 'replySuggestionModeDirectNote'
                : 'replySuggestionModeCandidatesNote',
            )}
          </span>
        }
        control={
          <select
            id="reply-suggestion-mode"
            value={mode}
            aria-describedby="reply-suggestion-mode-description"
            disabled={blocked || !enabled}
            onChange={(event) => void changeMode(event.currentTarget.value)}
          >
            <option value="choose-candidates">{text('replySuggestionModeCandidates')}</option>
            <option value="direct-replace">{text('replySuggestionModeDirect')}</option>
          </select>
        }
      />
      <p className="note divide">{text('replySuggestionsNote')}</p>
    </SettingGroup>
  );
}
