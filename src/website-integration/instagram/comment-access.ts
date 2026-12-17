import type { ComposerScope } from '../../translation/task-contract';
import {
  type EditorAccess,
  type EditorBinding,
  type PreparedHostEdit,
  editorHasFocus,
} from '../editor/editor-contract';
import type { TextSelection } from '../editor/text-selection';
import type { HostEditLeases } from '../editor/host-edit';
import type { InstagramCommentSurface } from './comment-surface';
import { readInstagramDraft } from './dm-access';

const unsafeCharacters = ['\0', '\r', '\uFEFF'];

function caretAtEnd(editor: HTMLElement, text: string): boolean {
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount !== 1 || !selection.isCollapsed) return false;
  const { anchorNode, anchorOffset } = selection;
  if (!anchorNode || !editor.contains(anchorNode)) return false;
  const tail = editor.ownerDocument.createRange();
  tail.setStart(anchorNode, anchorOffset);
  tail.setEnd(editor, editor.childNodes.length);
  return tail.toString().replaceAll('\uFEFF', '') === '' && text.length > 0;
}

/**
 * Read the current non-collapsed DOM selection as offsets into the comment draft
 * text. Returns undefined when the mapping cannot be proved reliable; the caller
 * must never fall back to translating the whole draft.
 */
export function readCommentSelection(editor: HTMLElement): TextSelection | undefined {
  const draft = readInstagramDraft(editor);
  if (draft === undefined) return undefined;
  const document = editor.ownerDocument;
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return undefined;
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.startContainer) || !editor.contains(range.endContainer)) {
    return undefined;
  }
  const full = document.createRange();
  full.selectNodeContents(editor);
  const startRange = full.cloneRange();
  startRange.setEnd(range.startContainer, range.startOffset);
  const endRange = full.cloneRange();
  endRange.setEnd(range.endContainer, range.endOffset);
  const start = startRange.toString().replaceAll('\uFEFF', '').length;
  const end = endRange.toString().replaceAll('\uFEFF', '').length;
  if (start < 0 || start >= end || end > draft.length) return undefined;
  const text = draft.slice(start, end);
  if (text.replaceAll('\r', '') !== range.toString().replaceAll(/[\r\uFEFF]/gu, '')) {
    return undefined;
  }
  return { start, end, text };
}

function holdDraftSelection(
  editor: HTMLElement,
  text: string,
):
  | {
      isHeld(): boolean;
      restore(): void;
    }
  | undefined {
  const view = editor.ownerDocument.defaultView;
  const selection = view?.getSelection();
  if (!view || !selection || text.length === 0) return undefined;
  const original = Array.from({ length: selection.rangeCount }, (_, index) =>
    selection.getRangeAt(index).cloneRange(),
  );
  const restore = () => {
    selection.removeAllRanges();
    for (const range of original) selection.addRange(range);
  };
  const range = editor.ownerDocument.createRange();
  range.selectNodeContents(editor);
  selection.removeAllRanges();
  selection.addRange(range);
  const isHeld = () =>
    selection.rangeCount === 1 && selection.toString().replaceAll('\uFEFF', '') === text;
  if (!isHeld()) {
    restore();
    return undefined;
  }
  return { isHeld, restore };
}

/** Bind the focused Instagram comment Lexical composer for a whole-draft host edit. */
export function instagramCommentDraft(
  surface: InstagramCommentSurface,
  scope: ComposerScope,
  leases: HostEditLeases,
): EditorBinding {
  const { editor } = surface;
  const view = editor.ownerDocument.defaultView;

  function isEligible(): boolean {
    return scope.frameId === 0 && surface.isCurrent() && editorHasFocus(editor);
  }

  function canReplace(text: string): boolean {
    return (
      view !== null &&
      isEligible() &&
      leases.isAvailable(editor) &&
      text.length > 0 &&
      !text.includes('\n') &&
      !unsafeCharacters.some((character) => text.includes(character)) &&
      readInstagramDraft(editor) !== undefined
    );
  }

  function verifyHostText(text: string): boolean {
    return isEligible() && readInstagramDraft(editor) === text && caretAtEnd(editor, text);
  }

  function replace(text: string, expectedText: string): PreparedHostEdit | undefined {
    if (!view || text === expectedText || !canReplace(text)) return undefined;
    const initial = readInstagramDraft(editor);
    if (initial !== expectedText) return undefined;
    const releaseLease = leases.claim(editor);
    if (!releaseLease) return undefined;
    const stillSource = () => isEligible() && readInstagramDraft(editor) === expectedText;
    let restoreOnRefusal: (() => void) | undefined;
    let prepared = false;
    try {
      const selection = holdDraftSelection(editor, initial);
      if (!selection) return undefined;
      const releaseSelection = () => {
        if (stillSource()) selection.restore();
      };
      restoreOnRefusal = releaseSelection;
      const payload = new view.DataTransfer();
      payload.setData('text/plain', text);
      const event = new view.InputEvent('beforeinput', {
        inputType: 'insertReplacementText',
        bubbles: true,
        cancelable: true,
        composed: true,
        data: text,
        dataTransfer: payload,
      });
      prepared = true;
      return {
        kind: 'host-beforeinput',
        event,
        isPrepared: () =>
          stillSource() && selection.isHeld() && event.dataTransfer?.getData('text/plain') === text,
        hasRendered: () => verifyHostText(text),
        releaseSelection,
        releaseLease,
      };
    } catch {
      return undefined;
    } finally {
      if (!prepared) {
        try {
          restoreOnRefusal?.();
        } finally {
          releaseLease();
        }
      }
    }
  }

  return {
    scope,
    conversationId: surface.visitId,
    access: {
      element: editor,
      draftLivesInChildNodes: true,
      read: () => readInstagramDraft(editor),
      canReplace,
      replace,
    },
    currentConversation: () => (surface.isCurrent() ? surface.visitId : undefined),
    isEligible,
    verifyHostText,
  };
}

/** Bind one already-selected substring of the comment composer for replacement. */
export function instagramCommentSelectionDraft(
  surface: InstagramCommentSurface,
  scope: ComposerScope,
  leases: HostEditLeases,
  selection: TextSelection,
): EditorBinding | undefined {
  const base = instagramCommentDraft(surface, scope, leases);
  const { editor } = surface;
  const initial = readInstagramDraft(editor);
  if (
    initial === undefined ||
    selection.start < 0 ||
    selection.start >= selection.end ||
    selection.end > initial.length ||
    initial.slice(selection.start, selection.end) !== selection.text
  ) {
    return undefined;
  }

  const state = { full: initial, start: selection.start, end: selection.end };
  let pending: { readonly full: string; readonly length: number } | undefined;
  let written = false;

  function selectionStillCurrent(): boolean {
    const current = readCommentSelection(editor);
    return (
      current?.start === selection.start &&
      current.end === selection.end &&
      current.text === selection.text
    );
  }
  function sync(): string | undefined {
    const full = readInstagramDraft(editor);
    if (pending && full === pending.full) {
      state.full = pending.full;
      state.end = state.start + pending.length;
      pending = undefined;
    }
    return full;
  }
  const access: EditorAccess = {
    element: editor,
    draftLivesInChildNodes: true,
    read() {
      const full = sync();
      if (full !== state.full) return undefined;
      if (!written && !selectionStillCurrent()) return undefined;
      return state.full.slice(state.start, state.end);
    },
    canReplace(text) {
      if (!written && !selectionStillCurrent()) return false;
      if (pending || sync() !== state.full) return false;
      const next = state.full.slice(0, state.start) + text + state.full.slice(state.end);
      return next !== state.full && base.access.canReplace(next);
    },
    replace(text, expectedText) {
      if (
        pending ||
        sync() !== state.full ||
        state.full.slice(state.start, state.end) !== expectedText ||
        (!written && !selectionStillCurrent())
      )
        return undefined;
      const next = state.full.slice(0, state.start) + text + state.full.slice(state.end);
      const edit = base.access.replace(next, state.full);
      if (!edit) return undefined;
      pending = { full: next, length: text.length };
      written = true;
      return edit;
    },
  };

  return {
    ...base,
    access,
    verifyHostText(text) {
      return (
        sync() === state.full &&
        !pending &&
        state.full.slice(state.start, state.end) === text &&
        base.verifyHostText(state.full)
      );
    },
  };
}
