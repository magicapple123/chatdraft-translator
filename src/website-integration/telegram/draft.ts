import type { ComposerScope } from '../../translation/task-contract';
import { captureConversation } from '../context/capture-conversation';
import { DraftTransaction } from '../editor/draft-transaction';
import { EditorSession } from '../editor/editor-session';
import type { EditorTaskBinding } from '../editor/editor-task';
import type { HostEditLeases } from '../editor/host-edit';
import { DraftUndo } from '../editor/undo';
import { telegramDraft } from './access';
import { telegramContext } from './context';
import { bindTelegramSurface } from './surface';

interface TelegramDraftInvocation {
  readonly editor: HTMLElement;
  readonly scope: ComposerScope;
  readonly leases: HostEditLeases;
  readonly channelSignal: AbortSignal;
  readonly messageLimit: number;
  isCurrent(): boolean;
  idle(): boolean;
}

export function bindTelegramDraft(
  invocation: TelegramDraftInvocation,
): EditorTaskBinding | undefined {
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
  const surface = bindTelegramSurface(document);
  if (surface?.editor !== editor) {
    surface?.dispose();
    return undefined;
  }
  const url = document.URL;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const binding = telegramDraft(surface, scope, leases);
  const context = telegramContext(surface);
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
      if (!snapshot || snapshot.text.includes('\n')) return undefined;
      const contextResult = captureConversation(session, snapshot, context, messageLimit);
      return { snapshot, context: contextResult };
    },
    dispose,
  };
}
