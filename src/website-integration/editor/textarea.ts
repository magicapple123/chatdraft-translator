import type { EditorAccess } from './editor-contract';
import { nativeTextControlAccess } from './native-text-control';

export function textareaAccess(element: HTMLTextAreaElement): EditorAccess {
  return nativeTextControlAccess(element, {
    prototype: element.ownerDocument.defaultView?.HTMLTextAreaElement.prototype,
    acceptsNewlines: true,
  });
}
