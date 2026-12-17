import type { ContextCapture, EffectiveContext } from '../../translation/context-types';
import type {
  TaskOutcome,
  TaskProgress,
  TranslationTaskIdentity,
} from '../../translation/task-contract';
import type { DraftSnapshot } from './editor-contract';
import type { DraftTask, DraftTransaction, DraftWriteResult } from './draft-transaction';
import type { DraftUndo } from './undo';

export interface EditorTaskBinding {
  readonly signal: AbortSignal;
  readonly transaction: DraftTransaction;
  readonly undo: DraftUndo;
  canAccess(): boolean;
  capture(): { readonly snapshot: DraftSnapshot; readonly context: ContextCapture } | undefined;
  dispose(): void;
}

export interface EditorTaskRequest {
  readonly identity: TranslationTaskIdentity;
  readonly draft: string;
  readonly context: ContextCapture;
}

export interface EditorTaskChannel {
  readonly signal: AbortSignal;
  readonly taskId: string;
  request(
    request: EditorTaskRequest,
    cancel: AbortSignal,
    progress: (update: TaskProgress) => void,
  ): Promise<TaskOutcome | undefined>;
  dispose(): void;
}

type PreviewResult = Extract<TaskOutcome, { kind: 'complete'; mode: 'preview-before-replace' }>;
type InstantResult = Extract<TaskOutcome, { kind: 'complete'; mode: 'instant-replace' }>;
type TaskResult =
  | { readonly kind: 'applied'; readonly contextCount: number }
  | { readonly kind: 'refused' | 'unconfirmed' | 'disconnected' }
  | {
      readonly kind: 'preview';
      readonly original: string;
      readonly translation: string;
      readonly context: EffectiveContext;
    }
  | Extract<TaskOutcome, { kind: 'failed' | 'cancelled' }>;

interface CurrentTask {
  readonly binding: EditorTaskBinding;
  readonly channel: EditorTaskChannel;
  readonly lifetime: AbortController;
  readonly task: DraftTask;
  cancelled?: true;
  hasUndo?: boolean;
  preview?: PreviewResult;
}

/** One instance owns the active transaction and the current Undo for one composer. */
export class EditorTask {
  private current: CurrentTask | undefined;

  async start(
    binding: EditorTaskBinding,
    channel: EditorTaskChannel,
    onProgress: (update: TaskProgress) => void,
  ): Promise<TaskResult> {
    this.clear();
    const captured = !channel.signal.aborted && binding.canAccess() ? binding.capture() : undefined;
    if (!captured || binding.signal.aborted || !binding.canAccess()) {
      channel.dispose();
      binding.dispose();
      return { kind: 'refused' };
    }
    const { snapshot, context } = captured;
    const identity = { scope: snapshot.scope, taskId: channel.taskId };
    if (!snapshot.text.trim()) {
      channel.dispose();
      binding.dispose();
      return { kind: 'failed', identity, code: 'NO_DRAFT' };
    }

    const lifetime = new AbortController();
    const task: DraftTask = {
      snapshot,
      taskId: identity.taskId,
      canAccess: () => !channel.signal.aborted && binding.canAccess(),
      isCurrent: (candidate) =>
        this.current === active &&
        candidate.scope === identity.scope &&
        candidate.taskId === identity.taskId,
    };
    const active: CurrentTask = { binding, channel, lifetime, task };
    this.current = active;
    const lost = () => {
      if (this.current === active) this.clear();
    };
    binding.signal.addEventListener('abort', lost, { signal: lifetime.signal });
    channel.signal.addEventListener('abort', lost, { signal: lifetime.signal });

    const outcome = await channel.request(
      { identity, draft: snapshot.text, context },
      lifetime.signal,
      (update) => {
        if (task.isCurrent(update.identity) && task.canAccess()) onProgress(update);
      },
    );
    if (active.cancelled) return { kind: 'cancelled', reason: 'user', identity };
    if (
      !outcome ||
      !task.isCurrent(outcome.identity) ||
      channel.signal.aborted ||
      binding.signal.aborted
    ) {
      lost();
      return { kind: 'disconnected' };
    }
    if (outcome.kind !== 'complete') {
      lost();
      return outcome;
    }
    if (outcome.mode === 'instant-replace') {
      return this.commit(active, outcome, 'instant', outcome.contextCount);
    }
    active.preview = outcome;
    return {
      kind: 'preview',
      original: snapshot.text,
      translation: outcome.text,
      context: outcome.context,
    };
  }

  async confirm(): Promise<TaskResult> {
    const active = this.current;
    if (!active?.preview) return { kind: 'refused' };
    const outcome = active.preview;
    delete active.preview;
    return this.commit(active, outcome, 'confirm', outcome.context.length);
  }

  async undo(): Promise<DraftWriteResult['kind']> {
    const active = this.current;
    if (!active?.hasUndo) return 'refused';
    active.hasUndo = false;
    const result = await active.binding.undo.run();
    if (this.current === active) this.clear();
    return result.kind;
  }

  cancel(): void {
    if (this.current) this.current.cancelled = true;
    this.clear();
  }

  private clear(): void {
    const active = this.current;
    if (!active) return;
    this.current = undefined;
    active.lifetime.abort();
    active.binding.undo.clear();
    active.channel.dispose();
    active.binding.dispose();
  }

  private async commit(
    active: CurrentTask,
    outcome: InstantResult | PreviewResult,
    intent: 'instant' | 'confirm',
    contextCount: number,
  ): Promise<TaskResult> {
    const { binding, task } = active;
    const result = await binding.transaction.commit(task, outcome, intent);
    if (this.current === active) {
      if (result.kind === 'applied') {
        active.hasUndo = true;
        binding.undo.remember(result.write);
      } else {
        this.clear();
      }
    }
    return result.kind === 'applied' ? { kind: 'applied', contextCount } : { kind: result.kind };
  }
}
