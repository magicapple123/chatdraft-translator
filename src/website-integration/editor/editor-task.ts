import type { TaskProgress } from '../../translation/task-contract';
import type {
  EditorTaskBinding,
  EditorTaskChannel,
  InstantResult,
  PendingSuggestion,
  PreviewResult,
  SuggestionContext,
  SuggestionOutcome,
  TaskResult,
} from './editor-task-contract';
import type { DraftTask, DraftWriteResult } from './draft-transaction';

export type {
  EditorTaskBinding,
  EditorTaskChannel,
  EditorTaskRequest,
  LastSuggestion,
  SuggestionContext,
  TaskResult,
} from './editor-task-contract';

interface CurrentTask {
  readonly binding: EditorTaskBinding;
  readonly channel: EditorTaskChannel;
  readonly lifetime: AbortController;
  readonly task: DraftTask;
  cancelled?: true;
  hasUndo?: boolean;
  preview?: PreviewResult;
  pending?: PendingSuggestion;
}

/** One instance owns the active transaction and the current Undo for one composer. */
export class EditorTask {
  private current: CurrentTask | undefined;

  async start(
    binding: EditorTaskBinding,
    channel: EditorTaskChannel,
    onProgress: (update: TaskProgress) => void,
    suggestion?: SuggestionContext,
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

    let request: string | undefined;
    let previousSuggestion: string | undefined;
    if (suggestion !== undefined) {
      const last = suggestion.last;
      if (
        last !== undefined &&
        last.conversationId === snapshot.conversationId &&
        last.previous === snapshot.text
      ) {
        request = last.request;
        previousSuggestion = snapshot.text;
      } else {
        request = snapshot.text;
      }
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
      {
        identity,
        draft: snapshot.text,
        context,
        operation: suggestion === undefined ? 'translate' : 'suggest-reply',
        ...(request !== undefined && { request }),
        ...(previousSuggestion !== undefined && { previousSuggestion }),
      },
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
    if (outcome.mode === 'suggestion-direct' || outcome.mode === 'suggestion-candidates') {
      if (suggestion === undefined || request === undefined) {
        lost();
        return { kind: 'refused' };
      }
      return this.handleSuggestion(active, outcome, request);
    }
    if (outcome.mode === 'emoji-candidates') {
      lost();
      return { kind: 'refused' };
    }
    if (suggestion !== undefined) {
      lost();
      return { kind: 'refused' };
    }
    if (outcome.mode === 'instant-replace') {
      return this.commit(active, outcome, 'instant', outcome.contextCount);
    }
    if (outcome.mode !== 'preview-before-replace') {
      lost();
      return { kind: 'refused' };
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

  async chooseSuggestion(index: number): Promise<TaskResult> {
    const active = this.current;
    const pending = active?.pending;
    if (active === undefined || pending === undefined) return { kind: 'refused' };
    if (!Number.isInteger(index) || index < 0 || index > 2) return { kind: 'refused' };
    const text = pending.suggestions[index];
    if (text === undefined) return { kind: 'refused' };
    delete active.pending;
    const result = await active.binding.transaction.commitSuggestion(active.task, text);
    if (!this.recordWrite(active, result)) {
      return { kind: result.kind === 'applied' ? 'refused' : result.kind };
    }
    return {
      kind: 'suggestion-applied',
      request: pending.request,
      text,
      conversationId: pending.conversationId,
      rephraseable: false,
    };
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

  private async handleSuggestion(
    active: CurrentTask,
    outcome: SuggestionOutcome,
    request: string,
  ): Promise<TaskResult> {
    const { binding, task } = active;
    const conversationId = task.snapshot.conversationId;
    if (outcome.mode === 'suggestion-candidates') {
      active.pending = { request, suggestions: outcome.suggestions, conversationId };
      return {
        kind: 'suggestion-choices',
        original: task.snapshot.text,
        request,
        suggestions: outcome.suggestions,
      };
    }
    const result = await binding.transaction.commitSuggestion(task, outcome.text);
    if (!this.recordWrite(active, result)) {
      return { kind: result.kind === 'applied' ? 'refused' : result.kind };
    }
    return {
      kind: 'suggestion-applied',
      request,
      text: outcome.text,
      conversationId,
      rephraseable: true,
    };
  }

  /** Records a verified suggestion write; clears the active task on refusal or uncertainty. */
  private recordWrite(active: CurrentTask, result: DraftWriteResult): boolean {
    if (this.current === active) {
      if (result.kind === 'applied') {
        active.hasUndo = true;
        active.binding.undo.remember(result.write);
      } else {
        this.clear();
      }
    }
    return result.kind === 'applied';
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
