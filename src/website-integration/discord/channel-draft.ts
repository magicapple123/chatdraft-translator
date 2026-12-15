import type { ComposerScope } from '../../translation/task-contract';
import { captureConversation } from '../context/capture-conversation';
import { DraftTransaction } from '../editor/draft-transaction';
import { EditorSession } from '../editor/editor-session';
import type { EditorTaskBinding } from '../editor/editor-task';
import type { HostEditLeases } from '../editor/host-edit';
import { DraftUndo } from '../editor/undo';
import { discordChannelContext } from './channel-context';
import { bindDiscordChannel } from './channel-surface';
import { discordChannelDraft, discordChannelSelectionDraft } from './draft-access';
import type { SlateTextSelection } from './slate-selection';

interface DiscordDraftInvocation {
  readonly editor: HTMLElement;
  readonly scope: ComposerScope;
  readonly leases: HostEditLeases;
  readonly channelSignal: AbortSignal;
  readonly messageLimit: number;
  readonly selection?: SlateTextSelection;
  isCurrent(): boolean;
  idle(): boolean;
}

export function bindDiscordDraft(
  invocation: DiscordDraftInvocation,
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
  const surface = bindDiscordChannel(document);
  if (surface?.editor !== editor) {
    surface?.dispose();
    return undefined;
  }
  const url = document.URL;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const binding = invocation.selection
    ? discordChannelSelectionDraft(surface, scope, leases, invocation.selection)
    : discordChannelDraft(surface, scope, leases);
  if (!binding) {
    surface.dispose();
    return undefined;
  }
  const { access } = binding;
  const context = invocation.selection ? undefined : discordChannelContext(surface);
  const canAccess = () =>
    !signal.aborted &&
    !channelSignal.aborted &&
    document.URL === url &&
    invocation.isCurrent() &&
    surface.isCurrent();
  const session = new EditorSession({
    ...binding,
    access: invocation.selection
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
      if (!snapshot || (!invocation.selection && snapshot.text.includes('\n'))) return undefined;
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
