import { afterEach, describe, expect, it, vi } from 'vitest';

import { OpenAICompatibleProvider } from '../../src/translation/openai/openai-compatible';
import type {
  AuthorizeProviderDestination,
  TranslationRequest,
} from '../../src/translation/provider';

const request: TranslationRequest = {
  configurationId: 'fixture-1',
  configurationRevision: 7,
  baseUrl: 'https://provider.example.test:7443/compat/v2',
  apiKey: 'fixture-credential',
  model: 'fixture-model',
  messages: [
    { role: 'system', content: 'Translate the following text.' },
    { role: 'user', content: '明天见。' },
  ],
};
const endpoint = 'https://provider.example.test:7443/compat/v2/chat/completions';
const partial =
  'data: {"choices":[{"index":0,"delta":{"content":"See you "},"finish_reason":null}]}\n\n';
const finish =
  'data: {"choices":[{"index":0,"delta":{"content":"tomorrow."},"finish_reason":"stop"}]}\n\n';
const terminal = 'data: [DONE]\n\n';
const headers = { 'Content-Type': 'text/event-stream; charset=utf-8' };
const encoder = new TextEncoder();

function authorize() {
  return vi.fn<AuthorizeProviderDestination>(() => true);
}

function stalledResponse(firstChunk = '') {
  const cancelled = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      if (firstChunk) controller.enqueue(encoder.encode(firstChunk));
    },
    cancel: cancelled,
  });
  return { response: new Response(body, { headers }), body, cancelled };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('OpenAI-compatible Provider', () => {
  it('awaits exact authorization and sends one scoped request without ambient credentials', async () => {
    const grant = Promise.withResolvers<boolean>();
    const permission = vi.fn<AuthorizeProviderDestination>(() => grant.promise);
    const stalled = stalledResponse(partial + finish + terminal);
    const transport = vi.fn<typeof fetch>(async () => stalled.response);
    const provider = new OpenAICompatibleProvider(permission, transport);
    const onProgress = vi.fn();
    const pending = provider.translate(request, { timeoutMs: 1000, onProgress });

    expect(permission).toHaveBeenCalledExactlyOnceWith(
      { endpoint, configurationId: 'fixture-1', configurationRevision: 7 },
      expect.any(AbortSignal),
    );
    expect(transport).not.toHaveBeenCalled();
    grant.resolve(true);

    await expect(pending).resolves.toEqual({
      kind: 'translation.completed',
      text: 'See you tomorrow.',
    });
    expect(transport).toHaveBeenCalledExactlyOnceWith(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'text/event-stream',
        'Content-Type': 'application/json',
        Authorization: 'Bearer fixture-credential',
      },
      body: JSON.stringify({ model: request.model, messages: request.messages, stream: true }),
      signal: permission.mock.calls[0]?.[1],
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
    expect(onProgress.mock.calls).toEqual([
      [{ kind: 'translation.progress', textDelta: 'See you ' }],
      [{ kind: 'translation.progress', textDelta: 'tomorrow.' }],
    ]);
    expect(stalled.cancelled).toHaveBeenCalledOnce();
    expect(stalled.body.locked).toBe(false);
  });

  it.each([() => false, () => Promise.reject(new Error('private detail'))])(
    'fails closed and sanitizes denied or unavailable authorization',
    async (permission) => {
      const transport = vi.fn<typeof fetch>();
      const provider = new OpenAICompatibleProvider(permission, transport);
      await expect(provider.translate(request, { timeoutMs: 1000 })).rejects.toMatchObject({
        code: 'PROVIDER_DESTINATION_NOT_AUTHORIZED',
        message: 'PROVIDER_DESTINATION_NOT_AUTHORIZED',
      });
      expect(transport).not.toHaveBeenCalled();
    },
  );

  it.each([
    { baseUrl: 'http://remote.example.test:8080/v1' },
    { apiKey: 'fixture-credential\n' },
    { configurationRevision: -1 },
    { model: '  ' },
    { messages: [] },
  ])('rejects invalid configuration before authorization or Fetch', async (override) => {
    const permission = authorize();
    const transport = vi.fn<typeof fetch>();
    const provider = new OpenAICompatibleProvider(permission, transport);
    await expect(
      provider.translate({ ...request, ...override }, { timeoutMs: 1000 }),
    ).rejects.toMatchObject({ code: 'PROVIDER_INVALID_CONFIGURATION' });
    expect(permission).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
  });

  it('cancels awaited authorization before Fetch even if the assertion later succeeds', async () => {
    const grant = Promise.withResolvers<boolean>();
    const caller = new AbortController();
    const transport = vi.fn<typeof fetch>();
    const provider = new OpenAICompatibleProvider(() => grant.promise, transport);
    const pending = provider.translate(request, { timeoutMs: 1000, signal: caller.signal });
    caller.abort('private reason');
    await expect(pending).rejects.toMatchObject({
      code: 'PROVIDER_CANCELLED',
      message: 'PROVIDER_CANCELLED',
    });
    grant.resolve(true);
    expect(transport).not.toHaveBeenCalled();
  });

  it('stops before authorization when the caller has already cancelled', async () => {
    const permission = authorize();
    const transport = vi.fn<typeof fetch>();
    const provider = new OpenAICompatibleProvider(permission, transport);
    await expect(
      provider.translate(request, { timeoutMs: 1000, signal: AbortSignal.abort('private reason') }),
    ).rejects.toMatchObject({ code: 'PROVIDER_CANCELLED' });
    expect(permission).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
  });

  it('expires a stalled authorization without starting a request', async () => {
    vi.useFakeTimers();
    const grant = Promise.withResolvers<boolean>();
    const transport = vi.fn<typeof fetch>();
    const provider = new OpenAICompatibleProvider(() => grant.promise, transport);
    const pending = provider.translate(request, { timeoutMs: 1000 });
    const result = expect(pending).rejects.toMatchObject({ code: 'PROVIDER_TIMEOUT' });
    await vi.advanceTimersByTimeAsync(1000);
    await result;
    grant.resolve(true);
    expect(transport).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('applies a shorter header deadline and cancels a response that arrives after it', async () => {
    vi.useFakeTimers();
    const headersPending = Promise.withResolvers<Response>();
    const stalled = stalledResponse();
    const transport = vi.fn<typeof fetch>(() => headersPending.promise);
    const provider = new OpenAICompatibleProvider(authorize(), transport);
    const pending = provider.translate(request, { timeoutMs: 60_000 });
    const result = expect(pending).rejects.toMatchObject({ code: 'PROVIDER_TIMEOUT' });
    await vi.advanceTimersByTimeAsync(25_000);
    await result;
    expect(transport.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    headersPending.resolve(stalled.response);
    await vi.advanceTimersByTimeAsync(0);
    expect(stalled.cancelled).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['cancel', 'timeout'])(
    'discards a partial result on %s during the body',
    async (kind) => {
      vi.useFakeTimers();
      const caller = new AbortController();
      const stalled = stalledResponse(partial + finish);
      const progress = vi.fn();
      const provider = new OpenAICompatibleProvider(authorize(), async () => stalled.response);
      const pending = provider.translate(request, {
        timeoutMs: 1000,
        signal: caller.signal,
        onProgress: progress,
      });
      const result = expect(pending).rejects.toMatchObject({
        code: kind === 'cancel' ? 'PROVIDER_CANCELLED' : 'PROVIDER_TIMEOUT',
      });
      await vi.advanceTimersByTimeAsync(1);
      expect(progress).toHaveBeenCalledTimes(2);
      if (kind === 'cancel') caller.abort();
      await vi.advanceTimersByTimeAsync(1000);
      await result;
      expect(stalled.cancelled).toHaveBeenCalledOnce();
      expect(stalled.body.locked).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('rejects cancellation raised during progress even with a terminal event buffered', async () => {
    const caller = new AbortController();
    const stalled = stalledResponse(finish + terminal);
    const provider = new OpenAICompatibleProvider(authorize(), async () => stalled.response);
    await expect(
      provider.translate(request, {
        timeoutMs: 1000,
        signal: caller.signal,
        onProgress: () => caller.abort(),
      }),
    ).rejects.toMatchObject({ code: 'PROVIDER_CANCELLED' });
    expect(stalled.cancelled).toHaveBeenCalledOnce();
    expect(stalled.body.locked).toBe(false);
  });

  it.each([
    [401, 'PROVIDER_AUTHENTICATION_FAILED'],
    [403, 'PROVIDER_AUTHENTICATION_FAILED'],
    [429, 'PROVIDER_RATE_LIMITED'],
    [503, 'PROVIDER_HTTP_ERROR'],
    [504, 'PROVIDER_TIMEOUT'],
  ])('redacts response details for HTTP %i', async (status, code) => {
    const provider = new OpenAICompatibleProvider(
      authorize(),
      async () => new Response(request.apiKey, { status }),
    );
    const pending = provider.translate(request, { timeoutMs: 1000 });
    await expect(pending).rejects.toMatchObject({ message: code, code });
    await expect(pending).rejects.not.toHaveProperty('cause');
  });

  it('rejects a non-streaming success instead of silently retrying', async () => {
    const transport = vi.fn<typeof fetch>(async () => Response.json({ text: 'sample' }));
    const provider = new OpenAICompatibleProvider(authorize(), transport);
    await expect(provider.translate(request, { timeoutMs: 1000 })).rejects.toMatchObject({
      code: 'PROVIDER_UNSUPPORTED_TRANSPORT',
    });
    expect(transport).toHaveBeenCalledOnce();
  });

  it('sanitizes transport exceptions that may include request details', async () => {
    const provider = new OpenAICompatibleProvider(authorize(), async () => {
      throw new Error(request.apiKey + ' ' + endpoint);
    });
    const pending = provider.translate(request, { timeoutMs: 1000 });
    await expect(pending).rejects.toMatchObject({
      code: 'PROVIDER_NETWORK_ERROR',
      message: 'PROVIDER_NETWORK_ERROR',
    });
    await expect(pending).rejects.not.toHaveProperty('cause');
  });
});
