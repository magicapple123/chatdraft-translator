import type { SiteDraftInvocation } from '../sites/contract';
import { DraftTransaction } from '../editor/draft-transaction';
import { EditorSession } from '../editor/editor-session';
import type { EditorTaskBinding } from '../editor/editor-task';
import { DraftUndo } from '../editor/undo';
import { instagramCommentDraft, instagramCommentSelectionDraft } from './comment-access';
import { instagramNativeCommentDraft } from './comment-textarea-access';
import { bindInstagramComment } from './comment-surface';

/**
 * Instagram comment composers never expose a reliable transcript: context is
 * always omitted, even when the user enables experimental context. Reply
 * suggestions are not applicable to comment replies; the trusted runtime gates
 * them on the surface feature flag (see the handoff report's shared-change
 * request).
 */
export function bindInstagramCommentDraft(
  invocation: SiteDraftInvocation,
): EditorTaskBinding | undefined {
  const { editor, scope, leases, channelSignal, selection } = invocation;
  if (
    scope.frameId !== 0 ||
    channelSignal.aborted ||
    !invocation.isCurrent() ||
    !invocation.idle()
  ) {
    return undefined;
  }
  const document = editor.ownerDocument;
  const surface = bindInstagramComment(document);
  if (surface?.editor !== editor) {
    surface?.dispose();
    return undefined;
  }
  const url = document.URL;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const nativeField = editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement;
  const binding = nativeField
    ? instagramNativeCommentDraft(surface, scope, selection)
    : selection
      ? instagramCommentSelectionDraft(surface, scope, leases, selection)
      : instagramCommentDraft(surface, scope, leases);
  if (!binding) {
    surface.dispose();
    return undefined;
  }
  const { access } = binding;
  const canAccess = () =>
    !signal.aborted &&
    !channelSignal.aborted &&
    document.URL === url &&
    invocation.isCurrent() &&
    surface.isCurrent();
  const session = new EditorSession({
    ...binding,
    access:
      selection || nativeField
        ? access
        : {
            ...access,
            canReplace: (text) => !text.includes('\n') && access.canReplace(text),
          },
    currentConversation: () => (canAccess() ? binding.conversationId : undefined),
    isEligible: () => canAccess() && invocation.idle() && binding.isEligible(),
  });
  const transaction = new DraftTransaction(session);
  const undo = new DraftUndo(session, transaction, canAccess);
  const dispose = () => {
    if (signal.aborted) return;
    lifetime.abort();
    undo.clear();
    session.dispose();
    surface.dispose();
  };
  channelSignal.addEventListener('abort', dispose, { once: true, signal });
  document.defaultView?.addEventListener('pagehide', dispose, { signal });
  document.defaultView?.navigation?.addEventListener(
    'currententrychange',
    () => {
      if (!canAccess()) dispose();
    },
    { signal },
  );
  let captured = false;
  return {
    signal,
    transaction,
    undo,
    canAccess,
    capture() {
      if (captured || !canAccess()) return undefined;
      captured = true;
      const snapshot = session.capture();
      if (!snapshot || (!selection && !nativeField && snapshot.text.includes('\n')))
        return undefined;
      return { snapshot, context: { kind: 'omitted' } };
    },
    dispose,
  };
}
