import type { ComposerScope } from '../../translation/task-contract';
import {
  type EditorAccess,
  type EditorBinding,
  type PreparedHostEdit,
  editorHasFocus,
} from '../editor/editor-contract';
import type { HostEditLeases } from '../editor/host-edit';
import type { WhatsappSurface } from './surface';

const unsafeCharacters = ['\0', '\r', '\uFEFF'];
const TEXT_NODE = 3;
const ELEMENT_NODE = 1;
const inlineTags = new Set([
  'span',
  'strong',
  'em',
  'b',
  'i',
  'u',
  'code',
  'a',
  'mark',
  'sub',
  'sup',
  's',
]);

function readInline(element: Element): string | undefined {
  let text = '';
  for (const node of element.childNodes) {
    if (node.nodeType === TEXT_NODE) {
      text += (node as Text).data;
      continue;
    }
    if (node.nodeType !== ELEMENT_NODE) return undefined;
    const child = node as Element;
    if (child.localName === 'br') {
      text += '\n';
      continue;
    }
    if (inlineTags.has(child.localName)) {
      const inner = readInline(child);
      if (inner === undefined) return undefined;
      text += inner;
      continue;
    }
    return undefined;
  }
  return text;
}

/** Read only the plain content the WhatsApp composer currently renders. */
export function readWhatsappDraft(editor: HTMLElement): string | undefined {
  if (editor.getRootNode() !== editor.ownerDocument) return undefined;
  let text = '';
  for (const node of editor.childNodes) {
    if (node.nodeType === TEXT_NODE) {
      text += (node as Text).data;
      continue;
    }
    if (node.nodeType !== ELEMENT_NODE) return undefined;
    const element = node as Element;
    if (element.localName === 'br') {
      text += '\n';
      continue;
    }
    if (element.localName === 'p' || element.localName === 'div') {
      const inner = readInline(element);
      if (inner === undefined) return undefined;
      text += inner;
      if (element.nextElementSibling) text += '\n';
      continue;
    }
    if (inlineTags.has(element.localName)) {
      const inner = readInline(element);
      if (inner === undefined) return undefined;
      text += inner;
      continue;
    }
    return undefined;
  }
  if (text === '' && editor.childNodes.length === 0) text = editor.textContent ?? '';
  text = text.replaceAll('\uFEFF', '');
  if (unsafeCharacters.some((character) => text.includes(character))) return undefined;
  return text;
}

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

function holdWholeDraftSelection(
  editor: HTMLElement,
  text: string,
): { isHeld(): boolean; restore(): void } | undefined {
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

/** Bind the focused WhatsApp composer for a whole-draft host edit. */
export function whatsappDraftBinding(
  surface: WhatsappSurface,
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
      !unsafeCharacters.some((character) => text.includes(character)) &&
      readWhatsappDraft(editor) !== undefined
    );
  }

  function verifyHostText(text: string): boolean {
    if (!isEligible()) return false;
    const current = readWhatsappDraft(editor);
    return current === text && caretAtEnd(editor, current ?? '');
  }

  function replace(text: string, expectedText: string): PreparedHostEdit | undefined {
    if (!view || text === expectedText || !canReplace(text)) return undefined;
    const initial = readWhatsappDraft(editor);
    if (initial !== expectedText) return undefined;
    const releaseLease = leases.claim(editor);
    if (!releaseLease) return undefined;
    const stillSource = () => isEligible() && readWhatsappDraft(editor) === expectedText;
    let restoreOnRefusal: (() => void) | undefined;
    let prepared = false;
    try {
      const selection = holdWholeDraftSelection(editor, initial);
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

  const access: EditorAccess = {
    element: editor,
    draftLivesInChildNodes: true,
    read: () => readWhatsappDraft(editor),
    canReplace,
    replace,
  };

  return {
    scope,
    conversationId: visitId,
    access,
    currentConversation: () => (surface.isCurrent() ? visitId : undefined),
    isEligible,
    verifyHostText,
  };
}
