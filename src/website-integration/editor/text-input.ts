import type { EditorAccess } from './editor-contract';
import { nativeTextControlAccess } from './native-text-control';

export function isSupportedTextInput(element: HTMLInputElement): boolean {
  const declaredType = element.getAttribute('type')?.toLowerCase();
  return (
    ['text', 'search', 'email', 'url', 'tel'].includes(element.type) &&
    (declaredType === undefined || declaredType === '' || declaredType === element.type)
  );
}

/** Chromium exposes selection offsets for these input types, but not for email. */
export function textInputSupportsSelection(element: HTMLInputElement): boolean {
  return (
    element.type === 'text' ||
    element.type === 'search' ||
    element.type === 'url' ||
    element.type === 'tel'
  );
}

export function textInputAccess(element: HTMLInputElement): EditorAccess {
  return nativeTextControlAccess(element, {
    prototype: element.ownerDocument.defaultView?.HTMLInputElement.prototype,
    acceptsNewlines: false,
    supportsType: () => isSupportedTextInput(element),
  });
}
