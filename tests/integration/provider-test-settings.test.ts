import { describe, expect, it, vi } from 'vitest';

import { ProviderAccess } from '../../src/runtime/provider-access';
import { SettingsClient } from '../../src/runtime/settings-client';
import { ProviderTestService } from '../../src/runtime/provider-test-service';
import {
  settingsPortName,
  settingsProtocolVersion,
  type SettingsPort,
  type SettingsRequest,
  type SettingsResponse,
} from '../../src/runtime/settings-protocol';
import { createSettingsWorker } from '../../src/runtime/settings-worker';
import type { SettingsRecord } from '../../src/settings/settings-record';
import { SettingsStore } from '../../src/settings/settings-store';

const extensionOrigin = 'chrome-extension://synthetic';
const pages = {
  extensionId: 'synthetic',
  origin: extensionOrigin,
  optionsUrl: extensionOrigin + '/options.html',
  popupUrl: extensionOrigin + '/popup.html',
};
const providerFields = {
  name: 'Backup service',
  model: 'test-model',
  baseUrl: 'http://127.0.0.1:23456',
  apiKey: 'private-synthetic-key',
};
const endpoint = providerFields.baseUrl + '/v1/chat/completions';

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

function memoryStorage() {
  let value: unknown;
  return {
    read: async () => structuredClone(value),
    write: async (record: SettingsRecord) => {
      value = structuredClone(record);
    },
  };
}

function waitingResponse() {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          'data: {"choices":[{"index":0,"delta":{"content":"checking"},"finish_reason":null}]}\n\n',
        ),
      );
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
}

async function configuredWorker(fetchRequest: typeof fetch) {
  const store = new SettingsStore(memoryStorage());
  const added = await store.updateProvider({ operation: 'add', fields: providerFields }, 0);
  if (added.state !== 'ready') throw new Error('Expected a saved Provider.');
  const provider = added.record.providers[0];
  if (!provider) throw new Error('Expected the saved Provider record.');

  const addedListeners: (() => void)[] = [];
  const removedListeners: (() => void)[] = [];
  const permissions = {
    contains: vi.fn(async () => true),
    onAdded: { addListener: (listener: () => void) => addedListeners.push(listener) },
    onRemoved: { addListener: (listener: () => void) => removedListeners.push(listener) },
  };
  const access = new ProviderAccess(store, permissions);
  await access.acknowledge(
    { providerId: provider.id, providerRevision: provider.revision, endpoint },
    added.record.revision,
  );
  const service = new ProviderTestService(store, access, fetchRequest);
  const worker = createSettingsWorker(store, pages, access, undefined, service);
  return { access, addedListeners, removedListeners, provider, store, worker };
}

describe('Provider test settings route', () => {
  it('keeps test responses redacted and cancels when the saved Provider changes', async () => {
    const response = waitingResponse();
    const fetchRequest = vi.fn<typeof fetch>(async () => response);
    const { provider, worker, access, store } = await configuredWorker(fetchRequest);
    const options = fakePort();
    worker(options);
    options.receive({
      version: settingsProtocolVersion,
      requestId: 'settings-read',
      kind: 'settings.get',
    });
    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: 'settings-read',
          view: expect.objectContaining({
            translation: expect.objectContaining({
              providerAccesses: {
                [provider.id]: { state: 'allowed', origin: 'http://127.0.0.1/*' },
              },
            }),
          }),
        }),
      ),
    );
    expect(JSON.stringify(options.postMessage.mock.calls)).not.toContain(providerFields.apiKey);

    const testId = crypto.randomUUID();
    options.receive({
      version: settingsProtocolVersion,
      requestId: 'provider-test',
      kind: 'settings.provider-test.start',
      testId,
      providerId: provider.id,
      providerRevision: provider.revision,
    });

    await vi.waitFor(() => expect(fetchRequest).toHaveBeenCalledOnce());
    const request = fetchRequest.mock.calls[0]?.[1];
    expect(request?.headers).toMatchObject({ Authorization: 'Bearer private-synthetic-key' });
    expect(String(request?.body)).not.toContain('channel draft');
    expect(String(request?.body)).not.toContain('conversation context');

    const current = await store.read();
    if (current.state !== 'ready') throw new Error('Expected readable settings.');
    options.receive({
      version: settingsProtocolVersion,
      requestId: 'provider-edit',
      kind: 'settings.provider',
      expectedRevision: current.record.revision,
      change: {
        operation: 'edit',
        id: provider.id,
        fields: {
          name: providerFields.name,
          baseUrl: providerFields.baseUrl,
          model: 'updated-model',
        },
      },
    });

    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'settings.provider-test.result',
          requestId: 'provider-test',
          testId,
          outcome: { state: 'cancelled' },
        }),
      ),
    );
    expect(request?.signal?.aborted).toBe(true);
    expect(JSON.stringify(options.postMessage.mock.calls)).not.toContain(providerFields.apiKey);

    const record = await store.read();
    if (record.state !== 'ready') throw new Error('Expected updated settings.');
    const view = await access.describeProvider(record.record, provider.id);
    expect(view).toEqual({ state: 'allowed', origin: 'http://127.0.0.1/*' });
  });

  it('rejects Provider tests from the read-only Popup before reading settings', async () => {
    const fetchRequest = vi.fn<typeof fetch>();
    const { worker } = await configuredWorker(fetchRequest);
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl });
    worker(popup);
    popup.receive({
      version: settingsProtocolVersion,
      requestId: 'popup-test',
      kind: 'settings.provider-test.start',
      testId: crypto.randomUUID(),
      providerId: crypto.randomUUID(),
      providerRevision: 1,
    });
    expect(popup.disconnect).toHaveBeenCalledOnce();
    expect(fetchRequest).not.toHaveBeenCalled();
  });

  it('cancels an active test when Provider host access changes', async () => {
    const response = waitingResponse();
    const fetchRequest = vi.fn<typeof fetch>(async () => response);
    const { provider, worker, removedListeners } = await configuredWorker(fetchRequest);
    const options = fakePort();
    worker(options);
    const testId = crypto.randomUUID();
    options.receive({
      version: settingsProtocolVersion,
      requestId: 'permission-test',
      kind: 'settings.provider-test.start',
      testId,
      providerId: provider.id,
      providerRevision: provider.revision,
    });
    await vi.waitFor(() => expect(fetchRequest).toHaveBeenCalledOnce());

    removedListeners[0]?.();

    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'settings.provider-test.result',
          requestId: 'permission-test',
          testId,
          outcome: { state: 'cancelled' },
        }),
      ),
    );
    expect(fetchRequest.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it('correlates Provider test results and resolves local cancellation', async () => {
    const port = fakePort();
    const client = new SettingsClient(() => port);
    const handle = client.startProviderTest(crypto.randomUUID(), 2);
    const request = port.postMessage.mock.calls[0]?.[0];
    if (request?.kind !== 'settings.provider-test.start') {
      throw new Error('Expected a Provider test start request.');
    }
    expect(request.testId).toBe(handle.testId);
    handle.cancel();
    expect(port.postMessage).toHaveBeenLastCalledWith({
      version: settingsProtocolVersion,
      kind: 'settings.provider-test.cancel',
      testId: handle.testId,
    });
    await expect(handle.result).resolves.toEqual({ state: 'cancelled' });
    client.close();
  });
});
