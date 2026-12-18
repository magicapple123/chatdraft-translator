import type {
  DraftSnapshot,
  EditorBinding,
  EditorReplaceStart,
  NativeEditorCommand,
} from './editor-contract';

/**
 * Narrow internal surface of EditorSession used by this friend module. The session hands
 * itself in through a structural cast; nothing here is re-exported.
 */
export interface NativeEditSource {
  readonly binding: EditorBinding;
  readonly lifetime: AbortController;
  readonly observer: MutationObserver;
  readonly composing: boolean;
  readonly pendingHost: unknown;
  pendingInput: unknown;
  capture(): DraftSnapshot | undefined;
  recordMutations(records: MutationRecord[], ownEdit?: boolean): void;
  invalidateDraft(): void;
}

function settleNativeEdit(
  source: NativeEditSource,
  command: NativeEditorCommand,
  text: string,
  canWrite: () => boolean,
): Promise<DraftSnapshot | undefined> {
  const view = source.binding.access.element.ownerDocument.defaultView;
  const { conversationId } = source.binding;
  return new Promise((resolve) => {
    if (!view) {
      command.done(false);
      resolve(undefined);
      return;
    }
    // A rich editor keeps updating after its first render (for example a style attribute
    // for the auto-growing composer). Wait for a quiet window so those late mutations do
    // not invalidate the just-recorded revision and clear Undo.
    const quietMs = 600;
    let lastChange = view.performance.now();
    let revision = -1;
    const deadline = lastChange + 2500;
    const tick = () => {
      const current = source.capture();
      const accepted =
        current !== undefined &&
        current.text === text &&
        current.conversationId === conversationId &&
        source.binding.currentConversation() === conversationId &&
        source.binding.isEligible() &&
        canWrite() &&
        !source.composing &&
        !source.lifetime.signal.aborted;
      if (!accepted) {
        command.done(false);
        resolve(undefined);
        return;
      }
      const now = view.performance.now();
      if (current.revision !== revision) {
        revision = current.revision;
        lastChange = now;
      }
      if (now - lastChange >= quietMs) {
        command.done(true);
        resolve(current);
        return;
      }
      if (now >= deadline) {
        command.done(false);
        resolve(undefined);
        return;
      }
      view.requestAnimationFrame(tick);
    };
    view.requestAnimationFrame(tick);
  });
}

/**
 * A native command edit is tried only after a synthetic beforeinput was not taken by the
 * host. The command fires real input events (accepted while collecting); the session then
 * waits for the host to settle and verifies the rendered text before applying it.
 */
export function startNativeEdit(
  source: NativeEditSource,
  expectedText: string,
  text: string,
  canWrite: () => boolean,
): EditorReplaceStart {
  const { access } = source.binding;
  if (
    !access.replaceNative ||
    source.pendingInput ||
    source.pendingHost ||
    source.composing ||
    source.lifetime.signal.aborted ||
    !canWrite()
  ) {
    return { kind: 'refused' };
  }
  const base = source.capture();
  if (!base || base.text !== expectedText) return { kind: 'refused' };
  const pending = { observed: false, collecting: true };
  source.pendingInput = pending;
  let command: NativeEditorCommand | undefined;
  try {
    command = access.replaceNative(text, expectedText);
  } catch {
    command = undefined;
  } finally {
    pending.collecting = false;
    source.pendingInput = undefined;
  }
  if (!command) {
    source.invalidateDraft();
    return { kind: 'refused' };
  }
  // Drop the records produced by this command: they are this edit's own mutations.
  source.recordMutations(source.observer.takeRecords(), true);
  source.invalidateDraft();
  return {
    kind: 'native-pending',
    settled: settleNativeEdit(source, command, text, canWrite),
  };
}
