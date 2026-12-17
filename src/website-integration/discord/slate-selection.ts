interface SlateLeaf {
  readonly marker: Element;
  readonly start: Text;
  readonly end: Text;
  readonly text: string;
}

export interface SlatePlainDraft {
  readonly text: string;
  readonly leaves: readonly Element[];
  readonly first: Text;
  readonly last: Text;
}

interface HeldSlateSelection {
  readonly range: Range;
  isHeld(): boolean;
  restore(): void;
}

const slateSentinel = '\uFEFF';

function readLeaf(node: Element): SlateLeaf | undefined {
  if (!node.matches('span[data-slate-node="text"]') || node.childNodes.length !== 1)
    return undefined;
  const leaf = node.firstElementChild;
  if (!leaf?.matches('span[data-slate-leaf="true"]') || leaf.childNodes.length !== 1) {
    return undefined;
  }
  const marker = leaf.firstElementChild;
  if (
    marker?.localName !== 'span' ||
    marker.hasAttribute('contenteditable') ||
    leaf.hasAttribute('style') ||
    marker.hasAttribute('style')
  ) {
    return undefined;
  }
  const { firstChild, lastChild } = marker;
  const view = marker.ownerDocument.defaultView;
  if (!view || !(firstChild instanceof view.Text)) return undefined;

  if (marker.matches('[data-slate-zero-width="n"][data-slate-length="0"]')) {
    return firstChild.data === slateSentinel &&
      lastChild instanceof view.HTMLBRElement &&
      marker.childNodes.length === 2
      ? { marker, start: firstChild, end: firstChild, text: '' }
      : undefined;
  }
  if (
    !marker.matches('[data-slate-string="true"]') ||
    !(lastChild instanceof view.Text) ||
    marker.children.length > 0
  ) {
    return undefined;
  }
  const text = marker.textContent;
  if (text === null || /[\r\uFEFF]/u.test(text)) return undefined;
  return { marker, start: firstChild, end: lastChild, text };
}

/** Read only the plain Slate structure observed in a server-channel composer. */
export function readSlatePlainDraft(editor: HTMLElement): SlatePlainDraft | undefined {
  if (!editor.children.length || editor.children.length !== editor.childNodes.length) {
    return undefined;
  }
  const markers: Element[] = [];
  const lines: string[] = [];
  let first: Text | undefined;
  let last: Text | undefined;
  for (const block of editor.children) {
    if (
      !block.matches('div[data-slate-node="element"]') ||
      block.children.length === 0 ||
      block.children.length !== block.childNodes.length ||
      block.hasAttribute('contenteditable')
    ) {
      return undefined;
    }
    let line = '';
    for (const textNode of block.children) {
      const leaf = readLeaf(textNode);
      if (!leaf || (leaf.text === '' && block.children.length !== 1)) return undefined;
      first ??= leaf.start;
      last = leaf.end;
      line += leaf.text;
      markers.push(leaf.marker);
    }
    lines.push(line);
  }
  return first && last ? { text: lines.join('\n'), leaves: markers, first, last } : undefined;
}

export function holdSlatePlainDraft(
  editor: HTMLElement,
  draft: SlatePlainDraft,
): HeldSlateSelection | undefined {
  const selection = editor.ownerDocument.getSelection();
  if (!selection || selection.rangeCount !== 1) return undefined;
  const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
  if (!anchorNode || !focusNode || !editor.contains(anchorNode) || !editor.contains(focusNode)) {
    return undefined;
  }
  const { first, last } = draft;
  if (!editor.contains(first) || !editor.contains(last)) return undefined;
  const endOffset = lastOffset(last);
  const isHeld = () =>
    selection.rangeCount === 1 &&
    selection.anchorNode === first &&
    selection.anchorOffset === 0 &&
    selection.focusNode === last &&
    selection.focusOffset === endOffset &&
    selection.toString().replaceAll(slateSentinel, '') === draft.text;
  const restore = () => {
    if (editor.contains(anchorNode) && editor.contains(focusNode)) {
      selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
    }
  };
  selection.setBaseAndExtent(first, 0, last, endOffset);
  if (isHeld()) {
    return {
      range: selection.getRangeAt(0).cloneRange(),
      isHeld,
      restore() {
        if (isHeld()) restore();
      },
    };
  }
  restore();
  return undefined;
}

function lastOffset(node: Text): number {
  return node.data === slateSentinel ? 0 : node.length;
}

export function slateCaretAtEnd(editor: HTMLElement, draft: SlatePlainDraft): boolean {
  const document = editor.ownerDocument;
  const selection = document.getSelection();
  if (selection?.rangeCount !== 1 || !selection.isCollapsed) return false;
  const { anchorNode, anchorOffset } = selection;
  if (!anchorNode || !editor.contains(anchorNode) || !editor.contains(draft.last)) {
    return false;
  }
  const tail = document.createRange();
  tail.setStart(anchorNode, anchorOffset);
  tail.setEnd(draft.last, lastOffset(draft.last));
  return tail.toString().replaceAll(slateSentinel, '') === '';
}

function boundaryOffset(
  document: Document,
  editor: HTMLElement,
  draft: SlatePlainDraft,
  node: Node,
  offset: number,
): number | undefined {
  if (node === editor) {
    return offset === 0 ? 0 : offset === editor.childNodes.length ? draft.text.length : undefined;
  }
  let cursor = 0;
  let previousBlock: Element | null = null;
  for (const marker of draft.leaves) {
    const block = marker.closest('div[data-slate-node="element"]');
    if (previousBlock && block !== previousBlock) cursor += 1;
    const zero = marker.matches('[data-slate-zero-width="n"][data-slate-length="0"]');
    if (!zero && marker.contains(node)) {
      const prefix = document.createRange();
      prefix.selectNodeContents(marker);
      prefix.setEnd(node, offset);
      return cursor + prefix.toString().replaceAll(slateSentinel, '').length;
    }
    cursor += zero ? 0 : (marker.textContent ?? '').length;
    previousBlock = block;
  }
  return undefined;
}

/** Read the current (possibly collapsed) Slate selection as offsets into the draft text. */
export function readSlateCaret(
  editor: HTMLElement,
  draft = readSlatePlainDraft(editor),
): SlateTextSelection | undefined {
  if (!draft) return undefined;
  const document = editor.ownerDocument;
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1) return undefined;
  const range = selection.getRangeAt(0);
  if (
    (range.startContainer !== editor && !editor.contains(range.startContainer)) ||
    (range.endContainer !== editor && !editor.contains(range.endContainer))
  )
    return undefined;
  const start = boundaryOffset(document, editor, draft, range.startContainer, range.startOffset);
  const end = boundaryOffset(document, editor, draft, range.endContainer, range.endOffset);
  if (start === undefined || end === undefined || start > end || end > draft.text.length)
    return undefined;
  return { start, end, text: draft.text.slice(start, end) };
}

export interface SlateTextSelection {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Read a non-collapsed DOM selection as offsets into the plain Slate draft text. */
export function readSlateSelection(
  editor: HTMLElement,
  draft = readSlatePlainDraft(editor),
): SlateTextSelection | undefined {
  if (!draft) return undefined;
  const document = editor.ownerDocument;
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return undefined;
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.startContainer) || !editor.contains(range.endContainer))
    return undefined;

  const selected = selection.toString().replaceAll(slateSentinel, '');
  if (!selected) return undefined;

  let start = boundaryOffset(document, editor, draft, range.startContainer, range.startOffset);
  let end = boundaryOffset(document, editor, draft, range.endContainer, range.endOffset);
  if (start === undefined || end === undefined) {
    if (selected.replaceAll('\n', '') === draft.text.replaceAll('\n', '')) {
      start = 0;
      end = draft.text.length;
    } else {
      const first = draft.text.indexOf(selected);
      if (first < 0 || draft.text.indexOf(selected, first + 1) >= 0) return undefined;
      start = first;
      end = first + selected.length;
    }
  }
  if (start < 0 || start >= end || end > draft.text.length) return undefined;
  const text = draft.text.slice(start, end);
  if (text.replaceAll('\n', '') !== selected.replaceAll('\n', '')) return undefined;
  return { start, end, text };
}
