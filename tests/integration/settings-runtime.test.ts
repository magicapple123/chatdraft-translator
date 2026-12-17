import { describe, expect, it, vi } from 'vitest';

import { settingsProtocolVersion } from '../../src/runtime/settings-protocol';
import { createSettingsWorker } from '../../src/runtime/settings-worker';
import { createTrustedStorage } from '../../src/runtime/trusted-storage';
import { SettingsStore } from '../../src/settings/settings-store';
import {
  fakePort,
  freshPreferences,
  get,
  optionsTranslation,
  origin,
  pages,
  ready,
  result,
  setupWorker,
  update,
} from './settings-test-helpers';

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
    {
      ...get,
      kind: 'settings.provider',
      requestId: 'provider-add',
      expectedRevision: 0,
      change: {
        operation: 'add',
        fields: { name: 'Local', model: 'fixture', baseUrl: 'http://127.0.0.1:8080', apiKey: 'k' },
      },
    },
    {
      ...get,
      kind: 'settings.custom-style',
      requestId: 'style',
      expectedRevision: 0,
      change: { operation: 'add', name: 'Polite', guidance: 'Be polite.' },
    },
    {
      ...get,
      kind: 'settings.provider-test.start',
      testId: '9801f131-1004-4be5-8c9e-5237e2ef0ff4',
      providerId: '9801f131-1004-4be5-8c9e-5237e2ef0ff5',
      providerRevision: 1,
    },
    {
      ...get,
      kind: 'settings.update',
      requestId: 'write-mode',
      expectedRevision: 0,
      patch: { mode: 'preview-before-replace' },
    },
    {
      ...get,
      kind: 'settings.update',
      requestId: 'reply-enabled',
      expectedRevision: 0,
      patch: { replySuggestionsEnabled: true },
    },
    {
      ...get,
      kind: 'settings.update',
      requestId: 'reply-mode',
      expectedRevision: 0,
      patch: { replySuggestionMode: 'direct-replace' },
    },
  ])('disconnects out-of-scope popup traffic before touching settings', (request) => {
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
          translation: optionsTranslation,
        }),
      ),
    );
    expect(popup.postMessage).toHaveBeenCalledExactlyOnceWith({
      version: settingsProtocolVersion,
      kind: 'settings.changed',
      view: {
        ...confirmed,
        translation: { preferences: freshPreferences, providers: [], defaultProviderId: null },
      },
    });
    expect(JSON.stringify(popup.postMessage.mock.calls)).not.toContain('customGuidance');
    expect(JSON.stringify(popup.postMessage.mock.calls)).not.toContain('siteGrants');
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
      view: {
        state: 'ready',
        revision: 1,
        uiLocale: 'en',
        translation: {
          preferences: freshPreferences,
          providers: [
            expect.objectContaining({
              hasApiKey: true,
              endpoint: 'http://127.0.0.1:8080/v1/chat/completions',
            }),
          ],
          defaultProviderId: null,
        },
      },
    });
    expect(JSON.stringify(popup.postMessage.mock.calls)).not.toContain(apiKey);
    popup.receive({ ...message, expectedRevision: 1 });
    expect(popup.disconnect).toHaveBeenCalledOnce();
    expect(area.set).toHaveBeenCalledOnce();
  });
});
