import type { TaskOutcome, TranslationTaskIdentity } from '../../translation/task-contract';
import type { DraftSnapshot } from './editor-contract';
import type { EditorSession } from './editor-session';
import { editorHostTimeoutMs } from './host-edit';

const usableText = /[^\p{White_Space}\p{Default_Ignorable_Code_Point}]/u;

export interface DraftTask {
  readonly snapshot: DraftSnapshot;
  readonly taskId: string;
  readonly canAccess: () => boolean;
  readonly isCurrent: (identity: TranslationTaskIdentity) => boolean;
}

export interface VerifiedDraftWrite {
  readonly original: DraftSnapshot;
  readonly applied: DraftSnapshot;
}

export type DraftWriteResult =
  | { readonly kind: 'applied'; readonly write: VerifiedDraftWrite }
  | { readonly kind: 'refused' }
  | { readonly kind: 'unconfirmed' };

function sameTask(
  task: DraftTask,
  outcome: { readonly identity: TranslationTaskIdentity },
): boolean {
  const { identity } = outcome;
  const scope = task.snapshot.scope;
  return (
    task.taskId === identity.taskId &&
    scope.tabId === identity.scope.tabId &&
    scope.frameId === identity.scope.frameId &&
    scope.documentId === identity.scope.documentId &&
    scope.composerId === identity.scope.composerId
  );
}

export class DraftTransaction {
  private busy = false;
  private readonly verified = new WeakSet<VerifiedDraftWrite>();

  constructor(private readonly session: EditorSession) {}

  async commit(
    task: DraftTask,
    outcome: TaskOutcome | undefined,
    intent: 'instant' | 'confirm',
  ): Promise<DraftWriteResult> {
    if (
      outcome?.kind !== 'complete' ||
      (outcome.mode !== 'instant-replace' && outcome.mode !== 'preview-before-replace') ||
      !sameTask(task, outcome) ||
      !usableText.test(task.snapshot.text) ||
      !usableText.test(outcome.text) ||
      outcome.mode !== (intent === 'instant' ? 'instant-replace' : 'preview-before-replace')
    ) {
      return { kind: 'refused' };
    }
    const canWrite = () => task.canAccess() && task.isCurrent(outcome.identity);
    const result = await this.write(task.snapshot, outcome.text, canWrite);
    if (result.kind === 'applied') this.verified.add(result.write);
    return result;
  }

  /** Writes an already validated reply suggestion through the same verified path. */
  async commitSuggestion(task: DraftTask, text: string): Promise<DraftWriteResult> {
    if (!usableText.test(task.snapshot.text) || !usableText.test(text) || !task.canAccess()) {
      return { kind: 'refused' };
    }
    const identity: TranslationTaskIdentity = {
      scope: task.snapshot.scope,
      taskId: task.taskId,
    };
    const canWrite = () => task.canAccess() && task.isCurrent(identity);
    const result = await this.write(task.snapshot, text, canWrite);
    if (result.kind === 'applied') this.verified.add(result.write);
    return result;
  }

  /** Writes an already composed new draft, such as an emoji inserted at the caret. */
  async commitText(task: DraftTask, text: string): Promise<DraftWriteResult> {
    if (!usableText.test(text) || !task.canAccess()) return { kind: 'refused' };
    const identity: TranslationTaskIdentity = {
      scope: task.snapshot.scope,
      taskId: task.taskId,
    };
    const canWrite = () => task.canAccess() && task.isCurrent(identity);
    const result = await this.write(task.snapshot, text, canWrite);
    if (result.kind === 'applied') this.verified.add(result.write);
    return result;
  }

  /** Restoration uses the original session and an independently verified post-write snapshot. */
  async restore(write: VerifiedDraftWrite, canAccess: () => boolean): Promise<DraftWriteResult> {
    if (!this.verified.delete(write)) return { kind: 'refused' };
    return this.write(write.applied, write.original.text, canAccess);
  }

  private async write(
    expected: DraftSnapshot,
    text: string,
    canWrite: () => boolean,
  ): Promise<DraftWriteResult> {
    if (this.busy) return { kind: 'refused' };
    this.busy = true;
    try {
      if (!canWrite()) return { kind: 'refused' };
      const edit = this.session.replace(expected, text, canWrite);
      if (edit.kind === 'refused') return edit;
      if (edit.kind === 'host-pending') {
        const written = await edit.settled;
        if (written && canWrite() && this.session.matches(written)) {
          return {
            kind: 'applied',
            write: Object.freeze({ original: expected, applied: written }),
          };
        }
        if (!canWrite()) return { kind: 'unconfirmed' };
        // A real rich editor (Telegram Web A's ProseMirror) can ignore the synthetic
        // beforeinput. Try the host's native command path once, then verify again.
        const nativeEdit = this.session.nativeReplace(expected.text, text, canWrite);
        if (nativeEdit.kind !== 'native-pending') return { kind: 'unconfirmed' };
        const adopted = await nativeEdit.settled;
        if (!adopted || !canWrite() || !this.session.matches(adopted)) {
          return { kind: 'unconfirmed' };
        }
        const accepted = await this.verifyHostText(text);
        if (!canWrite() || !this.session.matches(adopted) || accepted !== true) {
          return { kind: 'unconfirmed' };
        }
        return { kind: 'applied', write: Object.freeze({ original: expected, applied: adopted }) };
      }
      if (edit.kind !== 'immediate') return { kind: 'unconfirmed' };
      const written = edit.snapshot;
      if (!this.session.matches(written)) return { kind: 'unconfirmed' };

      const accepted = await this.verifyHostText(text);
      if (!canWrite() || !this.session.matches(written)) return { kind: 'unconfirmed' };
      if (accepted) {
        return { kind: 'applied', write: Object.freeze({ original: expected, applied: written }) };
      }

      const binding = this.session.binding;
      if (
        accepted === false &&
        binding.canRestoreUnconfirmed?.(expected.text) === true &&
        canWrite()
      ) {
        const restored = this.session.replace(written, expected.text, canWrite);
        if (restored.kind === 'immediate') await this.verifyHostText(expected.text);
        if (restored.kind === 'host-pending') await restored.settled;
      }
      return { kind: 'unconfirmed' };
    } finally {
      this.busy = false;
    }
  }

  private async verifyHostText(text: string): Promise<boolean | undefined> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const expired = new Promise<undefined>((resolve) => {
      timer = setTimeout(resolve, editorHostTimeoutMs, undefined);
    });
    try {
      return await Promise.race([this.session.binding.verifyHostText(text), expired]);
    } catch {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }
}
