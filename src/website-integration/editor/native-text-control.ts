import { type EditorAccess, editorAllowsEditing, editorHasFocus } from './editor-contract';

type NativeTextControl = HTMLInputElement | HTMLTextAreaElement;

interface NativeTextPolicy {
  readonly prototype: NativeTextControl | undefined;
  readonly acceptsNewlines: boolean;
  readonly supportsType?: () => boolean;
}

export function nativeTextControlAccess(
  element: NativeTextControl,
  policy: NativeTextPolicy,
): EditorAccess {
  const view = element.ownerDocument.defaultView;
  const setValue =
    policy.prototype && Object.getOwnPropertyDescriptor(policy.prototype, 'value')?.set;

  function isWritable(): boolean {
    return (
      (policy.supportsType?.() ?? true) &&
      editorAllowsEditing(element) &&
      !element.readOnly &&
      !element.matches(':disabled')
    );
  }

  function canReplace(text: string): boolean {
    return (
      typeof setValue === 'function' &&
      isWritable() &&
      editorHasFocus(element) &&
      !text.includes('\r') &&
      (policy.acceptsNewlines || !text.includes('\n')) &&
      (element.maxLength < 0 || text.length <= element.maxLength)
    );
  }

  return {
    element,
    draftLivesInChildNodes: false,
    read() {
      return isWritable() ? element.value : undefined;
    },
    canReplace,
    replace(text) {
      if (!view || !setValue || !canReplace(text)) return undefined;
      const event = new view.InputEvent('input', {
        bubbles: true,
        composed: true,
        inputType: 'insertReplacementText',
        data: text,
      });
      setValue.call(element, text);
      try {
        element.setSelectionRange(text.length, text.length);
      } catch {
        // Some supported text inputs (for example email) do not expose a selection range.
      }
      return event;
    },
  };
}
