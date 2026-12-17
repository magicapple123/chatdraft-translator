import { composeTranslationPrompt, PromptError } from './prompt-composer';
import type { TranslationProvider } from './provider';
import { ProviderError } from './provider-errors';
import type {
  CancelTranslationReason,
  ComposerScope,
  ObserveTaskProgress,
  StartTranslationTask,
  TaskOutcome,
  TaskTerminalState,
  TranslationTaskIdentity,
} from './task-contract';

interface InFlightTask {
  readonly identity: TranslationTaskIdentity;
  readonly controller: AbortController;
  readonly expiresAt: number;
  readonly resolve: (outcome: TaskOutcome) => void;
  timer: ReturnType<typeof setTimeout> | undefined;
}

const maxTaskTimeoutMs = 120_000;

function scopeKey({ tabId, frameId, documentId, composerId }: ComposerScope): string {
  return JSON.stringify([tabId, frameId, documentId, composerId]);
}

export class TranslationTaskManager {
  private readonly active = new Map<string, InFlightTask>();

  constructor(private readonly provider: TranslationProvider) {}

  start(input: StartTranslationTask, observer?: ObserveTaskProgress): Promise<TaskOutcome> {
    const { tabId, frameId, documentId, composerId } = input.scope;
    const scope = Object.freeze({ tabId, frameId, documentId, composerId });
    const identity = Object.freeze({ scope, taskId: input.taskId });
    const key = scopeKey(scope);
    return new Promise((resolve) => {
      const previous = this.active.get(key);
      const task: InFlightTask = {
        identity,
        controller: new AbortController(),
        expiresAt: performance.now() + input.timeoutMs,
        resolve,
        timer: undefined,
      };

      this.active.set(key, task);
      if (previous) this.settle(key, previous, { kind: 'cancelled', reason: 'superseded' }, true);
      // Abort handlers can synchronously reenter cancellation or start another task.
      if (this.active.get(key) !== task) return;

      const { timeoutMs } = input;
      if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > maxTaskTimeoutMs) {
        this.settle(key, task, { kind: 'failed', code: 'PROVIDER_INVALID_CONFIGURATION' });
        return;
      }
      task.timer = setTimeout(() => this.expire(key, task), timeoutMs);
      void this.run(key, task, input, observer);
    });
  }

  cancel(scope: ComposerScope, taskId: string, reason: CancelTranslationReason = 'user'): boolean {
    const key = scopeKey(scope);
    const task = this.active.get(key);
    if (task?.identity.taskId !== taskId) return false;
    this.settle(key, task, { kind: 'cancelled', reason }, true);
    return true;
  }

  private async run(
    key: string,
    task: InFlightTask,
    input: StartTranslationTask,
    observer: ObserveTaskProgress | undefined,
  ): Promise<void> {
    try {
      const { mode, timeoutMs } = input;
      const { messages, context } = composeTranslationPrompt(input);
      if (!this.canContinue(key, task)) return;
      const { configurationId, configurationRevision, baseUrl, apiKey, model } = input.provider;
      const result = await this.provider.translate(
        { configurationId, configurationRevision, baseUrl, apiKey, model, messages },
        {
          signal: task.controller.signal,
          timeoutMs,
          onProgress: ({ textDelta }) => {
            if (!this.canContinue(key, task)) return;
            try {
              observer?.({ kind: 'progress', identity: task.identity, textDelta });
            } catch {
              // Presentation failure cannot settle the translation.
            }
          },
        },
      );
      if (!this.canContinue(key, task)) return;

      const completion = { kind: 'complete' as const, text: result.text };
      this.settle(
        key,
        task,
        mode === 'preview-before-replace'
          ? { ...completion, mode, context }
          : { ...completion, mode, contextCount: context.length },
      );
    } catch (error) {
      if (!this.canContinue(key, task)) return;
      const code =
        error instanceof PromptError || error instanceof ProviderError
          ? error.code
          : 'PROVIDER_INVALID_RESPONSE';
      this.settle(key, task, { kind: 'failed', code });
    }
  }

  private canContinue(key: string, task: InFlightTask): boolean {
    if (this.active.get(key) !== task) return false;
    if (performance.now() < task.expiresAt) return true;
    this.expire(key, task);
    return false;
  }

  private expire(key: string, task: InFlightTask): void {
    if (this.active.get(key) === task) {
      this.settle(key, task, { kind: 'failed', code: 'PROVIDER_TIMEOUT' }, true);
    }
  }

  private settle(
    key: string,
    task: InFlightTask,
    terminal: TaskTerminalState,
    abort = false,
  ): void {
    if (this.active.get(key) === task) this.active.delete(key);
    clearTimeout(task.timer);
    task.resolve({ ...terminal, identity: task.identity });
    if (abort) task.controller.abort();
  }
}
