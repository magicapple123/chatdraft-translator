import { useState } from 'react';

import { dedicatedSiteDefinitions, dedicatedSiteIds } from '../../dedicated-sites';
import type { MessageKey } from '../../i18n/en';
import type { TranslationSettingsView } from '../../runtime/settings-protocol';
import type { PreferencesPatch } from '../../settings/translation-preferences';
import { SettingGroup, SettingRow, SettingsSwitch } from './settings-controls';

interface EmojiFinderSettingsProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly siteGrants: NonNullable<TranslationSettingsView['siteGrants']>;
  readonly hasProvider: boolean;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch, confirmation?: MessageKey): Promise<boolean>;
}

export function EmojiFinderSettings({
  preferences,
  siteGrants,
  hasProvider,
  disabled,
  text,
  save,
}: EmojiFinderSettingsProps) {
  const [saving, setSaving] = useState(false);
  const enabled = preferences.emojiFinderEnabled;
  const hasSite = dedicatedSiteIds.some(
    (site) =>
      preferences[dedicatedSiteDefinitions[site].preferenceKey] && siteGrants[site] === true,
  );
  const ready =
    preferences.targetLanguage !== null && hasProvider && (preferences.universalMode || hasSite);
  const blocked = disabled || saving || !ready;

  async function toggle(next: boolean): Promise<void> {
    if (blocked) return;
    setSaving(true);
    await save({ emojiFinderEnabled: next });
    setSaving(false);
  }

  return (
    <SettingGroup
      id="emoji-finder-heading"
      title={text('emojiHeading')}
      icon="emoji"
      badge={text('experimentalBadge')}
    >
      <SettingRow
        htmlFor="emoji-finder-enabled"
        label={text('emojiToggle')}
        description={<span id="emoji-finder-description">{text('emojiDescription')}</span>}
        control={
          <SettingsSwitch
            id="emoji-finder-enabled"
            checked={enabled}
            aria-describedby="emoji-finder-description"
            disabled={blocked}
            onChange={(event) => void toggle(event.currentTarget.checked)}
          />
        }
      />
      {!ready && (
        <p id="emoji-finder-unavailable" className="setting-note" role="status">
          {text('emojiNeedsSetup')}
        </p>
      )}
    </SettingGroup>
  );
}
