import type { ComposerScope } from '../../translation/task-contract';
import {
  type EditorBinding,
  type NativeEditorCommand,
  type PreparedHostEdit,
  editorHasFocus,
} from '../editor/editor-contract';
import type { HostEditLeases } from '../editor/host-edit';
import type { TelegramSurface } from './surface';

const unsafeCharacters = ['\0', '\r', '\uFEFF'];

/** Telegram renders emoji as decoration images; their alt text is part of the draft. */
function draftText(node: Node): string {
  const element = node as Partial<HTMLElement>;
  if (typeof element.tagName !== 'string') return node.nodeValue ?? '';
  if (element.tagName === 'IMG') return element.getAttribute?.('alt') ?? '';
  if (element.tagName === 'BR') return '\n';
  let text = '';
  for (const child of node.childNodes) text += draftText(child);
  // Lightweight DOM stubs keep a leaf's text in textContent without text-node children.
  return text || (node.childNodes.length === 0 ? (node.textContent ?? '') : '');
}

function readDraft(editor: HTMLElement): string | undefined {
  if (editor.getRootNode() !== editor.ownerDocument) return undefined;
  const text = draftText(editor);
  if (text.includes('\r') || text.includes('\uFEFF')) return undefined;
  return text;
}

/** The host may keep its own caret after an edit (for example after an emoji); any collapsed caret inside is sufficient. */
function caretInsideEditor(editor: HTMLElement): boolean {
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount !== 1 || !selection.isCollapsed) return false;
  const { anchorNode } = selection;
  return !!anchorNode && editor.contains(anchorNode);
}

interface HeldSelection {
  isHeld(): boolean;
  restore(): void;
}

function holdSelection(editor: HTMLElement, text: string): HeldSelection | undefined {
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
  // An emoji image has no selection text, so compare the held range boundaries instead.
  const held = selection.rangeCount === 1 ? selection.getRangeAt(0) : undefined;
  const isHeld = () =>
    selection.rangeCount === 1 &&
    held !== undefined &&
    selection.getRangeAt(0).startContainer === held.startContainer &&
    selection.getRangeAt(0).startOffset === held.startOffset &&
    selection.getRangeAt(0).endContainer === held.endContainer &&
    selection.getRangeAt(0).endOffset === held.endOffset;
  if (!isHeld()) {
    restore();
    return undefined;
  }
  return { isHeld, restore };
}

function placeCaretAtEnd(editor: HTMLElement): void {
  const selection = editor.ownerDocument.getSelection();
  if (!selection) return;
  const range = editor.ownerDocument.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** Bind the focused Telegram composer for a whole-draft verified host edit. */
export function telegramDraft(
  surface: TelegramSurface,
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
      readDraft(editor) !== undefined
    );
  }

  function verifyHostText(text: string): boolean {
    return isEligible() && readDraft(editor) === text && caretInsideEditor(editor);
  }

  function replace(text: string, expectedText: string): PreparedHostEdit | undefined {
    if (!view || text === expectedText || !canReplace(text)) return undefined;
    const initial = readDraft(editor);
    if (initial !== expectedText) return undefined;
    const releaseLease = leases.claim(editor);
    if (!releaseLease) return undefined;
    const stillSource = () => isEligible() && readDraft(editor) === expectedText;
    let restoreOnRefusal: (() => void) | undefined;
    let prepared = false;
    try {
      const selection = holdSelection(editor, initial);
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

  /**
   * Real Telegram Web A uses ProseMirror, which ignores a synthetic beforeinput.
   * The browser's own insertText command goes through the same beforeinput/input
   * pipeline and the editor renders it; the session still verifies the result.
   */
  function replaceNative(text: string, expectedText: string): NativeEditorCommand | undefined {
    if (!view || text === expectedText || !canReplace(text)) return undefined;
    const initial = readDraft(editor);
    if (initial !== expectedText) return undefined;
    const releaseLease = leases.claim(editor);
    if (!releaseLease) return undefined;
    let selection: HeldSelection | undefined;
    let performed = false;
    try {
      selection = holdSelection(editor, initial);
      if (selection) {
        performed = editor.ownerDocument.execCommand('insertText', false, text);
      }
    } catch {
      performed = false;
    }
    if (!performed) {
      try {
        if (isEligible() && readDraft(editor) === expectedText) selection?.restore();
      } finally {
        releaseLease();
      }
      return undefined;
    }
    placeCaretAtEnd(editor);
    let finished = false;
    return {
      done(accepted: boolean) {
        if (finished) return;
        finished = true;
        try {
          if (!accepted && isEligible() && readDraft(editor) === expectedText) selection?.restore();
        } finally {
          releaseLease();
        }
      },
    };
  }

  return {
    scope,
    conversationId: visitId,
    access: {
      element: editor,
      draftLivesInChildNodes: true,
      read: () => readDraft(editor),
      canReplace,
      replace,
      replaceNative,
    },
    currentConversation: () => (surface.isCurrent() ? visitId : undefined),
    isEligible,
    verifyHostText,
  };
}
