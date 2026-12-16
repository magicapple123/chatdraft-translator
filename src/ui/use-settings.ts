import { useEffect, useState } from 'react';

import type { MessageKey } from '../i18n/en';
import { renderMessage } from '../i18n/messages';
import type { SettingsClient } from '../runtime/settings-client';
import type { SettingsErrorCode, SettingsView } from '../runtime/settings-protocol';
import { defaultPreferences } from '../settings/preferences';

export const settingsErrorKeys = {
  SETTINGS_UNAVAILABLE: 'settingsUnavailable',
  SETTINGS_RECOVERY_REQUIRED: 'settingsRecoveryRequired',
  SETTINGS_CONFLICT: 'settingsConflict',
  SETTINGS_WRITE_UNCONFIRMED: 'settingsWriteUnconfirmed',
} as const satisfies Record<SettingsErrorCode, MessageKey>;

export function useSettings<View extends SettingsView = SettingsView>(
  client: SettingsClient,
  title: MessageKey,
) {
  const [state, setState] = useState<{
    view?: View;
    locale: typeof defaultPreferences.uiLocale;
  }>({
    locale: defaultPreferences.uiLocale,
  });

  useEffect(() => {
    const unsubscribe = client.subscribe((view) => {
      setState((previous) => ({
        view: view as View,
        locale: view.state === 'ready' ? view.uiLocale : previous.locale,
      }));
    });

    function refreshIfDisconnected(): void {
      if (document.visibilityState === 'visible' && !client.isConnected()) {
        void client.getSettings();
      }
    }

    window.addEventListener('focus', refreshIfDisconnected);
    document.addEventListener('visibilitychange', refreshIfDisconnected);
    void client.getSettings();

    return () => {
      unsubscribe();
      client.close();
      window.removeEventListener('focus', refreshIfDisconnected);
      document.removeEventListener('visibilitychange', refreshIfDisconnected);
    };
  }, [client]);

  const { locale, view } = state;
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = renderMessage(locale, title);
  }, [locale, title]);

  return { locale, view, text: (key: MessageKey) => renderMessage(locale, key) };
}
