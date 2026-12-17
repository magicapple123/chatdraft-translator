import type { SiteDraftInvocation } from '../sites/contract';
import { captureConversation } from '../context/capture-conversation';
import { DraftTransaction } from '../editor/draft-transaction';
import { EditorSession } from '../editor/editor-session';
import type { EditorTaskBinding } from '../editor/editor-task';
import { DraftUndo } from '../editor/undo';
import { facebookDraftBinding } from './access';
import { facebookContext } from './context';
import { bindFacebookSurface } from './surface';

/**
 * Bind the focused Facebook/Messenger composer through the shared verified draft
 * transaction. Everything fails closed on ambiguity or stale state.
 * FIXTURE-ONLY: unverified against the real site.
 */
export function bindFacebookDraft(invocation: SiteDraftInvocation): EditorTaskBinding | undefined {
  const { editor, scope, leases, channelSignal, messageLimit } = invocation;
  if (
    scope.frameId !== 0 ||
    channelSignal.aborted ||
    !invocation.isCurrent() ||
    !invocation.idle()
  ) {
    return undefined;
  }
  const document = editor.ownerDocument;
  const surface = bindFacebookSurface(document);
  if (surface?.editor !== editor) {
    surface?.dispose();
    return undefined;
  }
  const url = document.URL;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const binding = facebookDraftBinding(surface, scope, leases);
  const context = surface.transcript ? facebookContext(surface) : undefined;
  const { access } = binding;
  const canAccess = () =>
    !signal.aborted &&
    !channelSignal.aborted &&
    document.URL === url &&
    invocation.isCurrent() &&
    surface.isCurrent();
  const session = new EditorSession({
    ...binding,
    access,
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
      if (!snapshot) return undefined;
      return {
        snapshot,
        context: context
          ? captureConversation(session, snapshot, context, messageLimit)
          : { kind: 'omitted' },
      };
    },
    dispose,
  };
}
