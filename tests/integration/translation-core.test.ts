import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';

import { describe, expect, it, vi } from 'vitest';

import { OpenAICompatibleProvider } from '../../src/translation/openai/openai-compatible';
import { composeTranslationPrompt } from '../../src/translation/prompt-composer';
import type { StartTranslationTask } from '../../src/translation/task-contract';
import { TranslationTaskManager } from '../../src/translation/task-manager';

const scope = { tabId: 10, frameId: 1, documentId: 'fixture-doc', composerId: 'fixture-editor' };
const taskId = 'fixture-task';
const identity = { scope, taskId };
const draft = 'I can make Friday. 👍';
const quoted = { id: 'scope-only', order: 1, role: 'other' as const, text: 'How about Friday?' };
const context = { kind: 'available' as const, messages: [quoted], quoted };

function taskInput(baseUrl: string): StartTranslationTask {
  return {
    ...identity,
    mode: 'preview-before-replace',
    targetLanguage: 'zh-Hans',
    draft,
    context,
    provider: {
      baseUrl,
      configurationRevision: 4,
      configurationId: 'loopback',
      model: 'fixture-model',
      apiKey: 'synthetic-test-key',
    },
    timeoutMs: 3000,
  };
}

function chunk(content: string, finish_reason: 'stop' | null): string {
  const payload = { choices: [{ index: 0, delta: { content }, finish_reason }] };
  return 'data: ' + JSON.stringify(payload) + '\n\n';
}

async function withWire(
  handler: RequestListener,
  exercise: (baseUrl: string, manager: TranslationTaskManager) => Promise<void>,
): Promise<void> {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (address === null || typeof address === 'string') throw new Error('No TCP fixture address');
    const baseUrl = 'http://127.0.0.1:' + String(address.port) + '/model/v1';
    const provider = new OpenAICompatibleProvider(
      (route) =>
        route.endpoint === baseUrl + '/chat/completions' &&
        route.configurationId === 'loopback' &&
        route.configurationRevision === 4,
    );
    await exercise(baseUrl, new TranslationTaskManager(provider));
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

describe('translation tasks through OpenAI-compatible SSE', () => {
  it('sends one composed request with no tools and binds the complete text and used context to Preview', async () => {
    const onProgress = vi.fn();
    let wireBody = '';
    let wirePath = '';
    await withWire(
      (request, response) => {
        wirePath = request.url ?? '';
        request.setEncoding('utf8');
        request.on('data', (piece: string) => {
          wireBody += piece;
        });
        request.once('end', () => {
          response.writeHead(200, { 'Content-Type': 'text/event-stream' });
          response.write(chunk('我周五', null));
          response.end(chunk('有空。👍', 'stop') + 'data: [DONE]\n\n');
        });
      },
      async (baseUrl, manager) => {
        const input = taskInput(baseUrl);
        const composed = composeTranslationPrompt(input);
        await expect(manager.start(input, onProgress)).resolves.toEqual({
          identity,
          kind: 'complete',
          mode: 'preview-before-replace',
          text: '我周五有空。👍',
          context: [{ role: 'other', text: quoted.text, quoted: true }],
        });
        expect(JSON.parse(wireBody)).toEqual({
          model: input.provider.model,
          stream: true,
          messages: composed.messages,
        });
      },
    );
    expect(wirePath).toBe('/model/v1/chat/completions');
    expect(wireBody).not.toContain(quoted.id);
    expect(onProgress.mock.calls).toEqual([
      [{ kind: 'progress', identity, textDelta: '我周五' }],
      [{ kind: 'progress', identity, textDelta: '有空。👍' }],
    ]);
  });

  it('exposes no successful result even when a stopped stream emitted text before truncation', async () => {
    const onProgress = vi.fn();
    await withWire(
      (_request, response) => {
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        response.end(chunk('未完成', 'stop') + 'data: [DONE]\n');
      },
      async (baseUrl, manager) => {
        await expect(manager.start(taskInput(baseUrl), onProgress)).resolves.toEqual({
          identity,
          kind: 'failed',
          code: 'PROVIDER_STREAM_INTERRUPTED',
        });
      },
    );
    expect(onProgress).toHaveBeenCalledExactlyOnceWith({
      kind: 'progress',
      identity,
      textDelta: '未完成',
    });
  });

  it('settles cancellation during a partial stream and aborts the underlying connection', async () => {
    let disconnected = false;
    await withWire(
      (_request, response) => {
        response.once('close', () => {
          disconnected = true;
        });
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        response.write(chunk('进行中', null));
      },
      async (baseUrl, manager) => {
        const onProgress = vi.fn(() => manager.cancel(scope, taskId));
        await expect(manager.start(taskInput(baseUrl), onProgress)).resolves.toEqual({
          identity,
          kind: 'cancelled',
          reason: 'user',
        });
        expect(onProgress).toHaveReturnedWith(true);
        await vi.waitFor(() => expect(disconnected).toBe(true), { timeout: 2000 });
      },
    );
  });
});
