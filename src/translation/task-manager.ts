import { composeEmojiFinderPrompt } from './emoji-finder-prompt';
import { parseEmojiCandidates } from './emoji-finder-parse';
import { composeTranslationPrompt, PromptError } from './prompt-composer';
import type { CompletedTranslation, ProviderMessage, TranslationProvider } from './provider';
import { ProviderError } from './provider-errors';
import { composeReplySuggestionPrompt } from './reply-suggestion-prompt';
import { parseReplySuggestion, type SuggestionCandidates } from './reply-suggestion-parse';
import type {
  CancelTranslationReason,
  ComposerScope,
  ObserveTaskProgress,
  StartFindEmojiTask,
  StartReplySuggestionTask,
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

interface ProviderInput {
  readonly provider: StartTranslationTask['provider'];
  readonly timeoutMs: number;
}

const maxTaskTimeoutMs = 120_000;

function scopeKey({ tabId, frameId, documentId, composerId }: ComposerScope): string {
  return JSON.stringify([tabId, frameId, documentId, composerId]);
}

export class TranslationTaskManager {
  private readonly active = new Map<string, InFlightTask>();

  constructor(private readonly provider: TranslationProvider) {}

  start(input: StartTranslationTask, observer?: ObserveTaskProgress): Promise<TaskOutcome> {
    return this.launch(input, (key, task) => this.runTranslation(key, task, input, observer));
  }

  startReplySuggestion(
    input: StartReplySuggestionTask,
    observer?: ObserveTaskProgress,
  ): Promise<TaskOutcome> {
    return this.launch(input, (key, task) => this.runSuggestion(key, task, input, observer));
  }

  startFindEmoji(input: StartFindEmojiTask): Promise<TaskOutcome> {
    return this.launch(input, (key, task) => this.runEmoji(key, task, input));
  }

  cancel(scope: ComposerScope, taskId: string, reason: CancelTranslationReason = 'user'): boolean {
    const key = scopeKey(scope);
    const task = this.active.get(key);
    if (task?.identity.taskId !== taskId) return false;
    this.settle(key, task, { kind: 'cancelled', reason }, true);
    return true;
  }

  private launch(
    input: TranslationTaskIdentity & { readonly timeoutMs: number },
    run: (key: string, task: InFlightTask) => Promise<void>,
  ): Promise<TaskOutcome> {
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
      void run(key, task);
    });
  }

  private async runTranslation(
    key: string,
    task: InFlightTask,
    input: StartTranslationTask,
    observer: ObserveTaskProgress | undefined,
  ): Promise<void> {
    try {
      const { mode } = input;
      const { messages, context } = composeTranslationPrompt(input);
      if (!this.canContinue(key, task)) return;
      const result = await this.callProvider(key, task, input, messages, observer);
      if (!result) return;
      const completion = { kind: 'complete' as const, text: result.text };
      this.settle(
        key,
        task,
        mode === 'preview-before-replace'
          ? { ...completion, mode, context }
          : { ...completion, mode, contextCount: context.length },
      );
    } catch (error) {
      this.fail(key, task, error);
    }
  }

  private async runSuggestion(
    key: string,
    task: InFlightTask,
    input: StartReplySuggestionTask,
    observer: ObserveTaskProgress | undefined,
  ): Promise<void> {
    try {
      const { mode } = input;
      const { messages } = composeReplySuggestionPrompt({
        mode,
        request: input.request,
        ...(input.previousSuggestion !== undefined && {
          previousSuggestion: input.previousSuggestion,
        }),
        targetLanguage: input.targetLanguage,
        ...(input.style !== undefined && { style: input.style }),
        context: input.context,
        ...(input.contextLimits !== undefined && { contextLimits: input.contextLimits }),
        ...(input.trustedContextWindowTokens !== undefined && {
          trustedContextWindowTokens: input.trustedContextWindowTokens,
        }),
      });
      if (!this.canContinue(key, task)) return;
      const result = await this.callProvider(key, task, input, messages, observer);
      if (!result) return;
      const parsed = parseReplySuggestion(result.text, mode);
      if (!this.canContinue(key, task)) return;
      this.settle(
        key,
        task,
        mode === 'suggestion-direct'
          ? { kind: 'complete', mode, text: parsed as string }
          : { kind: 'complete', mode, suggestions: parsed as SuggestionCandidates },
      );
    } catch (error) {
      this.fail(key, task, error);
    }
  }

  private async runEmoji(
    key: string,
    task: InFlightTask,
    input: StartFindEmojiTask,
  ): Promise<void> {
    try {
      const { messages } = composeEmojiFinderPrompt({
        description: input.request,
        locale: input.locale,
      });
      if (!this.canContinue(key, task)) return;
      const result = await this.callProvider(key, task, input, messages, undefined);
      if (!result) return;
      const candidates = parseEmojiCandidates(result.text);
      if (!this.canContinue(key, task)) return;
      if (!candidates) {
        this.settle(key, task, { kind: 'failed', code: 'PROVIDER_INVALID_RESPONSE' });
        return;
      }
      this.settle(key, task, { kind: 'complete', mode: 'emoji-candidates', candidates });
    } catch (error) {
      this.fail(key, task, error);
    }
  }

  private async callProvider(
    key: string,
    task: InFlightTask,
    input: ProviderInput,
    messages: readonly ProviderMessage[],
    observer: ObserveTaskProgress | undefined,
  ): Promise<CompletedTranslation | undefined> {
    const { configurationId, configurationRevision, baseUrl, apiKey, model } = input.provider;
    const result = await this.provider.translate(
      { configurationId, configurationRevision, baseUrl, apiKey, model, messages },
      {
        signal: task.controller.signal,
        timeoutMs: input.timeoutMs,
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
    return this.canContinue(key, task) ? result : undefined;
  }

  private fail(key: string, task: InFlightTask, error: unknown): void {
    if (!this.canContinue(key, task)) return;
    const code =
      error instanceof PromptError || error instanceof ProviderError
        ? error.code
        : 'PROVIDER_INVALID_RESPONSE';
    this.settle(key, task, { kind: 'failed', code });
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
