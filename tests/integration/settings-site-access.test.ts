import { describe, expect, it, vi } from 'vitest';

import { noSiteGrants, type DedicatedSiteId } from '../../src/dedicated-sites';
import { SettingsClient } from '../../src/runtime/settings-client';
import {
  settingsPortName,
  settingsProtocolVersion,
  type SettingsPort,
  type SettingsView,
} from '../../src/runtime/settings-protocol';
import { defaultTranslationPreferences } from '../../src/settings/translation-preferences';

function readyView(
  siteGrants: Partial<Record<DedicatedSiteId, boolean>>,
  revision = 4,
): SettingsView {
  const { uiLocale, ...preferences } = defaultTranslationPreferences;
  return {
    state: 'ready',
    revision,
    uiLocale,
    translation: {
      preferences: { ...preferences, discordEnabled: true, instagramEnabled: true },
      providers: [],
      defaultProviderId: null,
      providerAccesses: {},
      siteGrants: { ...noSiteGrants, ...siteGrants },
    },
  };
}

describe('site access status in Settings', () => {
  it('publishes Discord and Instagram grant and revocation without a settings revision change', () => {
    const listeners = new Set<(message: unknown) => void>();
    const port: SettingsPort = {
      name: settingsPortName,
      onMessage: { addListener: (listener) => listeners.add(listener) },
      onDisconnect: { addListener() {} },
      postMessage: vi.fn(),
      disconnect: vi.fn(),
    };
    const client = new SettingsClient(() => port);
    const onView = vi.fn();
    const unsubscribe = client.subscribe(onView);
    void client.getSettings();

    function deliver(view: SettingsView): void {
      for (const listener of listeners) {
        listener({ version: settingsProtocolVersion, kind: 'settings.changed', view });
      }
    }

    try {
      const ungranted = readyView({ discord: false, instagram: false });
      const discordOnly = readyView({ discord: true, instagram: false });
      const both = readyView({ discord: true, instagram: true });
      const revoked = readyView({ discord: false, instagram: false });
      deliver(ungranted);
      deliver(discordOnly);
      deliver(discordOnly);
      deliver(both);
      deliver(both);
      deliver(revoked);
      deliver(readyView({ discord: true, instagram: true }, 3));

      expect(onView.mock.calls).toEqual([[ungranted], [discordOnly], [both], [revoked]]);
    } finally {
      unsubscribe();
      client.close();
    }
  });
});
