import { matchDedicatedSiteUrl } from '../dedicated-sites';
import type { ComposerScope, TranslationTaskIdentity } from '../translation/task-contract';
import { readSlateCaret } from '../website-integration/discord/slate-selection';
import { editorHasFocus } from '../website-integration/editor/editor-contract';
import type { HostEditLeases } from '../website-integration/editor/host-edit';
import { bindInvocationBinding } from './universal-action';
import type { TranslationPath } from './translation-wire';

export type EmojiUndoResult = 'applied' | 'refused' | 'unconfirmed';
export type EmojiInsertResult =
  | { readonly kind: 'inserted'; undo(): Promise<EmojiUndoResult>; dispose(): void }
  | { readonly kind: 'stale' | 'refused' | 'unconfirmed' };

export interface EmojiInsertionInput {
  readonly document: Document;
  readonly element: HTMLElement;
  readonly path: TranslationPath;
  readonly scope: ComposerScope;
  readonly leases: HostEditLeases;
  readonly emoji: string;
  idle(): boolean;
  owned(): boolean;
}

const zeroWidth = new Set(['\uFEFF', '\u200B']);

function isSlateField(document: Document, path: TranslationPath): boolean {
  return path === 'dedicated' && matchDedicatedSiteUrl(document.URL) === 'discord';
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}

/** The insertion point is the current caret or the end of an existing selection. */
function insertionOffset(
  document: Document,
  element: HTMLElement,
  path: TranslationPath,
  full: string,
): number | undefined {
  const control = element as Partial<HTMLInputElement & HTMLTextAreaElement>;
  if (typeof control.selectionEnd === 'number') {
    const start = control.selectionStart ?? control.selectionEnd;
    if (start > control.selectionEnd) return undefined;
    return clamp(control.selectionEnd, full.length);
  }
  if (isSlateField(document, path)) {
    const caret = readSlateCaret(element);
    return caret && caret.end <= full.length ? caret.end : undefined;
  }
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1) return undefined;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.endContainer)) return undefined;
  const prefix = document.createRange();
  prefix.selectNodeContents(element);
  prefix.setEnd(range.endContainer, range.endOffset);
  const text = prefix.toString().replaceAll('\uFEFF', '').replaceAll('\u200B', '');
  if (text.length > full.length) return undefined;
  return text.length;
}

function textNodesOf(root: Node): Text[] {
  const document = root.ownerDocument ?? (root as Document);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    for (const character of text.data) {
      if (!zeroWidth.has(character)) {
        nodes.push(text);
        break;
      }
    }
  }
  return nodes;
}

function findCaret(
  element: HTMLElement,
  offset: number,
  slate: boolean,
): { node: Text; offset: number } | undefined {
  let cursor = 0;
  let last: Text | undefined;
  const groups: Node[] = slate ? Array.from(element.children) : [element];
  for (const group of groups) {
    for (const text of textNodesOf(group)) {
      for (let index = 0; index < text.data.length; index += 1) {
        if (zeroWidth.has(text.data[index] ?? '')) continue;
        if (cursor === offset) return { node: text, offset: index };
        cursor += 1;
      }
      last = text;
    }
    if (cursor === offset && last) return { node: last, offset: last.data.length };
    if (slate && group !== groups[groups.length - 1]) cursor += 1;
  }
  return undefined;
}

function placeCaret(
  document: Document,
  element: HTMLElement,
  offset: number,
  slate: boolean,
): void {
  if (typeof (element as Partial<HTMLInputElement>).setSelectionRange === 'function') {
    const control = element as HTMLInputElement | HTMLTextAreaElement;
    const at = clamp(offset, control.value.length);
    try {
      control.setSelectionRange(at, at);
    } catch {
      // Some input types do not expose a caret.
    }
    return;
  }
  const selection = document.getSelection();
  if (!selection) return;
  const position = findCaret(element, offset, slate) ?? {
    node: element,
    offset: element.childNodes.length,
  };
  selection.collapse(position.node, position.offset);
}

/**
 * Insert one validated emoji at the caret of the bound composer through the
 * verified transaction. Selection text is never deleted; a single leading space
 * is added only when the character before the caret is not whitespace.
 */
export async function insertEmojiAtCaret(input: EmojiInsertionInput): Promise<EmojiInsertResult> {
  const { document, element, path, scope, leases, emoji } = input;
  if (!emoji || !element.isConnected || !input.owned() || !editorHasFocus(element)) {
    return { kind: 'stale' };
  }
  const lifetime = new AbortController();
  const binding = bindInvocationBinding({
    document,
    element,
    path,
    scope,
    leases,
    channelSignal: lifetime.signal,
    contextMessageLimit: 0,
    isCurrent: input.owned,
    idle: input.idle,
  });
  if (!binding) {
    lifetime.abort();
    return { kind: 'stale' };
  }
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    lifetime.abort();
    binding.dispose();
  };
  const captured = binding.canAccess() ? binding.capture() : undefined;
  if (!captured) {
    dispose();
    return { kind: 'stale' };
  }
  const full = captured.snapshot.text;
  const offset = insertionOffset(document, element, path, full);
  if (offset === undefined) {
    dispose();
    return { kind: 'stale' };
  }
  const before = full.slice(0, offset);
  const prefix = before.length > 0 && !/\s/u.test(before.slice(-1)) ? ' ' : '';
  const inserted = prefix + emoji;
  const next = before + inserted + full.slice(offset);
  const caret = before.length + inserted.length;
  const slate = isSlateField(document, path);
  const taskId = crypto.randomUUID();
  const identity: TranslationTaskIdentity = { scope: captured.snapshot.scope, taskId };
  const task = {
    snapshot: captured.snapshot,
    taskId,
    canAccess: binding.canAccess,
    isCurrent: (candidate: TranslationTaskIdentity) =>
      candidate.scope === identity.scope && candidate.taskId === taskId && input.owned(),
  };
  const result = await binding.transaction.commitText(task, next);
  if (result.kind !== 'applied') {
    dispose();
    return { kind: result.kind };
  }
  binding.undo.remember(result.write);
  placeCaret(document, element, caret, slate);
  return {
    kind: 'inserted',
    async undo(): Promise<EmojiUndoResult> {
      const restored = await binding.undo.run();
      const kind = restored.kind;
      if (kind === 'applied' && element.isConnected) {
        placeCaret(document, element, offset, isSlateField(document, path));
      }
      dispose();
      return kind;
    },
    dispose,
  };
}
