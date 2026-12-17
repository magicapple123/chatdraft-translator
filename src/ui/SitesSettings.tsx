import { dedicatedSiteDefinitions, dedicatedSiteIds } from '../dedicated-sites';
import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import type { PreferencesPatch } from '../settings/translation-preferences';
import { SiteAccess } from './SiteAccess';
import { contextStatus } from './settings/context-status';
import { SettingRow, SettingsSwitch } from './settings/settings-controls';
import { SettingsIcon } from './settings/settings-icons';
import { siteCopyKeys } from './sites-copy';

type SiteGrants = NonNullable<TranslationSettingsView['siteGrants']>;

interface SitesSettingsProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly siteGrants: SiteGrants;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch): Promise<boolean>;
}

export function SitesSettings({
  preferences,
  siteGrants,
  disabled,
  text,
  save,
}: SitesSettingsProps) {
  const status = contextStatus({ preferences, siteGrants }, text);
  const enabledSites = dedicatedSiteIds.filter(
    (site) => preferences[dedicatedSiteDefinitions[site].preferenceKey],
  );
  const missingGrant = enabledSites.filter((site) => !siteGrants[site]);
  const onlyEnabled = enabledSites.length === 1 ? enabledSites[0] : undefined;
  const onlyMissing = missingGrant[0];
  const siteNote = preferences.universalMode
    ? text('siteNoteUniversal')
    : enabledSites.length === 0
      ? text('siteNoteDisabled')
      : onlyMissing !== undefined
        ? text(siteCopyKeys[onlyMissing].grantMissing)
        : onlyEnabled !== undefined
          ? text(siteCopyKeys[onlyEnabled].siteNote)
          : text('siteNoteMultiple');

  return (
    <div className="sites-settings">
      {dedicatedSiteIds.map((site) => {
        const preferenceKey = dedicatedSiteDefinitions[site].preferenceKey;
        const enabled = preferences[preferenceKey];
        const granted = siteGrants[site] === true;
        const copy = siteCopyKeys[site];
        const description = !enabled
          ? text(copy.description)
          : granted
            ? text(copy.scopeNote) + ' ' + status.text
            : text(copy.grantMissing);
        return (
          <SiteAccess
            key={site}
            site={site}
            heading={text(copy.heading)}
            description={description}
            enabled={enabled}
            granted={granted}
            disabled={disabled}
            deniedText={text(copy.grantDenied)}
            restoreText={text(copy.restoreGrant)}
            save={(next) => save({ [preferenceKey]: next } as PreferencesPatch)}
          />
        );
      })}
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
