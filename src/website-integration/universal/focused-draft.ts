import type { ContextCapture } from '../../translation/context-types';
import type { ComposerScope } from '../../translation/task-contract';
import { DraftTransaction } from '../editor/draft-transaction';
import type { DraftSnapshot } from '../editor/editor-contract';
import { EditorSession } from '../editor/editor-session';
import { plaintextEditableAccess } from '../editor/plaintext-editable';
import { textInputAccess } from '../editor/text-input';
import { textareaAccess } from '../editor/textarea';
import { DraftUndo } from '../editor/undo';
import { selectedTextAccess, type TextSelection } from '../editor/text-selection';
import { eligibleFocusedEditor, isRegularEditorDocument } from './eligibility';

export interface UniversalAccess {
  readonly enabled: boolean;
  readonly granted: boolean;
  readonly dedicatedEligible: boolean;
  readonly document: Document;
  readonly tabId: number;
  readonly frameId: number;
  readonly documentId: string;
}

/** Supplied by the trusted invocation coordinator, never by messages from a webpage. */
export interface FocusedDraftInvocation {
  readonly userInitiated: boolean;
  readonly document: Document;
  readonly element: HTMLElement;
  readonly scope: ComposerScope;
  currentAccess(): UniversalAccess;
  subscribeAccessChanges(changed: () => void): () => void;
  /** The coordinator tracks composition before a generic binding may exist. */
  compositionIsIdle(): boolean;
  /** When present, translate and replace only this selected substring. */
  readonly selection?: {
    readonly kind: 'input' | 'textarea' | 'plaintext';
    readonly range: TextSelection;
  };
  verifyHostText(
    element: HTMLElement,
    text: string,
    signal: AbortSignal,
  ): boolean | Promise<boolean>;
}

interface FocusedDraftCapture {
  readonly snapshot: DraftSnapshot;
  readonly context: Extract<ContextCapture, { kind: 'omitted' }>;
}

export interface FocusedDraft {
  readonly signal: AbortSignal;
  readonly transaction: DraftTransaction;
  readonly undo: DraftUndo;
  canAccess(): boolean;
  capture(): FocusedDraftCapture | undefined;
  dispose(): void;
}

const omitted: FocusedDraftCapture['context'] = Object.freeze({ kind: 'omitted' });

export function bindFocusedDraft(invocation: FocusedDraftInvocation): FocusedDraft | undefined {
  const { document, element } = invocation;
  const scope = Object.freeze({ ...invocation.scope });
  if (!invocation.userInitiated || !isRegularEditorDocument(document)) return undefined;
  const url = document.URL;

  function authorized(): boolean {
    const state = invocation.currentAccess();
    return (
      state.enabled &&
      state.granted &&
      !state.dedicatedEligible &&
      state.document === document &&
      state.tabId === scope.tabId &&
      state.frameId === scope.frameId &&
      state.documentId === scope.documentId &&
      document.URL === url
    );
  }

  if (!authorized() || !invocation.compositionIsIdle()) return undefined;
  const editor = eligibleFocusedEditor(element, document);
  if (!editor) return undefined;
  const { kind } = editor;
  const selected =
    invocation.selection && invocation.selection.kind === kind
      ? selectedTextAccess(editor.element, kind, invocation.selection.range)
      : undefined;
  if (invocation.selection && !selected) return undefined;
  const access =
    selected?.access ??
    (editor.kind === 'input'
      ? textInputAccess(editor.element)
      : editor.kind === 'textarea'
        ? textareaAccess(editor.element)
        : plaintextEditableAccess(editor.element));

  const lifetime = new AbortController();
  const { signal } = lifetime;
  function dispose(): void {
    if (signal.aborted) return;
    lifetime.abort();
    undo.clear();
    session.dispose();
  }
  function refreshAccess(): boolean {
    if (!signal.aborted && !authorized()) dispose();
    return !signal.aborted;
  }
  function stillEligible(): boolean {
    return (
      invocation.compositionIsIdle() && eligibleFocusedEditor(element, document)?.kind === kind
    );
  }
  function canAccess(): boolean {
    return refreshAccess() && stillEligible();
  }

  const session = new EditorSession({
    scope,
    access,
    conversationId: scope.documentId,
    currentConversation: () => (refreshAccess() ? scope.documentId : undefined),
    isEligible: stillEligible,
    verifyHostText: async (text) => {
      if (!canAccess()) return false;
      if (!selected) return invocation.verifyHostText(element, text, signal);
      return (
        (await invocation.verifyHostText(element, selected.fullText(), signal)) &&
        selected.verify(text)
      );
    },
  });
  const transaction = new DraftTransaction(session);
  const undo = new DraftUndo(session, transaction, canAccess);
  document.defaultView?.addEventListener('pagehide', dispose, { signal });
  const unsubscribe = invocation.subscribeAccessChanges(refreshAccess);
  if (signal.aborted) unsubscribe();
  else signal.addEventListener('abort', unsubscribe, { once: true });
  if (!refreshAccess()) return undefined;

  let captured = false;
  return {
    signal,
    transaction,
    undo,
    canAccess,
    capture() {
      if (captured) return undefined;
      captured = true;
      const snapshot = session.capture();
      return snapshot ? { snapshot, context: omitted } : undefined;
    },
    dispose,
  };
}
