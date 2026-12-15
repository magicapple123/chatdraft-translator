import { type EditorAccess, editorAllowsEditing, editorHasFocus } from './editor-contract';

function readPlaintext(element: HTMLElement): string | undefined {
  const view = element.ownerDocument.defaultView;
  if (
    !view ||
    !editorAllowsEditing(element) ||
    element.contentEditable !== 'plaintext-only' ||
    !element.isContentEditable ||
    element.parentElement?.isContentEditable ||
    view.getComputedStyle(element).whiteSpace !== 'pre-wrap'
  ) {
    return undefined;
  }

  let text = '';
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.nodeValue ?? '';
      continue;
    }
    // A final bare break can hold the caret in an empty field or after a trailing LF.
    if (
      node !== element.lastChild ||
      !(node instanceof view.HTMLBRElement) ||
      node.attributes.length !== 0 ||
      (text !== '' && !text.endsWith('\n'))
    ) {
      return undefined;
    }
  }
  return text;
}

export function plaintextEditableAccess(element: HTMLElement): EditorAccess {
  const document = element.ownerDocument;
  const view = document.defaultView;

  function editableSelection(text: string): Selection | undefined {
    if (!editorHasFocus(element) || text.includes('\r') || readPlaintext(element) === undefined) {
      return undefined;
    }
    const selection = document.getSelection();
    if (
      !selection ||
      !element.contains(selection.anchorNode) ||
      !element.contains(selection.focusNode)
    ) {
      return undefined;
    }
    return selection;
  }

  return {
    element,
    draftLivesInChildNodes: true,
    read: () => readPlaintext(element),
    canReplace: (text) => editableSelection(text) !== undefined,
    replace(text) {
      const selection = editableSelection(text);
      if (!selection || !view) return undefined;
      const event = new view.InputEvent('input', {
        bubbles: true,
        composed: true,
        inputType: 'insertReplacementText',
        data: text,
      });
      const contents = document.createTextNode(text);
      if (text === '' || text.endsWith('\n')) {
        element.replaceChildren(contents, document.createElement('br'));
      } else {
        element.replaceChildren(contents);
      }
      selection.collapse(contents, contents.length);
      return event;
    },
  };
}
