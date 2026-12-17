import type { ContextCapture } from '../../translation/context-types';
import type { ComposerScope } from '../../translation/task-contract';
import { captureConversation } from '../context/capture-conversation';
import { type EditorAccess, type EditorBinding, editorHasFocus } from '../editor/editor-contract';
import { DraftTransaction } from '../editor/draft-transaction';
import { EditorSession } from '../editor/editor-session';
import type { EditorTaskBinding } from '../editor/editor-task';
import type { HostEditLeases } from '../editor/host-edit';
import { DraftUndo } from '../editor/undo';
import type { TextSelection } from '../editor/text-selection';
import {
  type BoundComposer,
  baseComposerAccess,
  composerWithSelection,
  detectComposer,
} from './composer-access';
import { siteContextResolver } from './composer-context';
import type { SiteConfig, SiteSurface } from './composer-surface';
import { bindSiteSurface } from './composer-surface';

interface BindingOptions {
  readonly surface: SiteSurface;
  readonly scope: ComposerScope;
  readonly leases: HostEditLeases;
  readonly access: EditorAccess;
  readonly selected?: BoundComposer | undefined;
}

function buildBinding(options: BindingOptions): EditorBinding {
  const { surface, scope, leases, access, selected } = options;
  const { editor, visitId } = surface;

  function isEligible(): boolean {
    return scope.frameId === 0 && surface.isCurrent() && editorHasFocus(editor);
  }

  function verifyHostText(text: string): boolean {
    if (!isEligible() || access.read() !== text) return false;
    return selected ? selected.verify(text) : true;
  }

  const leasedAccess: EditorAccess = {
    ...access,
    canReplace: (text) => leases.isAvailable(editor) && access.canReplace(text),
  };

  return {
    scope,
    conversationId: visitId,
    access: leasedAccess,
    currentConversation: () => (surface.isCurrent() ? visitId : undefined),
    isEligible,
    verifyHostText,
  };
}

export interface SiteDraftInvocation {
  readonly editor: HTMLElement;
  readonly scope: ComposerScope;
  readonly leases: HostEditLeases;
  readonly channelSignal: AbortSignal;
  readonly messageLimit: number;
  readonly selection?: TextSelection | undefined;
  isCurrent(): boolean;
  idle(): boolean;
}

export function bindSiteDraft(
  invocation: SiteDraftInvocation,
  config: SiteConfig,
): EditorTaskBinding | undefined {
  const { editor, scope, leases, channelSignal, messageLimit, selection } = invocation;
  if (
    scope.frameId !== 0 ||
    channelSignal.aborted ||
    !invocation.isCurrent() ||
    !invocation.idle()
  ) {
    return undefined;
  }
  const document = editor.ownerDocument;
  if (!document) return undefined;
  const surface = bindSiteSurface(document, config);
  if (!surface || surface.editor !== editor) {
    surface?.dispose();
    return undefined;
  }
  const detected = detectComposer(editor);
  if (!detected) {
    surface.dispose();
    return undefined;
  }
  const selected = selection ? composerWithSelection(detected, selection) : undefined;
  if (selection && !selected) {
    surface.dispose();
    return undefined;
  }
  const access = selected?.access ?? baseComposerAccess(detected, leases);
  const binding = buildBinding({ surface, scope, leases, access, selected });
  const contextResolver = surface.transcript ? siteContextResolver(surface, config) : undefined;

  const url = document.URL;
  const lifetime = new AbortController();
  const { signal } = lifetime;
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
      const context: ContextCapture = contextResolver
        ? captureConversation(session, snapshot, contextResolver, messageLimit)
        : { kind: 'omitted' };
      return { snapshot, context };
    },
    dispose,
  };
}
