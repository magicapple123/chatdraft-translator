import { describe, expect, it, vi } from 'vitest';

import { noSiteGrants } from '../../src/dedicated-sites';
import {
  settingsPortName,
  settingsProtocolVersion,
  type SettingsPort,
  type SettingsRequest,
  type SettingsResponse,
} from '../../src/runtime/settings-protocol';
import { createSettingsWorker } from '../../src/runtime/settings-worker';
import { createTrustedStorage } from '../../src/runtime/trusted-storage';
import { SettingsStore } from '../../src/settings/settings-store';

const origin = 'chrome-extension://synthetic';
const pages = {
  extensionId: 'synthetic',
  origin,
  optionsUrl: origin + '/options.html',
  popupUrl: origin + '/popup.html',
};

function fakePort() {
  const messages = new Set<(message: unknown) => void>();
  const disconnects = new Set<() => void>();
  return {
    name: settingsPortName,
    sender: { id: pages.extensionId, url: pages.optionsUrl },
    onMessage: { addListener: (listener: (message: unknown) => void) => messages.add(listener) },
    onDisconnect: { addListener: (listener: () => void) => disconnects.add(listener) },
    postMessage: vi.fn<(message: SettingsRequest | SettingsResponse) => void>(),
    disconnect: vi.fn(() => disconnects.forEach((listener) => listener())),
    receive: (message: unknown) => messages.forEach((listener) => listener(message)),
  } satisfies SettingsPort & { receive(message: unknown): void };
}

const update = {
  version: settingsProtocolVersion,
  kind: 'settings.update',
  requestId: 'write',
  expectedRevision: 0,
  patch: {},
} as const;

function result(
  requestId: string,
  view: Extract<SettingsResponse, { kind: 'settings.result' }>['view'],
): Extract<SettingsResponse, { kind: 'settings.result' }> {
  return { version: settingsProtocolVersion, kind: 'settings.result', requestId, view };
}

describe('site grant gating', () => {
  it('refuses an ungranted Instagram enable, accepts the granted site, and reports both grants', async () => {
    const grants: Record<string, boolean> = { ...noSiteGrants, discord: true, instagram: false };
    let stored: Record<string, unknown> = {};
    const area = {
      setAccessLevel: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
      get: vi.fn(async () => structuredClone(stored)),
      set: vi.fn(async (items: Record<string, unknown>) => {
        stored = structuredClone(items);
      }),
    };
    const connect = createSettingsWorker(
      new SettingsStore(createTrustedStorage(area)),
      pages,
      undefined,
      async (site) => grants[site] === true,
    );
    const port = fakePort();
    connect(port);
    port.receive({
      ...update,
      requestId: 'instagram-denied',
      patch: { instagramEnabled: true },
    });
    await vi.waitFor(() => {
      expect(port.postMessage).toHaveBeenLastCalledWith(
        result('instagram-denied', { state: 'error', code: 'SETTINGS_UNAVAILABLE' }),
      );
    });
    expect(area.set).not.toHaveBeenCalled();

    port.receive({ ...update, requestId: 'discord-granted', patch: { discordEnabled: true } });
    await vi.waitFor(() => {
      const last = port.postMessage.mock.calls.at(-1)?.[0];
      expect(last).toMatchObject({
        kind: 'settings.result',
        requestId: 'discord-granted',
        view: {
          state: 'ready',
          revision: 1,
          translation: {
            preferences: { discordEnabled: true, instagramEnabled: false },
            siteGrants: { discord: true, instagram: false },
          },
        },
      });
    });

    grants.instagram = true;
    port.receive({
      ...update,
      requestId: 'instagram-granted',
      expectedRevision: 1,
      patch: { instagramEnabled: true },
    });
    await vi.waitFor(() => {
      const last = port.postMessage.mock.calls.at(-1)?.[0];
      expect(last).toMatchObject({
        kind: 'settings.result',
        requestId: 'instagram-granted',
        view: {
          state: 'ready',
          revision: 2,
          translation: {
            preferences: { discordEnabled: true, instagramEnabled: true },
            siteGrants: { discord: true, instagram: true },
          },
        },
      });
    });
  });
});
