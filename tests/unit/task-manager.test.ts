import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProviderError } from '../../src/translation/provider-errors';
import type {
  RequestControls,
  TranslationProvider,
  TranslationRequest,
} from '../../src/translation/provider';
import type { ComposerScope, StartTranslationTask } from '../../src/translation/task-contract';
import { TranslationTaskManager } from '../../src/translation/task-manager';

const scope: ComposerScope = { tabId: 4, frameId: 0, documentId: 'doc-1', composerId: 'editor-1' };
const base: StartTranslationTask = {
  scope,
  taskId: 'task-1',
  mode: 'instant-replace',
  draft: 'See you tomorrow.',
  context: { kind: 'omitted' },
  targetLanguage: 'zh-Hans',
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

describe('scoped translation tasks', () => {
  it('installs new ownership before abort, settles the old promise and ignores late progress and success', async () => {
    const { manager, call } = controllableProvider();
    const firstObserver = vi.fn();
    const newObserver = vi.fn();
    const first = manager.start(base, firstObserver);
    const obsolete = call(0);
    obsolete.controls.onProgress?.({ kind: 'translation.progress', textDelta: 'first progress' });

    const cancelObsolete = vi.fn(() => manager.cancel(scope, base.taskId));
    obsolete.controls.signal?.addEventListener('abort', cancelObsolete);
    const latest = manager.start({ ...base, taskId: 'task-2' }, newObserver);

    await expect(first).resolves.toEqual({
      kind: 'cancelled',
      reason: 'superseded',
      identity: { scope, taskId: base.taskId },
    });
    expect(cancelObsolete).toHaveReturnedWith(false);
    expect(obsolete.controls.signal?.aborted).toBe(true);
    obsolete.controls.onProgress?.({ kind: 'translation.progress', textDelta: 'late delta' });
    obsolete.complete('late reply');
    await Promise.resolve();
    expect(firstObserver).toHaveBeenCalledExactlyOnceWith({
      kind: 'progress',
      identity: { scope, taskId: base.taskId },
      textDelta: 'first progress',
    });

    call(1).controls.onProgress?.({ kind: 'translation.progress', textDelta: '再' });
    call(1).complete('再见');
    await expect(latest).resolves.toEqual({
      kind: 'complete',
      mode: 'instant-replace',
      identity: { scope, taskId: 'task-2' },
      text: '再见',
      contextCount: 0,
    });
    expect(newObserver).toHaveBeenCalledExactlyOnceWith({
      kind: 'progress',
      identity: { scope, taskId: 'task-2' },
      textDelta: '再',
    });
  });

  it('reports the effective context message count on an instant success', async () => {
    const { manager, call } = controllableProvider();
    const context = {
      kind: 'available' as const,
      messages: [
        { id: 'message-1', order: 1, role: 'other' as const, text: 'Earlier message' },
        { id: 'message-2', order: 2, role: 'self' as const, text: 'Newest message' },
      ],
    };
    const task = manager.start({ ...base, context });
    call(0).complete('Translated');
    await expect(task).resolves.toEqual({
      kind: 'complete',
      mode: 'instant-replace',
      identity: { scope, taskId: base.taskId },
      text: 'Translated',
      contextCount: 2,
    });
  });

  it('honors a reentrant invalidation of the newly claimed slot before dispatch', async () => {
    const { manager, call, calls } = controllableProvider();
    const old = manager.start(base);
    const invalidate = vi.fn(() => manager.cancel(scope, 'task-2', 'scope-invalidated'));
    call(0).controls.signal?.addEventListener('abort', invalidate);

    const reentrant = manager.start({ ...base, taskId: 'task-2' });
    await expect(old).resolves.toMatchObject({ kind: 'cancelled', reason: 'superseded' });
    await expect(reentrant).resolves.toEqual({
      kind: 'cancelled',
      reason: 'scope-invalidated',
      identity: { scope, taskId: 'task-2' },
    });
    expect(invalidate).toHaveReturnedWith(true);
    expect(calls).toHaveLength(1);
  });

  it('keeps different tab, frame, document and composer slots independent', async () => {
    const { manager, calls } = controllableProvider();
    const scopes = [
      scope,
      { ...scope, tabId: 5 },
      { ...scope, frameId: 1 },
      { ...scope, documentId: 'doc-2' },
      { ...scope, composerId: 'editor-2' },
    ];
    const outcomes = scopes.map((scope) => manager.start({ ...base, scope }));

    expect(manager.cancel({ ...scope, documentId: 'doc-3' }, base.taskId)).toBe(false);
    expect(manager.cancel(scope, 'other-task')).toBe(false);
    expect(manager.cancel(scope, base.taskId, 'scope-invalidated')).toBe(true);
    expect(manager.cancel(scope, base.taskId)).toBe(false);

    calls.slice(1).forEach((request, index) => {
      expect(request.controls.signal?.aborted).toBe(false);
      request.complete('result ' + String(index + 1));
    });
    expect(await Promise.all(outcomes)).toEqual(
      scopes.map((scope, index) => ({
        identity: { scope, taskId: base.taskId },
        ...(index === 0
          ? { kind: 'cancelled', reason: 'scope-invalidated' }
          : {
              kind: 'complete',
              mode: 'instant-replace',
              text: 'result ' + String(index),
              contextCount: 0,
            }),
      })),
    );
  });

  it('enforces a deadline even when the Provider never acknowledges abort', async () => {
    vi.useFakeTimers();
    const { manager, call } = controllableProvider();
    const observer = vi.fn();
    const task = manager.start({ ...base, timeoutMs: 10 }, observer);
    const request = call(0);

    await vi.advanceTimersByTimeAsync(10);
    await expect(task).resolves.toEqual({
      kind: 'failed',
      code: 'PROVIDER_TIMEOUT',
      identity: { scope, taskId: base.taskId },
    });
    expect(request.controls.signal?.aborted).toBe(true);
    const fresh = manager.start({ ...base, taskId: 'fresh' });
    request.reject(new Error('raw late diagnostic'));
    request.controls.onProgress?.({ kind: 'translation.progress', textDelta: 'obsolete' });
    await Promise.resolve();
    expect(observer).not.toHaveBeenCalled();
    expect(manager.cancel(scope, 'fresh')).toBe(true);
    await expect(fresh).resolves.toMatchObject({ kind: 'cancelled', reason: 'user' });
  });

  it('preserves terminal success if a progress observer throws and drops progress after cleanup', async () => {
    const { manager, call } = controllableProvider();
    const observer = vi.fn(() => {
      throw new Error('disconnected view');
    });
    const task = manager.start({ ...base, mode: 'preview-before-replace' }, observer);
    const request = call(0);
    request.controls.onProgress?.({ kind: 'translation.progress', textDelta: '明' });
    request.complete('明天见');
    await expect(task).resolves.toEqual({
      kind: 'complete',
      mode: 'preview-before-replace',
      text: '明天见',
      context: [],
      identity: { scope, taskId: base.taskId },
    });
    request.controls.onProgress?.({ kind: 'translation.progress', textDelta: 'late delta' });
    expect(observer).toHaveBeenCalledTimes(1);
    expect(manager.cancel(scope, base.taskId)).toBe(false);
  });

  it.each([
    [new ProviderError('PROVIDER_AUTHENTICATION_FAILED'), 'PROVIDER_AUTHENTICATION_FAILED'],
    [new Error('raw diagnostic with synthetic-secret'), 'PROVIDER_INVALID_RESPONSE'],
  ])('returns a sanitized code for a Provider failure (%s)', async (error, code) => {
    const { manager, call } = controllableProvider();
    const task = manager.start(base);
    call(0).reject(error);
    await expect(task).resolves.toEqual({
      kind: 'failed',
      code,
      identity: { scope, taskId: base.taskId },
    });
  });

  it.each([
    [{ draft: '\n  ' }, 'NO_DRAFT'],
    [{ draft: '中文'.repeat(2000) }, 'DRAFT_TOO_LONG'],
    [{ timeoutMs: 120_001 }, 'PROVIDER_INVALID_CONFIGURATION'],
  ])('refuses an invalid start before dispatch (%p)', async (invalid, code) => {
    const { manager, calls } = controllableProvider();
    await expect(manager.start({ ...base, ...invalid })).resolves.toEqual({
      kind: 'failed',
      code,
      identity: { scope, taskId: base.taskId },
    });
    expect(calls).toHaveLength(0);
  });
});
