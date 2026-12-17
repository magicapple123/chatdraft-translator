import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProviderError } from '../../src/translation/provider-errors';
import type {
  RequestControls,
  TranslationProvider,
  TranslationRequest,
} from '../../src/translation/provider';
import type { ComposerScope, StartReplySuggestionTask } from '../../src/translation/task-contract';
import { TranslationTaskManager } from '../../src/translation/task-manager';

const scope: ComposerScope = { tabId: 4, frameId: 0, documentId: 'doc-1', composerId: 'editor-1' };
const message = { id: 'm1', order: 1, role: 'other' as const, text: 'Are you free on Friday?' };
const base: StartReplySuggestionTask = {
  scope,
  taskId: 'task-1',
  operation: 'suggest-reply',
  mode: 'suggestion-candidates',
  request: '帮我回复对方',
  targetLanguage: 'en',
  context: { kind: 'available', messages: [message] },
  contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
  provider: {
    configurationId: 'fixture',
    configurationRevision: 5,
    model: 'fixture',
    baseUrl: 'https://provider.example',
    apiKey: 'synthetic-secret',
  },
  timeoutMs: 10_000,
};

interface PendingRequest {
  readonly request: TranslationRequest;
  readonly controls: RequestControls;
  complete(text: string): void;
  reject(error: Error): void;
}

function controllableProvider() {
  const calls: PendingRequest[] = [];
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
  return {
    manager: new TranslationTaskManager(provider),
    calls,
    call(index: number): PendingRequest {
      const pending = calls[index];
      if (!pending) throw new Error('No Provider call at ' + String(index));
      return pending;
    },
  };
}

afterEach(() => vi.useRealTimers());

describe('reply suggestion tasks', () => {
  it('returns three validated candidates and sends the request with context to the Provider', async () => {
    const { manager, call } = controllableProvider();
    const observer = vi.fn();
    const task = manager.startReplySuggestion(base, observer);
    const pending = call(0);
    expect(pending.request.messages[0]?.content).toContain('Output language: en');
    const payload = JSON.parse(pending.request.messages[1]?.content ?? '{}') as {
      request: string;
      context: { text: string }[];
    };
    expect(payload.request).toBe('帮我回复对方');
    expect(payload.context).toEqual([{ role: 'other', text: message.text, quoted: false }]);
    expect(pending.request.messages[1]?.content).not.toContain('synthetic-secret');

    pending.controls.onProgress?.({ kind: 'translation.progress', textDelta: '[' });
    pending.complete('{"suggestions":["Sure!","Friday works.","Yes, see you then."]}');
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'complete',
      mode: 'suggestion-candidates',
      suggestions: ['Sure!', 'Friday works.', 'Yes, see you then.'],
    });
    expect(observer).toHaveBeenCalledExactlyOnceWith({
      kind: 'progress',
      identity: { scope, taskId: base.taskId },
      textDelta: '[',
    });
  });

  it('returns one trimmed direct reply', async () => {
    const { manager, call } = controllableProvider();
    const task = manager.startReplySuggestion({ ...base, mode: 'suggestion-direct' });
    call(0).complete('  Yes, Friday works for me. \n');
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'complete',
      mode: 'suggestion-direct',
      text: 'Yes, Friday works for me.',
    });
  });

  it.each([
    ['{"suggestions":["Only two","Missing one"]}', 'suggestion-candidates'],
    ['{"suggestions":["Same"," Same ","Other"]}', 'suggestion-candidates'],
    ['not json at all', 'suggestion-candidates'],
    ['   ', 'suggestion-direct'],
  ] as const)('fails closed on invalid model output (%s)', async (raw, mode) => {
    const { manager, call } = controllableProvider();
    const task = manager.startReplySuggestion({ ...base, mode });
    call(0).complete(raw);
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'failed',
      code: 'PROVIDER_INVALID_RESPONSE',
    });
  });

  it('maps Provider failures and drops late progress after settlement', async () => {
    const { manager, call } = controllableProvider();
    const observer = vi.fn();
    const task = manager.startReplySuggestion(base, observer);
    const pending = call(0);
    pending.reject(new ProviderError('PROVIDER_RATE_LIMITED'));
    await expect(task).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'failed',
      code: 'PROVIDER_RATE_LIMITED',
    });
    pending.controls.onProgress?.({ kind: 'translation.progress', textDelta: 'late' });
    expect(observer).not.toHaveBeenCalled();
  });

  it('fails closed without calling the Provider when context is unusable', async () => {
    const { manager, calls } = controllableProvider();
    for (const context of [
      { kind: 'omitted' as const },
      { kind: 'unavailable' as const },
      { kind: 'available' as const, messages: [{ ...message, text: ' \n ' }] },
    ]) {
      await expect(manager.startReplySuggestion({ ...base, context })).resolves.toEqual({
        identity: { scope, taskId: base.taskId },
        kind: 'failed',
        code: 'NO_CONTEXT',
      });
    }
    await expect(manager.startReplySuggestion({ ...base, request: '  ' })).resolves.toMatchObject({
      kind: 'failed',
      code: 'NO_DRAFT',
    });
    expect(calls).toHaveLength(0);
  });

  it('shares the single active slot with translation and keeps scopes isolated', async () => {
    const { manager, call } = controllableProvider();
    const suggestion = manager.startReplySuggestion(base);
    const first = call(0);
    const translate = manager.start({
      ...base,
      taskId: 'translate-1',
      draft: 'See you.',
      context: { kind: 'omitted' },
      targetLanguage: 'zh-Hans',
      mode: 'instant-replace',
      timeoutMs: 10_000,
    });
    await expect(suggestion).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'cancelled',
      reason: 'superseded',
    });
    expect(first.controls.signal?.aborted).toBe(true);

    const otherScope = { ...scope, composerId: 'editor-2' };
    const isolated = manager.startReplySuggestion({ ...base, scope: otherScope });
    call(2).complete('{"suggestions":["A","B","C"]}');
    await expect(isolated).resolves.toMatchObject({
      identity: { scope: otherScope, taskId: base.taskId },
      suggestions: ['A', 'B', 'C'],
    });
    call(1).complete('好的。');
    await expect(translate).resolves.toMatchObject({ kind: 'complete', text: '好的。' });
  });

  it('cancels and times out with the original identity, dropping late success', async () => {
    const { manager, call } = controllableProvider();
    const cancelled = manager.startReplySuggestion(base);
    expect(manager.cancel(scope, base.taskId)).toBe(true);
    call(0).complete('{"suggestions":["A","B","C"]}');
    await expect(cancelled).resolves.toEqual({
      identity: { scope, taskId: base.taskId },
      kind: 'cancelled',
      reason: 'user',
    });

    vi.useFakeTimers();
    const timed = manager.startReplySuggestion({ ...base, taskId: 'task-timeout', timeoutMs: 10 });
    await vi.advanceTimersByTimeAsync(10);
    await expect(timed).resolves.toEqual({
      identity: { scope, taskId: 'task-timeout' },
      kind: 'failed',
      code: 'PROVIDER_TIMEOUT',
    });
  });
});
