import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProviderAccess } from '../../src/runtime/provider-access';
import { ProviderTestService } from '../../src/runtime/provider-test-service';
import type { SettingsRecord } from '../../src/settings/settings-record';
import { SettingsStore } from '../../src/settings/settings-store';

const providerFields = {
  name: 'Backup service',
  model: 'fixture-model',
  baseUrl: 'http://127.0.0.1:12345',
  apiKey: 'synthetic-test-key',
};
const endpoint = providerFields.baseUrl + '/v1/chat/completions';
const encoder = new TextEncoder();

function memoryStorage() {
  let value: unknown;
  return {
    read: async () => structuredClone(value),
    write: async (record: SettingsRecord) => {
      value = structuredClone(record);
    },
  };
}

async function configuredProvider(disclosed = true) {
  const store = new SettingsStore(memoryStorage());
  const added = await store.updateProvider({ operation: 'add', fields: providerFields }, 0);
  if (added.state !== 'ready') throw new Error('Expected the test Provider to be saved.');
  const provider = added.record.providers[0];
  if (!provider) throw new Error('Expected the saved Provider record.');

  const permissions = {
    contains: vi.fn(async () => true),
    onAdded: { addListener() {} },
    onRemoved: { addListener() {} },
  };
  const access = new ProviderAccess(store, permissions);
  if (disclosed) {
    await expect(
      access.acknowledge(
        { providerId: provider.id, providerRevision: provider.revision, endpoint },
        added.record.revision,
      ),
    ).resolves.toMatchObject({ state: 'ready' });
  }
  return { store, access, provider };
}

function completeResponse(text = 'Connection confirmed.') {
  const chunks = [
    `data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: text }, finish_reason: null }] })}\n\n`,
    `data: ${JSON.stringify({ choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`,
    'data: [DONE]\n\n',
  ];
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
}

afterEach(() => vi.useRealTimers());

describe('Provider test service', () => {
  it('tests a non-default saved Provider with a fixed synthetic request', async () => {
    const { store, access, provider } = await configuredProvider();
    const fetchRequest = vi.fn<typeof fetch>(async () => completeResponse());
    const service = new ProviderTestService(store, access, fetchRequest);

    const outcome = await service.test(
      provider.id,
      provider.revision,
      new AbortController().signal,
    );
    expect(outcome).toMatchObject({ state: 'succeeded' });
    if (outcome.state === 'succeeded') {
      expect(Number.isInteger(outcome.latencyMs)).toBe(true);
      expect(outcome.latencyMs).toBeGreaterThanOrEqual(0);
    }
    const [requestUrl, options] = fetchRequest.mock.calls[0] ?? [];
    expect(requestUrl).toBe(endpoint);
    expect(options?.headers).toMatchObject({ Authorization: 'Bearer synthetic-test-key' });
    expect(String(options?.body)).toContain('This is a connection check.');
    expect(String(options?.body)).toContain('Confirm that this test request was received.');
    expect(String(options?.body)).not.toContain('channel draft');
    expect(String(options?.body)).not.toContain('conversation context');
  });

  it('does not send a request when the exact destination is not disclosed', async () => {
    const { store, access, provider } = await configuredProvider(false);
    const fetchRequest = vi.fn<typeof fetch>();
    const service = new ProviderTestService(store, access, fetchRequest);

    await expect(
      service.test(provider.id, provider.revision, new AbortController().signal),
    ).resolves.toEqual({
      state: 'failed',
      reason: 'access',
    });
    expect(fetchRequest).not.toHaveBeenCalled();
  });

  it('rejects stale Provider revisions without exposing the stored key', async () => {
    const { store, access, provider } = await configuredProvider();
    const fetchRequest = vi.fn<typeof fetch>();
    const service = new ProviderTestService(store, access, fetchRequest);

    await expect(
      service.test(provider.id, provider.revision + 1, new AbortController().signal),
    ).resolves.toEqual({
      state: 'failed',
      reason: 'service',
    });
    expect(fetchRequest).not.toHaveBeenCalled();
  });

  it('reports an interrupted stream as failure and a caller abort as cancellation', async () => {
    const { store, access, provider } = await configuredProvider();
    const partial = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"choices":[{"index":0,"delta":{"content":"partial"},"finish_reason":null}]}\n\n',
            ),
          );
          controller.close();
        },
      }),
      { headers: { 'Content-Type': 'text/event-stream' } },
    );
    const interrupted = new ProviderTestService(
      store,
      access,
      vi.fn(async () => partial),
    );
    await expect(
      interrupted.test(provider.id, provider.revision, new AbortController().signal),
    ).resolves.toEqual({ state: 'failed', reason: 'network' });

    const stalled = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"choices":[{"index":0,"delta":{"content":"partial"},"finish_reason":null}]}\n\n',
            ),
          );
        },
      }),
      { headers: { 'Content-Type': 'text/event-stream' } },
    );
    const service = new ProviderTestService(
      store,
      access,
      vi.fn(async () => stalled),
    );
    const controller = new AbortController();
    const pending = service.test(provider.id, provider.revision, controller.signal);
    await vi.waitFor(() => expect(stalled.body?.locked).toBe(true));
    controller.abort();
    await expect(pending).resolves.toEqual({ state: 'cancelled' });
  });
});
