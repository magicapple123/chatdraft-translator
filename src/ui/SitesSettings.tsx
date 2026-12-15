import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import type { PreferencesPatch } from '../settings/translation-preferences';
import { SiteAccess } from './SiteAccess';
import { contextStatus } from './settings/context-status';
import { SettingRow, SettingsSwitch } from './settings/settings-controls';
import { SettingsIcon } from './settings/settings-icons';

interface SitesSettingsProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly discordGranted: boolean;
  readonly instagramGranted: boolean;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch): Promise<boolean>;
}

export function SitesSettings({
  preferences,
  discordGranted,
  instagramGranted,
  disabled,
  text,
  save,
}: SitesSettingsProps) {
  const status = contextStatus({ preferences, discordGranted, instagramGranted }, text);
  const discordDescription = preferences.discordEnabled
    ? discordGranted
      ? text('serverChannelsOnly') + ' ' + status.text
      : text('discordGrantMissing')
    : text('discordDescription');
  const instagramDescription = preferences.instagramEnabled
    ? instagramGranted
      ? text('directMessagesOnly') + ' ' + status.text
      : text('instagramGrantMissing')
    : text('instagramDescription');
  const bothEnabled = preferences.discordEnabled && preferences.instagramEnabled;
  const siteNote = preferences.universalMode
    ? text('siteNoteUniversal')
    : bothEnabled
      ? text('siteNoteMultiple')
      : preferences.discordEnabled
        ? discordGranted
          ? text('siteNoteDiscord')
          : text('discordGrantMissing')
        : preferences.instagramEnabled
          ? instagramGranted
            ? text('siteNoteInstagram')
            : text('instagramGrantMissing')
          : text('siteNoteDisabled');

  return (
    <div className="sites-settings">
      <SiteAccess
        site="discord"
        heading={text('discordHeading')}
        description={discordDescription}
        enabled={preferences.discordEnabled}
        granted={discordGranted}
        disabled={disabled}
        deniedText={text('discordGrantDenied')}
        restoreText={text('discordRestoreGrant')}
        save={(enabled) => save({ discordEnabled: enabled })}
      />
      <SiteAccess
        site="instagram"
        heading={text('instagramHeading')}
        description={instagramDescription}
        enabled={preferences.instagramEnabled}
        granted={instagramGranted}
        disabled={disabled}
        deniedText={text('instagramGrantDenied')}
        restoreText={text('instagramRestoreGrant')}
        save={(enabled) => save({ instagramEnabled: enabled })}
      />
      <SettingRow
        htmlFor="universal-mode"
        leading={
          <span className="tile">
            <SettingsIcon name="world" />
          </span>
        }
        label={text('universalMode')}
        description={<span id="universal-description">{text('universalDescription')}</span>}
        control={
          <SettingsSwitch
            id="universal-mode"
            checked={preferences.universalMode}
            aria-describedby="universal-description"
            disabled={disabled}
            onChange={(event) => void save({ universalMode: event.currentTarget.checked })}
          />
        }
      />
      <div className="note divide">
        <SettingsIcon name="shield" />
        <span id="site-note">{siteNote}</span>
      </div>
    </div>
  );
}
