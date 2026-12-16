import { expect, it } from 'vitest';

import { deriveModelsEndpoint, fetchModelList } from '../../src/runtime/model-list-service';

const request = { baseUrl: 'http://127.0.0.1:11434/v1', apiKey: 'synthetic-secret-key' };
const allowed = { contains: async () => true };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

it('derives the models endpoint from validated provider base URLs', () => {
  expect(deriveModelsEndpoint('https://api.deepseek.com')?.url.href).toBe(
    'https://api.deepseek.com/v1/models',
  );
  expect(deriveModelsEndpoint('https://api.deepseek.com/v1')?.url.href).toBe(
    'https://api.deepseek.com/v1/models',
  );
  expect(deriveModelsEndpoint('http://127.0.0.1:11434/v1')).toEqual({
    url: new URL('http://127.0.0.1:11434/v1/models'),
    origin: 'http://127.0.0.1/*',
  });
  expect(deriveModelsEndpoint('not a url')).toBeUndefined();
});

it('sends only the bearer token, checks permissions and deduplicates model IDs', async () => {
  let seen: { input?: RequestInfo | URL | undefined; init?: RequestInit | undefined } = {};
  const outcome = await fetchModelList(request, {
    permissions: allowed,
    fetchImpl: async (input, init) => {
      seen = { input, init };
      return jsonResponse({ data: [{ id: 'b' }, { id: 'a' }, { id: 'b' }, { id: 'c' }] });
    },
  });
  expect(outcome).toEqual({ state: 'succeeded', models: ['a', 'b', 'c'] });
  expect(String(seen.input)).toBe('http://127.0.0.1:11434/v1/models');
  expect(seen.init?.method).toBe('GET');
  expect(seen.init?.redirect).toBe('error');
  expect(seen.init?.headers).toEqual({
    Authorization: 'Bearer synthetic-secret-key',
    Accept: 'application/json',
  });
  const serialized = JSON.stringify(outcome);
  expect(serialized).not.toContain('synthetic-secret-key');
});

it('rejects requests when host access is missing or fails', async () => {
  let called = 0;
  const fetchImpl = async () => {
    called += 1;
    return jsonResponse({ data: [] });
  };
  expect(await fetchModelList(request, { fetchImpl })).toEqual({
    state: 'failed',
    reason: 'access',
  });
  expect(
    await fetchModelList(request, { permissions: { contains: async () => false }, fetchImpl }),
  ).toEqual({ state: 'failed', reason: 'access' });
  expect(
    await fetchModelList(request, {
      permissions: {
        contains: async () => {
          throw new Error('permission failure');
        },
      },
      fetchImpl,
    }),
  ).toEqual({ state: 'failed', reason: 'access' });
  expect(
    await fetchModelList(
      { baseUrl: 'invalid', apiKey: 'key' },
      { permissions: allowed, fetchImpl },
    ),
  ).toEqual({ state: 'failed', reason: 'unsupported' });
  expect(called).toBe(0);
});

it('maps provider status codes and malformed payloads without exposing bodies', async () => {
  const cases: [number, string][] = [
    [401, 'authentication'],
    [403, 'access'],
    [429, 'rate-limit'],
    [500, 'service'],
    [404, 'service'],
  ];
  for (const [status, reason] of cases) {
    const outcome = await fetchModelList(request, {
      permissions: allowed,
      fetchImpl: async () => new Response('{"detail":"private response"}', { status }),
    });
    expect(outcome).toEqual({ state: 'failed', reason });
    expect(JSON.stringify(outcome)).not.toContain('private response');
  }
  for (const body of [
    'not json',
    '{}',
    '{"data":"x"}',
    '{"data":[{"id":1}]}',
    '{"data":[{"id":""}]}',
    '{"data":[{"id":"' + 'x'.repeat(201) + '"}]}',
  ]) {
    expect(
      await fetchModelList(request, {
        permissions: allowed,
        fetchImpl: async () => new Response(body, { status: 200 }),
      }),
    ).toEqual({ state: 'failed', reason: 'unsupported' });
  }
});

it('enforces size and model count limits and handles cancellation and timeouts', async () => {
  expect(
    await fetchModelList(request, {
      permissions: allowed,
      maxBytes: 8,
      fetchImpl: async () => jsonResponse({ data: [{ id: 'model' }] }),
    }),
  ).toEqual({ state: 'failed', reason: 'unsupported' });
  expect(
    await fetchModelList(request, {
      permissions: allowed,
      maxModels: 2,
      fetchImpl: async () => jsonResponse({ data: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }),
    }),
  ).toEqual({ state: 'failed', reason: 'unsupported' });

  const controller = new AbortController();
  const cancelled = fetchModelList(
    request,
    {
      permissions: allowed,
      fetchImpl: (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    },
    controller.signal,
  );
  controller.abort();
  expect(await cancelled).toEqual({ state: 'cancelled' });

  expect(
    await fetchModelList(request, {
      permissions: allowed,
      timeoutMs: 5,
      fetchImpl: (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    }),
  ).toEqual({ state: 'failed', reason: 'timeout' });

  expect(
    await fetchModelList(request, {
      permissions: allowed,
      fetchImpl: async () => {
        throw new Error('offline');
      },
    }),
  ).toEqual({ state: 'failed', reason: 'network' });
});
