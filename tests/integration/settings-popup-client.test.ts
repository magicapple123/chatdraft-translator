import { describe, expect, it, vi } from 'vitest';

import { SettingsClient } from '../../src/runtime/settings-client';
import {
  settingsProtocolVersion,
  type SettingsResponse,
} from '../../src/runtime/settings-protocol';
import { fakePort, pages, ready, result, setupWorker } from './settings-test-helpers';

describe('trusted worker popup route', () => {
  it('lets the popup update only targetLanguage/styleId and select a provider, with redacted views', async () => {
    const { area, connect } = setupWorker();
    const options = fakePort();
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl });
    connect(options);
    connect(popup);

    options.receive({
      version: settingsProtocolVersion,
      kind: 'settings.custom-style',
      requestId: 'style-add',
      expectedRevision: 0,
      change: { operation: 'add', name: 'Polite', guidance: 'Use a courteous tone.' },
    });
    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ requestId: 'style-add', kind: 'settings.result' }),
      ),
    );
    const addReply = options.postMessage.mock.calls.find(
      ([message]) => 'requestId' in message && message.requestId === 'style-add',
    )?.[0] as Extract<SettingsResponse, { kind: 'settings.result' }> | undefined;
    const styleId =
      addReply?.kind === 'settings.result' && addReply.view.state === 'ready'
        ? addReply.view.translation?.preferences.customStyles[0]?.id
        : undefined;
    if (!styleId) throw new Error('Expected a created custom style.');

    popup.receive({
      version: settingsProtocolVersion,
      kind: 'settings.update',
      requestId: 'popup-style',
      expectedRevision: 1,
      patch: { styleId, targetLanguage: 'ja' },
    });
    await vi.waitFor(() =>
      expect(popup.postMessage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          requestId: 'popup-style',
          view: expect.objectContaining({
            revision: 2,
            translation: expect.objectContaining({
              preferences: expect.objectContaining({
                styleId,
                targetLanguage: 'ja',
                customStyles: [{ id: styleId, name: 'Polite' }],
              }),
            }),
          }),
        }),
      ),
    );
    const popupCalls = JSON.stringify(popup.postMessage.mock.calls);
    expect(popupCalls).not.toContain('Use a courteous tone.');
    expect(popupCalls).toContain('"customStyles":[{"id":"' + styleId + '","name":"Polite"}]');

    popup.receive({
      version: settingsProtocolVersion,
      kind: 'settings.provider',
      requestId: 'popup-select',
      expectedRevision: 2,
      change: {
        operation: 'add',
        fields: { name: 'Local', model: 'fixture', baseUrl: 'http://127.0.0.1:8080', apiKey: 'k' },
      },
    });
    expect(popup.disconnect).toHaveBeenCalledOnce();
    expect(area.set).toHaveBeenCalledTimes(2);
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
