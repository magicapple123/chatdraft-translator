import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';

import { describe, expect, it } from 'vitest';

import { OpenAICompatibleProvider } from '../../src/translation/openai/openai-compatible';
import type { TranslationRequest } from '../../src/translation/provider';

const fixtureRequest: Omit<TranslationRequest, 'baseUrl'> = {
  configurationId: 'loopback',
  configurationRevision: 1,
  apiKey: 'fixture-local-key',
  model: 'fixture',
  messages: [{ role: 'user', content: 'See you tomorrow.' }],
};
const chunk =
  'data: {"choices":[{"index":0,"delta":{"content":"明天见。"},"finish_reason":"stop"}]}';

async function withServer(
  listener: RequestListener,
  exercise: (address: string) => Promise<void>,
): Promise<void> {
  const server = createServer(listener);
  server.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (address === null || typeof address === 'string') throw new Error('No TCP fixture address');
    await exercise('http://127.0.0.1:' + String(address.port));
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

describe('real loopback HTTP transport', () => {
  it('accepts a full SSE response at the authorized custom port and prefix', async () => {
    const requests: { method?: string; path?: string; authorization?: string }[] = [];
    await withServer(
      (request, response) => {
        requests.push({
          method: request.method ?? '',
          path: request.url ?? '',
          authorization: request.headers.authorization ?? '',
        });
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        response.write(chunk + '\r\n\r\n');
        response.end('data: [DONE]\r\n\r\n');
      },
      async (address) => {
        const provider = new OpenAICompatibleProvider(
          (destination) => destination.endpoint === address + '/openai/v1/chat/completions',
        );
        await expect(
          provider.translate(
            { ...fixtureRequest, baseUrl: address + '/openai/v1/' },
            { timeoutMs: 3000 },
          ),
        ).resolves.toEqual({ kind: 'translation.completed', text: '明天见。' });
      },
    );
    expect(requests).toEqual([
      {
        method: 'POST',
        path: '/openai/v1/chat/completions',
        authorization: 'Bearer fixture-local-key',
      },
    ]);
  });

  it.each(['', 'data: [DONE]\n'])(
    'rejects a finished chunk without a framed terminal event',
    async (trailing) => {
      await withServer(
        (_request, response) => {
          response.writeHead(200, { 'Content-Type': 'text/event-stream' });
          response.end(chunk + '\n\n' + trailing);
        },
        async (address) => {
          const provider = new OpenAICompatibleProvider(() => true);
          await expect(
            provider.translate({ ...fixtureRequest, baseUrl: address }, { timeoutMs: 3000 }),
          ).rejects.toMatchObject({ code: 'PROVIDER_STREAM_INTERRUPTED' });
        },
      );
    },
  );

  it('never follows a redirect to another listener', async () => {
    let attempted = 0;
    let redirected = 0;
    await withServer(
      (_request, response) => {
        redirected += 1;
        response.end();
      },
      async (destination) => {
        await withServer(
          (_request, response) => {
            attempted += 1;
            response.writeHead(307, { Location: destination + '/receive' }).end();
          },
          async (address) => {
            const provider = new OpenAICompatibleProvider(
              (candidate) => candidate.endpoint === address + '/v1/chat/completions',
            );
            await expect(
              provider.translate({ ...fixtureRequest, baseUrl: address }, { timeoutMs: 3000 }),
            ).rejects.toMatchObject({ code: 'PROVIDER_NETWORK_ERROR' });
          },
        );
      },
    );
    expect(attempted).toBe(1);
    expect(redirected).toBe(0);
  });

  it('makes no socket request for a stale revision or a noncanonical loopback spelling', async () => {
    let requests = 0;
    await withServer(
      (_request, response) => {
        requests += 1;
        response.end();
      },
      async (address) => {
        const provider = new OpenAICompatibleProvider(
          (candidate) => candidate.configurationRevision === 2,
        );
        await expect(
          provider.translate({ ...fixtureRequest, baseUrl: address }, { timeoutMs: 3000 }),
        ).rejects.toMatchObject({ code: 'PROVIDER_DESTINATION_NOT_AUTHORIZED' });
        const aliasedBase = address.replace('127.0.0.1', '127.1');
        await expect(
          provider.translate(
            { ...fixtureRequest, baseUrl: aliasedBase, configurationRevision: 2 },
            { timeoutMs: 3000 },
          ),
        ).rejects.toMatchObject({ code: 'PROVIDER_INVALID_CONFIGURATION' });
      },
    );
    expect(requests).toBe(0);
  });
});
