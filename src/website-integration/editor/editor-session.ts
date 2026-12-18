import {
  type DraftSnapshot,
  type EditorBinding,
  type EditorReplaceStart,
  type PreparedHostEdit,
  editorHasFocus,
} from './editor-contract';
import { PendingHostEdit } from './host-edit';
import { startNativeEdit, type NativeEditSource } from './native-edit';

const availabilityAttrs = 'disabled readonly hidden inert aria-disabled aria-readonly'.split(' ');

interface PendingEditorInput {
  observed: boolean;
  collecting: boolean;
  dispatched?: InputEvent;
}

export class EditorSession {
  readonly id = Symbol('editor binding');
  readonly scope: DraftSnapshot['scope'];
  private readonly lifetime = new AbortController();
  private readonly observer: MutationObserver;
  private readonly route = new Map<Node, Node>();
  private readonly onInvalidation = new Set<() => void>();
  private revision = 0;
  private lastText: string | undefined;
  private composing = false;
  private pendingInput: PendingEditorInput | undefined;
  private pendingHost: PendingHostEdit | undefined;

  constructor(readonly binding: EditorBinding) {
    this.scope = Object.freeze({ ...binding.scope });
    const { element, draftLivesInChildNodes } = binding.access;
    const document = element.ownerDocument;
    const options = { capture: true, signal: this.lifetime.signal };
    this.observer = new MutationObserver((records) => this.recordMutations(records));
    if (!element.isConnected || element.getRootNode() !== document) {
      this.dispose();
      return;
    }

    // A controlled textarea can mirror the new default value in its text nodes after input.
    this.observer.observe(element, {
      childList: draftLivesInChildNodes,
      characterData: draftLivesInChildNodes,
      subtree: draftLivesInChildNodes,
      attributes: true,
      // class/style are cosmetic (auto-grow); availability attributes still invalidate.
      attributeFilter: [...availabilityAttrs, 'contenteditable', 'maxlength'],
    });
    for (let child: Node = element; child.parentNode; child = child.parentNode) {
      const parent = child.parentNode;
      this.route.set(parent, child);
      this.observer.observe(parent, {
        childList: true,
        attributes: parent.nodeType === Node.ELEMENT_NODE,
        ...(parent.nodeType === Node.ELEMENT_NODE ? { attributeFilter: availabilityAttrs } : {}),
      });
    }

    element.addEventListener('beforeinput', this.onBeforeInput, options);
    element.addEventListener('input', this.onInput, options);
    element.addEventListener('compositionstart', this.onCompositionStart, options);
    element.addEventListener('compositionend', this.onCompositionEnd, options);
    document.defaultView?.addEventListener('pagehide', () => this.dispose(), options);
  }

  /** The adapter calls this on permission loss or when its conversation visit ends. */
  dispose(): void {
    if (this.lifetime.signal.aborted) return;
    this.lifetime.abort();
    this.observer.disconnect();
    this.route.clear();
    this.invalidateDraft();
    this.onInvalidation.clear();
  }

  /** The adapter can mark a host-side edit that has no corresponding DOM event. */
  invalidateDraft(): void {
    this.revision += 1;
    this.lastText = this.binding.access.read();
    this.pendingHost?.invalidate();
    for (const listener of this.onInvalidation) listener();
  }

  subscribeInvalidation(listener: () => void): () => void {
    if (!this.lifetime.signal.aborted) this.onInvalidation.add(listener);
    return () => this.onInvalidation.delete(listener);
  }

  capture(): DraftSnapshot | undefined {
    this.recordMutations(this.observer.takeRecords());
    if (this.lifetime.signal.aborted || this.pendingHost) return undefined;
    const { access, conversationId } = this.binding;
    if (!access.element.isConnected || this.binding.currentConversation() !== conversationId) {
      this.dispose();
      return undefined;
    }
    if (this.composing || !editorHasFocus(access.element) || !this.binding.isEligible()) {
      return undefined;
    }
    const text = access.read();
    if (text === undefined) return undefined;
    this.lastText = text;
    return Object.freeze({
      bindingId: this.id,
      scope: this.scope,
      conversationId,
      revision: this.revision,
      text,
    });
  }

  matches(expected: DraftSnapshot): boolean {
    const current = this.capture();
    return (
      current !== undefined &&
      current.bindingId === expected.bindingId &&
      current.revision === expected.revision &&
      current.text === expected.text &&
      current.conversationId === expected.conversationId &&
      current.scope === expected.scope
    );
  }

  replace(expected: DraftSnapshot, text: string, canWrite: () => boolean): EditorReplaceStart {
    const { access } = this.binding;
    if (this.pendingInput || !this.matches(expected) || !access.canReplace(text)) {
      return { kind: 'refused' };
    }
    const pending: PendingEditorInput = { observed: false, collecting: true };
    this.pendingInput = pending;
    try {
      const edit = access.replace(text, expected.text);
      pending.collecting = false;
      if (pending.observed) {
        if (edit && 'kind' in edit) this.releasePreparedEdit(edit);
        this.invalidateDraft();
        return { kind: 'refused' };
      }
      if (!edit) return { kind: 'refused' };
      if ('kind' in edit) return this.startHostEdit(expected, text, edit, canWrite);

      this.recordMutations(this.observer.takeRecords(), true);
      const snapshot = this.advanceRevision(expected, text);
      if (this.matches(snapshot)) {
        pending.dispatched = edit;
        access.element.dispatchEvent(edit);
      }
      return { kind: 'immediate', snapshot };
    } finally {
      this.pendingInput = undefined;
    }
  }

  nativeReplace(expectedText: string, text: string, canWrite: () => boolean): EditorReplaceStart {
    return startNativeEdit(this as unknown as NativeEditSource, expectedText, text, canWrite);
  }

  private startHostEdit(
    expected: DraftSnapshot,
    text: string,
    edit: PreparedHostEdit,
    canWrite: () => boolean,
  ): EditorReplaceStart {
    const { access, conversationId } = this.binding;
    const { element } = access;
    const view = element.ownerDocument.defaultView;
    if (
      !view ||
      edit.event.type !== 'beforeinput' ||
      edit.event.isTrusted ||
      edit.event.isComposing ||
      edit.event.defaultPrevented ||
      edit.event.target !== null ||
      !edit.event.cancelable ||
      !canWrite() ||
      !this.matches(expected) ||
      !edit.isPrepared()
    ) {
      this.releasePreparedEdit(edit);
      return { kind: 'refused' };
    }

    const isCurrent = (): boolean => {
      this.recordMutations(this.observer.takeRecords());
      return (
        this.pendingHost === pending &&
        !this.lifetime.signal.aborted &&
        !this.composing &&
        this.revision === expected.revision &&
        editorHasFocus(element) &&
        this.binding.currentConversation() === conversationId &&
        this.binding.isEligible() &&
        canWrite()
      );
    };
    const pending = new PendingHostEdit({
      element,
      view,
      edit,
      source: expected.text,
      result: text,
      readText: () => access.read(),
      isCurrent,
    });
    this.pendingHost = pending;
    const settled = pending.settled.then((accepted) => {
      try {
        const current = isCurrent();
        if (!accepted || !current || !edit.hasRendered()) {
          if (current) edit.releaseSelection();
          this.invalidateDraft();
          return undefined;
        }
        this.pendingHost = undefined;
        edit.releaseLease();
        return this.advanceRevision(expected, text);
      } catch {
        this.invalidateDraft();
        return undefined;
      } finally {
        this.pendingHost = undefined;
        // Ignored beforeinput frees the lease for native fallback; accepted = quarantine.
        if (!pending.hostAccepted) edit.releaseLease();
      }
    });
    pending.start();
    return { kind: 'host-pending', settled };
  }

  private releasePreparedEdit(edit: PreparedHostEdit): void {
    try {
      edit.releaseSelection();
    } finally {
      edit.releaseLease();
    }
  }

  private advanceRevision(expected: DraftSnapshot, text: string): DraftSnapshot {
    const snapshot = Object.freeze({ ...expected, text, revision: this.revision + 1 });
    this.invalidateDraft();
    return snapshot;
  }

  private readonly onBeforeInput = (event: Event) => {
    if (this.pendingHost && !this.pendingHost.observeBeforeInput(event)) {
      this.invalidateDraft();
    }
  };

  private readonly onInput = (event: Event) => {
    const pending = this.pendingInput;
    if (event === pending?.dispatched) return;
    const targetsEditor = event.target === this.binding.access.element;
    if (targetsEditor && 'isComposing' in event && event.isComposing === true)
      this.composing = true;
    if (pending?.collecting) {
      pending.observed = true;
      return;
    }
    if (targetsEditor || this.pendingHost) this.invalidateDraft();
  };

  private readonly onCompositionStart = (event: CompositionEvent) => {
    if (event.target !== this.binding.access.element) return;
    this.composing = true;
    this.invalidateDraft();
  };

  private readonly onCompositionEnd = (event: CompositionEvent) => {
    if (event.target !== this.binding.access.element) return;
    this.composing = false;
    this.invalidateDraft();
  };

  private recordMutations(records: MutationRecord[], ownEdit = false): void {
    const { element } = this.binding.access;
    let hostDraftChanged = false;
    for (const record of records) {
      const child = this.route.get(record.target);
      if (child && Array.from(record.removedNodes).includes(child)) {
        this.dispose();
        return;
      }
      if (record.type === 'attributes') {
        this.invalidateDraft();
      } else if (!ownEdit && (record.target === element || element.contains(record.target))) {
        if (this.pendingHost) hostDraftChanged = true;
        // Text-identical host re-renders (e.g. ProseMirror) are not draft revisions.
        else if (this.binding.access.read() !== this.lastText) this.invalidateDraft();
      }
    }
    if (hostDraftChanged) this.pendingHost?.observeDraftMutation();
  }
}
