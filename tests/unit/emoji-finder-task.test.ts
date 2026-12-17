import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProviderError } from '../../src/translation/provider-errors';
import type {
  RequestControls,
  TranslationProvider,
  TranslationRequest,
} from '../../src/translation/provider';
import type { ComposerScope, StartFindEmojiTask } from '../../src/translation/task-contract';
import { TranslationTaskManager } from '../../src/translation/task-manager';

const scope: ComposerScope = { tabId: 4, frameId: 0, documentId: 'doc-1', composerId: 'editor-1' };
const base: StartFindEmojiTask = {
  scope,
  taskId: 'emoji-1',
  operation: 'find-emoji',
  mode: 'emoji-candidates',
  request: '尴尬又不失礼貌的微笑',
  locale: 'zh-CN',
  provider: {
    configurationId: 'fixture',
    configurationRevision: 5,
    model: 'fixture',
    baseUrl: 'https://provider.example',
    apiKey: 'synthetic-secret',
  },
  timeoutMs: 10_000,
};

interface Pending {
  readonly request: TranslationRequest;
  readonly controls: RequestControls;
  complete(text: string): void;
  reject(error: Error): void;
}

function controllable() {
  const calls: Pending[] = [];
  const provider: TranslationProvider = {
    translate(request, controls) {
      return new Promise((resolve, reject) => {
        calls.push({
          request,
          controls,
          complete: (text) => resolve({ kind: 'translation.completed', text }),
          reject,
        });
      });
    },
  };
  return { manager: new TranslationTaskManager(provider), calls };
}

afterEach(() => vi.useRealTimers());

describe('emoji finder tasks', () => {
  it('sends only the description and returns validated candidates', async () => {
    const { manager, calls } = controllable();
    const task = manager.startFindEmoji(base);
    const pending = calls[0];
    if (!pending) throw new Error('missing provider call');
    expect(pending.request.messages[0]?.content).toContain('Simplified Chinese');
    expect(JSON.parse(pending.request.messages[1]?.content ?? '{}')).toEqual({
      description: base.request,
    });
    expect(pending.request.messages[1]?.content).not.toContain('synthetic-secret');
    pending.complete(
      JSON.stringify({
        candidates: [
          { emoji: '😅', label: '尴尬又不失礼貌的微笑' },
          { emoji: 'not emoji', label: 'bad' },
          { emoji: '😅', label: '重复' },
        ],
      }),
    );
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'complete',
      mode: 'emoji-candidates',
      candidates: [{ emoji: '😅', label: '尴尬又不失礼貌的微笑' }],
    });
  });

  it('treats zero valid candidates as a no-match completion', async () => {
    const { manager, calls } = controllable();
    const task = manager.startFindEmoji(base);
    calls[0]?.complete('{"candidates":[]}');
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'complete',
      mode: 'emoji-candidates',
      candidates: [],
    });
  });

  it.each(['not json', '{"items":[]}', '{"candidates":"😊"}', '   '])(
    'fails closed on invalid model output (%s)',
    async (raw) => {
      const { manager, calls } = controllable();
      const task = manager.startFindEmoji(base);
      calls[0]?.complete(raw);
      await expect(task).resolves.toEqual({
        identity: { scope, taskId: base.taskId },
        kind: 'failed',
        code: 'PROVIDER_INVALID_RESPONSE',
      });
    },
  );

  it('rejects an empty description and maps provider failures without leaking text', async () => {
    const { manager, calls } = controllable();
    await expect(manager.startFindEmoji({ ...base, request: '  \n ' })).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'failed',
      code: 'EMPTY_REQUEST',
    });
    expect(calls).toHaveLength(0);

    const failing = manager.startFindEmoji({ ...base, taskId: 'emoji-2' });
    calls[0]?.reject(new ProviderError('PROVIDER_RATE_LIMITED'));
    await expect(failing).resolves.toEqual({
      identity: { scope, taskId: 'emoji-2' },
      kind: 'failed',
      code: 'PROVIDER_RATE_LIMITED',
    });
  });

  it('times out with the original identity', async () => {
    vi.useFakeTimers();
    const { manager, calls } = controllable();
    const task = manager.startFindEmoji({ ...base, taskId: 'emoji-timeout', timeoutMs: 10 });
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(10);
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: 'emoji-timeout' },
      kind: 'failed',
      code: 'PROVIDER_TIMEOUT',
    });
  });
});
