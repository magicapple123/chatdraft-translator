import type { EditorAccess } from './editor-contract';
import { plaintextEditableAccess } from './plaintext-editable';
import { textInputAccess } from './text-input';
import { textareaAccess } from './textarea';

export interface TextSelection {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

export interface SelectedTextAccess {
  readonly access: EditorAccess;
  fullText(): string;
  verify(text: string): boolean;
}

export function textControlSelection(
  element: HTMLInputElement | HTMLTextAreaElement,
): TextSelection | undefined {
  const start = element.selectionStart;
  const end = element.selectionEnd;
  if (start === null || end === null || start >= end || start < 0 || end > element.value.length)
    return undefined;
  return { start, end, text: element.value.slice(start, end) };
}

function rangeLength(document: Document, element: HTMLElement, container: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.setEnd(container, offset);
  return range.toString().length;
}

export function plaintextSelection(element: HTMLElement): TextSelection | undefined {
  const document = element.ownerDocument;
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return undefined;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer))
    return undefined;
  const full = plaintextEditableAccess(element).read();
  if (full === undefined) return undefined;
  const start = rangeLength(document, element, range.startContainer, range.startOffset);
  const end = rangeLength(document, element, range.endContainer, range.endOffset);
  if (start >= end || end > full.length) return undefined;
  const text = full.slice(start, end);
  return text === range.toString() ? { start, end, text } : undefined;
}

function selectionStillCurrent(
  element: HTMLElement,
  kind: 'input' | 'textarea' | 'plaintext',
  selection: TextSelection,
): boolean {
  if (kind === 'input' || kind === 'textarea') {
    const control = element as HTMLInputElement | HTMLTextAreaElement;
    return control.selectionStart === selection.start && control.selectionEnd === selection.end;
  }
  const current = plaintextSelection(element);
  return (
    current?.start === selection.start &&
    current.end === selection.end &&
    current.text === selection.text
  );
}

function placeCaretAfterSelection(
  element: HTMLElement,
  kind: 'input' | 'textarea' | 'plaintext',
  offset: number,
): void {
  if (kind === 'input' || kind === 'textarea') {
    (element as HTMLInputElement | HTMLTextAreaElement).setSelectionRange(offset, offset);
    return;
  }
  const text = element.firstChild;
  const selection = element.ownerDocument.getSelection();
  if (selection && text?.nodeType === Node.TEXT_NODE) {
    selection.collapse(text, Math.min(offset, text.textContent?.length ?? 0));
  }
}

export function selectedTextAccess(
  element: HTMLElement,
  kind: 'input' | 'textarea' | 'plaintext',
  selection: TextSelection,
): SelectedTextAccess | undefined {
  const base =
    kind === 'input'
      ? textInputAccess(element as HTMLInputElement)
      : kind === 'textarea'
        ? textareaAccess(element as HTMLTextAreaElement)
        : plaintextEditableAccess(element);
  const initial = base.read();
  if (
    initial === undefined ||
    selection.start < 0 ||
    selection.start >= selection.end ||
    selection.end > initial.length ||
    initial.slice(selection.start, selection.end) !== selection.text
  )
    return undefined;
  const state = { full: initial, start: selection.start, end: selection.end };
  let written = false;

  const access: EditorAccess = {
    element: base.element,
    draftLivesInChildNodes: base.draftLivesInChildNodes,
    read() {
      if (base.read() !== state.full) return undefined;
      if (!written && !selectionStillCurrent(element, kind, selection)) return undefined;
      return state.full.slice(state.start, state.end);
    },
    canReplace(text) {
      if (!written && !selectionStillCurrent(element, kind, selection)) return false;
      if (base.read() !== state.full) return false;
      const next = state.full.slice(0, state.start) + text + state.full.slice(state.end);
      return base.canReplace(next);
    },
    replace(text, expectedText) {
      if (
        base.read() !== state.full ||
        state.full.slice(state.start, state.end) !== expectedText ||
        (!written && !selectionStillCurrent(element, kind, selection))
      )
        return undefined;
      const next = state.full.slice(0, state.start) + text + state.full.slice(state.end);
      const edit = base.replace(next, state.full);
      if (!edit || 'kind' in edit) return undefined;
      state.full = next;
      state.end = state.start + text.length;
      written = true;
      placeCaretAfterSelection(element, kind, state.end);
      return edit;
    },
  };

  return {
    access,
    fullText: () => state.full,
    verify(text) {
      return base.read() === state.full && state.full.slice(state.start, state.end) === text;
    },
  };
}
