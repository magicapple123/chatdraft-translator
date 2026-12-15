import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';

import type { MessageKey } from '../i18n/en';
import { localeLabelKeys } from '../i18n/messages';
import type { SettingsClient } from '../runtime/settings-client';
import type { ReadShortcutAssignments } from '../runtime/shortcut-assignments';
import type { SettingsView } from '../runtime/settings-protocol';
import { isUiLocale, uiLocales } from '../settings/preferences';
import { ContextSettings } from './ContextSettings';
import { ProviderSettings } from './ProviderSettings';
import { SettingsFeedback } from './settings/SettingsFeedback';
import { SettingGroup, SettingRow } from './settings/settings-controls';
import { SettingsShell } from './settings/SettingsShell';
import type { SettingsCategory } from './settings/SettingsNav';
import { SetupGuidance } from './SetupGuidance';
import { ShortcutSettings } from './ShortcutSettings';
import { SitesSettings } from './SitesSettings';
import { TranslationCustomization } from './TranslationCustomization';
import { TranslationSettings } from './TranslationSettings';
import { settingsErrorKeys, useSettings } from './use-settings';

export function Options({
  client,
  readAssignments,
}: {
  client: SettingsClient;
  readAssignments: ReadShortcutAssignments;
}) {
  const { locale, view, text } = useSettings(client, 'settingsDocumentTitle');
  const [active, setActive] = useState<SettingsCategory>('language');
  const [pending, setPending] = useState<Partial<Record<SettingsCategory, boolean>>>({});
  const [toast, setToast] = useState<{ id: number; message: MessageKey }>();
  const [localError, setLocalError] = useState<MessageKey>();
  const [saving, setSaving] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string; nonce: number }>();
  const writePending = useRef(false);
  const nextToastId = useRef(0);
  const readyRevision = view?.state === 'ready' ? view.revision : 0;
  const translation = view?.state === 'ready' ? view.translation : undefined;
  const ready = translation !== undefined;
  const contextSiteTarget =
    translation?.preferences.instagramEnabled && !translation.preferences.discordEnabled
      ? 'instagram-access'
      : 'discord-access';
  const viewErrorKey = view?.state === 'error' ? settingsErrorKeys[view.code] : undefined;
  const errorKey = localError ?? viewErrorKey;
  const needsReload = viewErrorKey !== undefined || localError === 'settingsWriteUnconfirmed';
  const disabled = saving || needsReload;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? undefined : current));
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!focusRequest) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(focusRequest.id);
      if (target instanceof HTMLElement) target.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [active, focusRequest, ready]);

  const navigate = useCallback((category: SettingsCategory): void => {
    setActive(category);
    window.scrollTo(0, 0);
  }, []);

  const navigateAndFocus = useCallback((category: SettingsCategory, targetId: string): void => {
    setActive(category);
    window.scrollTo(0, 0);
    setFocusRequest({ id: targetId, nonce: Date.now() });
  }, []);

  const markLanguagePending = useCallback((dirty: boolean): void => {
    setPending((previous) =>
      previous.language === dirty ? previous : { ...previous, language: dirty },
    );
  }, []);

  const markExperimentsPending = useCallback((dirty: boolean): void => {
    setPending((previous) =>
      previous.experiments === dirty ? previous : { ...previous, experiments: dirty },
    );
  }, []);

  async function save(
    operation: () => Promise<SettingsView>,
    confirmation: MessageKey = 'settingsSaved',
  ): Promise<boolean> {
    if (writePending.current || needsReload || view?.state !== 'ready') return false;
    writePending.current = true;
    setSaving(true);
    setToast(undefined);
    setLocalError(undefined);
    const result = await operation();
    writePending.current = false;
    setSaving(false);
    if (result.state === 'ready') {
      setLocalError(undefined);
      setToast({ id: ++nextToastId.current, message: confirmation });
      return true;
    }
    setLocalError(settingsErrorKeys[result.code]);
    if (result.code === 'SETTINGS_CONFLICT') void client.getSettings();
    return false;
  }

  async function reload(): Promise<void> {
    setLocalError(undefined);
    setToast(undefined);
    const result = await client.getSettings();
    if (result.state === 'error') setLocalError(settingsErrorKeys[result.code]);
  }

  async function changeLanguage(event: ChangeEvent<HTMLSelectElement>): Promise<void> {
    const nextLocale = event.currentTarget.value;
    if (view?.state !== 'ready' || !isUiLocale(nextLocale)) return;
    await save(() => client.updateLocale(nextLocale, view.revision), 'languageSaved');
  }

  const errorText = errorKey ? text(errorKey) : undefined;
  const dialogError = errorText;
  const toastText = toast ? text(toast.message) : undefined;

  return (
    <SettingsShell active={active} pending={ready ? pending : {}} text={text} onSelect={navigate}>
      <SettingsFeedback
        toast={toastText}
        error={errorText}
        reloadLabel={text('reloadSettings')}
        onReload={needsReload ? () => void reload() : undefined}
      />
      {!view && (
        <p className="setting-note settings-loading" role="status">
          {text('loadingSettings')}
        </p>
      )}
      {view?.state === 'error' && active === 'language' && (
        <DisplayLanguageSetting
          locale={locale}
          text={text}
          disabled
          onChange={(event) => void changeLanguage(event)}
        />
      )}
      {translation && (
        <>
          <SetupGuidance
            settings={translation}
            disabled={disabled}
            text={text}
            onNavigate={navigateAndFocus}
          />
          <section
            id="settings-panel-language"
            aria-labelledby="settings-page-title"
            hidden={active !== 'language'}
          >
            <TranslationSettings
              preferences={translation.preferences}
              locale={locale}
              disabled={disabled}
              text={text}
              save={(patch) => save(() => client.updatePreferences(patch, readyRevision))}
            />
            <TranslationCustomization
              preferences={translation.preferences}
              disabled={disabled}
              text={text}
              save={(patch, confirmation) =>
                save(() => client.updatePreferences(patch, readyRevision), confirmation)
              }
              onPendingChange={markLanguagePending}
            />
            <DisplayLanguageSetting
              locale={locale}
              text={text}
              disabled={needsReload}
              busy={saving}
              onChange={(event) => void changeLanguage(event)}
            />
          </section>
          <section
            id="settings-panel-sites"
            aria-labelledby="settings-page-title"
            hidden={active !== 'sites'}
          >
            <SitesSettings
              preferences={translation.preferences}
              discordGranted={translation.siteGrants?.discord === true}
              instagramGranted={translation.siteGrants?.instagram === true}
              disabled={disabled}
              text={text}
              save={(patch) => save(() => client.updatePreferences(patch, readyRevision))}
            />
          </section>
          <section
            id="settings-panel-providers"
            aria-labelledby="settings-page-title"
            hidden={active !== 'providers'}
          >
            <ProviderSettings
              settings={translation}
              revision={readyRevision}
              disabled={disabled}
              text={text}
              error={dialogError}
              save={(change, revision) => save(() => client.updateProvider(change, revision))}
              acknowledge={(disclosure, revision) =>
                save(() => client.acknowledgeProvider(disclosure, revision))
              }
              startTest={(providerId, providerRevision) =>
                client.startProviderTest(providerId, providerRevision)
              }
            />
          </section>
          <section
            id="settings-panel-shortcuts"
            aria-labelledby="settings-page-title"
            hidden={active !== 'shortcuts'}
          >
            <ShortcutSettings
              readAssignments={readAssignments}
              preferences={translation.preferences}
              disabled={disabled}
              text={text}
              error={dialogError}
              save={(patch) => save(() => client.updatePreferences(patch, readyRevision))}
            />
          </section>
          <section
            id="settings-panel-experiments"
            aria-labelledby="settings-page-title"
            hidden={active !== 'experiments'}
          >
            <ContextSettings
              preferences={translation.preferences}
              discordGranted={translation.siteGrants?.discord === true}
              instagramGranted={translation.siteGrants?.instagram === true}
              disabled={disabled}
              text={text}
              save={(patch, confirmation) =>
                save(() => client.updatePreferences(patch, readyRevision), confirmation)
              }
              onOpenSites={() => navigateAndFocus('sites', contextSiteTarget)}
              onPendingChange={markExperimentsPending}
            />
          </section>
        </>
      )}
    </SettingsShell>
  );
}

function DisplayLanguageSetting({
  locale,
  text,
  disabled,
  busy = false,
  onChange,
}: {
  locale: string;
  text(key: MessageKey): string;
  disabled: boolean;
  busy?: boolean;
  onChange(event: ChangeEvent<HTMLSelectElement>): void;
}) {
  return (
    <SettingGroup id="interface-heading" title={text('interfaceHeading')} icon="grid">
      <SettingRow
        htmlFor="display-language"
        label={text('languageLabel')}
        control={
          <select
            id="display-language"
            value={locale}
            disabled={disabled}
            aria-disabled={busy || undefined}
            onChange={onChange}
          >
            {uiLocales.map((value) => (
              <option key={value} value={value} lang={value}>
                {text(localeLabelKeys[value])}
              </option>
            ))}
          </select>
        }
      />
    </SettingGroup>
  );
}
