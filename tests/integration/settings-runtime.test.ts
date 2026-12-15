import { describe, expect, it, vi } from 'vitest';

import { SettingsClient } from '../../src/runtime/settings-client';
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

function fakePort(
  sender: SettingsPort['sender'] = { id: pages.extensionId, url: pages.optionsUrl },
) {
  const messages = new Set<(message: unknown) => void>();
  const disconnects = new Set<() => void>();
  return {
    name: settingsPortName,
    sender,
    onMessage: { addListener: (listener: (message: unknown) => void) => messages.add(listener) },
    onDisconnect: { addListener: (listener: () => void) => disconnects.add(listener) },
    postMessage: vi.fn<(message: SettingsRequest | SettingsResponse) => void>(),
    disconnect: vi.fn(() => disconnects.forEach((listener) => listener())),
    receive: (message: unknown) => messages.forEach((listener) => listener(message)),
  } satisfies SettingsPort & { receive(message: unknown): void };
}

function setupWorker() {
  let stored: Record<string, unknown> = {};
  const area = {
    setAccessLevel: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    get: vi.fn(async () => structuredClone(stored)),
    set: vi.fn(async (items: Record<string, unknown>) => {
      stored = structuredClone(items);
    }),
  };
  const connect = createSettingsWorker(new SettingsStore(createTrustedStorage(area)), pages);
  return { area, connect };
}

const get = { version: settingsProtocolVersion, kind: 'settings.get', requestId: 'read' } as const;
const update = {
  version: settingsProtocolVersion,
  kind: 'settings.update',
  requestId: 'write',
  expectedRevision: 0,
  patch: { uiLocale: 'zh-CN' },
} as const;

const ready = (revision: number, uiLocale: 'en' | 'zh-CN') =>
  ({ state: 'ready', uiLocale, revision }) as const;

function result(
  requestId: string,
  view: Extract<SettingsResponse, { kind: 'settings.result' }>['view'],
): Extract<SettingsResponse, { kind: 'settings.result' }> {
  return { version: settingsProtocolVersion, kind: 'settings.result', requestId, view };
}

describe('trusted worker settings route', () => {
  it.each([
    { id: 'wrong', url: pages.optionsUrl },
    { id: pages.extensionId, url: 'https://example.test/options.html' },
    { id: pages.extensionId, url: pages.optionsUrl + '?spoof' },
    { id: pages.extensionId, url: pages.optionsUrl, origin: 'https://example.test' },
    { id: pages.extensionId, url: pages.optionsUrl, frameId: 2 },
    { id: pages.extensionId, url: pages.optionsUrl, documentLifecycle: 'prerender' },
  ])('refuses unexpected sender metadata before reading storage', (sender) => {
    const { area, connect } = setupWorker();
    const port = fakePort(sender);
    connect(port);
    port.receive(get);
    expect(port.disconnect).toHaveBeenCalledOnce();
    expect(port.postMessage).not.toHaveBeenCalled();
    expect(area.get).not.toHaveBeenCalled();
    expect(area.set).not.toHaveBeenCalled();
  });

  it.each([
    { ...get, version: 2 },
    { ...get, requestId: ' '.repeat(65) },
    { ...update, patch: { ...update.patch, universalMode: 'true' } },
    { ...update, expectedRevision: -1 },
    { ...get, kind: 'settings.anything' },
  ])('refuses malformed or out-of-scope traffic before touching settings', (request) => {
    const { area, connect } = setupWorker();
    const port = fakePort();
    connect(port);
    port.receive(request);
    expect(port.disconnect).toHaveBeenCalledOnce();
    expect(area.get).not.toHaveBeenCalled();
    expect(area.set).not.toHaveBeenCalled();
  });

  it.each([
    update,
    {
      ...get,
      kind: 'settings.provider.acknowledge',
      expectedRevision: 0,
      disclosure: {
        providerId: '9801f131-1004-4be5-8c9e-5237e2ef0ff4',
        providerRevision: 1,
        endpoint: 'https://example.test/v1/chat/completions',
      },
    },
  ])('disallows a valid write from the read-only popup', (request) => {
    const { area, connect } = setupWorker();
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl });
    connect(popup);
    popup.receive(request);
    expect(popup.disconnect).toHaveBeenCalledOnce();
    expect(area.get).not.toHaveBeenCalled();
    expect(area.set).not.toHaveBeenCalled();
  });

  it('waits for access protection and fails closed if the boundary cannot initialize', async () => {
    const read = vi.fn(async () => ({}));
    const write = vi.fn(async () => {});
    const gate = Promise.withResolvers<undefined>();
    const restrict = vi.fn(() => gate.promise);
    const storage = createTrustedStorage({ setAccessLevel: restrict, get: read, set: write });
    const connect = createSettingsWorker(new SettingsStore(storage), pages);
    const port = fakePort();
    connect(port);
    port.receive(get);
    await Promise.resolve();
    expect(read).not.toHaveBeenCalled();
    expect(restrict).toHaveBeenCalledExactlyOnceWith({ accessLevel: 'TRUSTED_CONTEXTS' });

    gate.reject(new Error('private internal failure'));
    await vi.waitFor(() => {
      expect(port.postMessage).toHaveBeenCalledExactlyOnceWith(
        result('read', { state: 'error', code: 'SETTINGS_UNAVAILABLE' }),
      );
    });
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it('publishes a verified redacted update to connected pages, excluding closed ones', async () => {
    const { area, connect } = setupWorker();
    const options = fakePort();
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl, origin });
    const closed = fakePort();
    for (const port of [options, popup, closed]) connect(port);
    closed.disconnect();
    options.receive(update);

    const confirmed = ready(1, 'zh-CN');
    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenLastCalledWith(
        result('write', {
          ...confirmed,
          translation: {
            preferences: {
              universalMode: false,
              discordEnabled: false,
              instagramEnabled: false,
              targetLanguage: null,
              mode: 'instant-replace',
              styleId: 'natural',
              customGuidance: null,
              contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
              translatePageShortcut: null,
              undoPageShortcut: null,
              selectionTranslation: false,
              experimentalContextEnabled: false,
            },
            providers: [],
            defaultProviderId: null,
          },
        }),
      ),
    );
    expect(popup.postMessage).toHaveBeenCalledExactlyOnceWith({
      version: settingsProtocolVersion,
      kind: 'settings.changed',
      view: confirmed,
    });
    expect(closed.postMessage).not.toHaveBeenCalled();
    expect(area.set).toHaveBeenCalledTimes(1);
    expect(area.get).toHaveBeenCalledTimes(2);
  });

  it('accepts a write-only Provider key in Options and keeps Provider data outside the Popup view', async () => {
    const { area, connect } = setupWorker();
    const options = fakePort();
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl });
    connect(options);
    connect(popup);
    const apiKey = 'synthetic-secret-for-storage';
    const message = {
      version: settingsProtocolVersion,
      kind: 'settings.provider',
      requestId: 'provider',
      expectedRevision: 0,
      change: {
        operation: 'add',
        fields: { name: 'Local', model: 'fixture', baseUrl: 'http://127.0.0.1:8080', apiKey },
      },
    };
    options.receive(message);
    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: 'provider',
          view: expect.objectContaining({
            translation: expect.objectContaining({
              providers: [
                expect.objectContaining({
                  hasApiKey: true,
                  endpoint: 'http://127.0.0.1:8080/v1/chat/completions',
                }),
              ],
            }),
          }),
        }),
      ),
    );
    expect(JSON.stringify(area.set.mock.calls)).toContain(apiKey);
    expect(JSON.stringify(options.postMessage.mock.calls)).not.toContain(apiKey);
    expect(popup.postMessage).toHaveBeenCalledExactlyOnceWith({
      version: settingsProtocolVersion,
      kind: 'settings.changed',
      view: ready(1, 'en'),
    });
    popup.receive({ ...message, expectedRevision: 1 });
    expect(popup.disconnect).toHaveBeenCalledOnce();
    expect(area.set).toHaveBeenCalledOnce();
  });
});

describe('settings client', () => {
  it('keeps the newest revision and ignores invalid or unrelated replies', async () => {
    const port = fakePort();
    const client = new SettingsClient(() => port);
    const listener = vi.fn();
    client.subscribe(listener);

    const pending = client.getSettings();
    const request = port.postMessage.mock.calls[0]?.[0];
    if (request?.kind !== 'settings.get') throw new Error('Expected an outbound settings read');
    const { requestId } = request;

    port.receive(result('unrelated', ready(3, 'en')));
    port.receive({ ...result(requestId, ready(4, 'en')), version: 2 });
    expect(listener).not.toHaveBeenCalled();

    port.receive({
      version: settingsProtocolVersion,
      kind: 'settings.changed',
      view: ready(2, 'zh-CN'),
    });
    port.receive(result(requestId, ready(0, 'en')));
    await expect(pending).resolves.toEqual(ready(2, 'zh-CN'));
    expect(listener).toHaveBeenCalledExactlyOnceWith(ready(2, 'zh-CN'));
    client.close();
  });

  it('marks a lost write unconfirmed and reopens only for a new request', async () => {
    const first = fakePort();
    const second = fakePort();
    const connect = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
    const client = new SettingsClient(connect);
    const updateResult = client.updateLocale('zh-CN', 0);
    first.disconnect();
    await expect(updateResult).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_WRITE_UNCONFIRMED',
    });
    expect(connect).toHaveBeenCalledTimes(1);

    const readResult = client.getSettings();
    const request = second.postMessage.mock.calls[0]?.[0];
    if (request?.kind !== 'settings.get') throw new Error('Expected an explicit new read');
    second.receive(result(request.requestId, ready(1, 'zh-CN')));
    await expect(readResult).resolves.toEqual(ready(1, 'zh-CN'));
    expect(first.postMessage).toHaveBeenCalledTimes(1);
    expect(second.postMessage).toHaveBeenCalledTimes(1);
    client.close();
  });
});
