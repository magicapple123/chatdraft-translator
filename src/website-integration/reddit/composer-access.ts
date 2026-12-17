import {
  type EditorAccess,
  type PreparedHostEdit,
  editorAllowsEditing,
  editorHasFocus,
} from '../editor/editor-contract';
import type { HostEditLeases } from '../editor/host-edit';
import { plaintextEditableAccess } from '../editor/plaintext-editable';
import { selectedTextAccess, type TextSelection } from '../editor/text-selection';
import { isSupportedTextInput, textInputAccess } from '../editor/text-input';
import { textareaAccess } from '../editor/textarea';

/**
 * Composer detection and verified read/replace access for the reddit /
 * youtube / threads adapters. Rich `contenteditable="true"` editors are read
 * through a constrained plain text walk; any formatting/rich element makes
 * the read fail closed.
 */

export type ComposerKind = 'input' | 'textarea' | 'plaintext' | 'rich';

export interface ComposerDetected {
  readonly kind: ComposerKind;
  readonly element: HTMLElement;
}

export interface BoundComposer {
  readonly access: EditorAccess;
  fullText(): string;
  verify(text: string): boolean;
}

const BOM = '﻿';
const unsafeCharacters = ['\0', '\r', BOM];

const richBlocklist = new Set([
  'A',
  'B',
  'STRONG',
  'EM',
  'I',
  'U',
  'S',
  'DEL',
  'INS',
  'CODE',
  'PRE',
  'MARK',
  'IMG',
  'SVG',
  'VIDEO',
  'AUDIO',
  'IFRAME',
  'BUTTON',
  'CANVAS',
  'DETAILS',
  'SUMMARY',
]);

export function detectComposer(element: HTMLElement): ComposerDetected | undefined {
  if (!element || !editorAllowsEditing(element)) return undefined;
  const tag = element.localName.toLowerCase();
  if (tag === 'input') {
    if (!isSupportedTextInput(element as HTMLInputElement)) return undefined;
    return { kind: 'input', element };
  }
  if (tag === 'textarea') return { kind: 'textarea', element };
  if (element.contentEditable === 'plaintext-only' && element.isContentEditable) {
    return { kind: 'plaintext', element };
  }
  if (element.contentEditable === 'true' && element.isContentEditable) {
    return { kind: 'rich', element };
  }
  return undefined;
}

export function visibleAllowed(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  return (
    element.isConnected &&
    element.getClientRects().length > 0 &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
    view?.getComputedStyle(element).visibility === 'visible'
  );
}

function richPlainText(editor: HTMLElement): string | undefined {
  if (editor.querySelector(Array.from(richBlocklist).join(','))) return undefined;
  let text = '';
  const walk = (node: Node): boolean => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += (child as Text).data ?? '';
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = (child as Element).localName.toUpperCase();
        if (richBlocklist.has(tag)) return false;
        if (!walk(child)) return false;
      } else {
        return false;
      }
    }
    return true;
  };
  if (!walk(editor)) return undefined;
  return text.replace(/\r/g, '').replace(BOM, '');
}

function caretAtEnd(editor: HTMLElement, text: string): boolean {
  if (text.length === 0) return false;
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount !== 1 || !selection.isCollapsed) return false;
  const { anchorNode, anchorOffset } = selection;
  if (!anchorNode || !editor.contains(anchorNode)) return false;
  const tail = editor.ownerDocument.createRange();
  tail.setStart(anchorNode, anchorOffset);
  tail.setEnd(editor, editor.childNodes.length);
  return tail.toString().replace(BOM, '') === '';
}

function richAccess(editor: HTMLElement, leases: HostEditLeases): EditorAccess {
  const view = editor.ownerDocument.defaultView;

  function read(): string | undefined {
    if (!editorAllowsEditing(editor)) return undefined;
    return richPlainText(editor);
  }

  function canReplace(text: string): boolean {
    return (
      view !== null &&
      editorHasFocus(editor) &&
      read() !== undefined &&
      text.length > 0 &&
      !unsafeCharacters.some((character) => text.includes(character))
    );
  }

  function verifyHostText(text: string): boolean {
    return editorHasFocus(editor) && read() === text && caretAtEnd(editor, text);
  }

  function replace(text: string, expectedText: string): PreparedHostEdit | undefined {
    if (!view || text === expectedText || !canReplace(text)) return undefined;
    const initial = read();
    if (initial !== expectedText) return undefined;
    const selection = view.getSelection();
    if (!selection || selection.rangeCount !== 1) return undefined;
    const releaseLease = leases.claim(editor);
    if (!releaseLease) return undefined;
    let restoreOnRefusal: (() => void) | undefined;
    let prepared = false;
    try {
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
      const held = selection.toString().replace(BOM, '') === initial;
      if (!held) {
        restore();
        return undefined;
      }
      restoreOnRefusal = () => {
        if (editorHasFocus(editor) && read() === expectedText) restore();
      };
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
          editorHasFocus(editor) &&
          read() === expectedText &&
          event.dataTransfer?.getData('text/plain') === text,
        hasRendered: () => verifyHostText(text),
        releaseSelection: restoreOnRefusal,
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

  return { element: editor, draftLivesInChildNodes: true, read, canReplace, replace };
}

export function baseComposerAccess(
  detected: ComposerDetected,
  leases: HostEditLeases,
): EditorAccess {
  if (detected.kind === 'input') {
    return textInputAccess(detected.element as HTMLInputElement);
  }
  if (detected.kind === 'textarea') {
    return textareaAccess(detected.element as HTMLTextAreaElement);
  }
  if (detected.kind === 'plaintext') return plaintextEditableAccess(detected.element);
  return richAccess(detected.element, leases);
}

/** Wrap a selected substring; rich editors do not support mapped selection. */
export function composerWithSelection(
  detected: ComposerDetected,
  selection: TextSelection,
): BoundComposer | undefined {
  if (detected.kind === 'rich') return undefined;
  const selected = selectedTextAccess(detected.element, detected.kind, selection);
  return selected
    ? { access: selected.access, fullText: selected.fullText, verify: selected.verify }
    : undefined;
}
