import type { ComposerScope } from '../../translation/task-contract';
import {
  type EditorBinding,
  type PreparedHostEdit,
  editorHasFocus,
} from '../editor/editor-contract';
import type { HostEditLeases } from '../editor/host-edit';
import type { InstagramDirectSurface } from './dm-surface';

const unsafeCharacters = ['\0', '\r', '\uFEFF'];

interface HeldInstagramSelection {
  isHeld(): boolean;
  restore(): void;
}

function plainParagraph(paragraph: Element): string | undefined {
  let text = '';
  let sawText = false;
  for (const node of paragraph.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node as Text).data.trim() !== '') return undefined;
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return undefined;
    const element = node as Element;
    if (element.localName === 'br') {
      if (sawText || text !== '') return undefined;
      continue;
    }
    if (
      element.localName === 'span' &&
      element.getAttribute('data-lexical-text') === 'true' &&
      element.children.length === 0
    ) {
      const value = element.textContent ?? '';
      if (/[\r\uFEFF]/u.test(value)) return undefined;
      text += value;
      sawText = true;
      continue;
    }
    return undefined;
  }
  if (!sawText && paragraph.querySelector('br') === null && text !== '') return undefined;
  return text;
}

/** Read only the single plain Lexical paragraph the DM composer currently renders. */
export function readInstagramDraft(editor: HTMLElement): string | undefined {
  if (editor.getRootNode() !== editor.ownerDocument || editor.children.length !== 1)
    return undefined;
  const paragraph = editor.firstElementChild;
  if (!paragraph || paragraph.localName !== 'p' || paragraph.parentElement !== editor)
    return undefined;
  for (const node of editor.childNodes) {
    if (node === paragraph) continue;
    if (node.nodeType !== Node.TEXT_NODE || (node as Text).data.trim() !== '') return undefined;
  }
  return plainParagraph(paragraph);
}

function instagramCaretAtEnd(editor: HTMLElement, text: string): boolean {
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount !== 1 || !selection.isCollapsed) return false;
  const { anchorNode, anchorOffset } = selection;
  if (!anchorNode || !editor.contains(anchorNode)) return false;
  const tail = editor.ownerDocument.createRange();
  tail.setStart(anchorNode, anchorOffset);
  tail.setEnd(editor, editor.childNodes.length);
  return tail.toString().replaceAll('\uFEFF', '') === '' && text.length > 0;
}

function holdInstagramDraftSelection(
  editor: HTMLElement,
  text: string,
): HeldInstagramSelection | undefined {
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

/** Bind the focused Instagram DM Lexical composer for a whole-draft host edit. */
export function instagramDirectDraft(
  surface: InstagramDirectSurface,
  scope: ComposerScope,
  leases: HostEditLeases,
): EditorBinding {
  const { editor, visitId } = surface;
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
    return isEligible() && readInstagramDraft(editor) === text && instagramCaretAtEnd(editor, text);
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
      const selection = holdInstagramDraftSelection(editor, initial);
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
    conversationId: visitId,
    access: {
      element: editor,
      draftLivesInChildNodes: true,
      read: () => readInstagramDraft(editor),
      canReplace,
      replace,
    },
    currentConversation: () => (surface.isCurrent() ? visitId : undefined),
    isEligible,
    verifyHostText,
  };
}
