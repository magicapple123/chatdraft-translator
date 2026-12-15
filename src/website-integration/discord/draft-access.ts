import type { ComposerScope } from '../../translation/task-contract';
import {
  type EditorAccess,
  type EditorBinding,
  type PreparedHostEdit,
  editorHasFocus,
} from '../editor/editor-contract';
import type { HostEditLeases } from '../editor/host-edit';
import type { DiscordChannelSurface } from './channel-surface';
import {
  holdSlatePlainDraft,
  readSlatePlainDraft,
  readSlateSelection,
  slateCaretAtEnd,
  type SlateTextSelection,
} from './slate-selection';

const unsafeCharacters = ['\0', '\r', '\uFEFF'];

/** Prepare a host-owned write to one already-bound plain channel composer. */
export function discordChannelDraft(
  surface: DiscordChannelSurface,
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
      !!readSlatePlainDraft(editor)
    );
  }

  function verifyHostText(text: string): boolean {
    const settled = isEligible() ? readSlatePlainDraft(editor) : undefined;
    return settled?.text === text && slateCaretAtEnd(editor, settled);
  }

  function replace(text: string, expectedText: string): PreparedHostEdit | undefined {
    if (!view || text === expectedText || !canReplace(text)) return undefined;
    const initial = readSlatePlainDraft(editor);
    if (initial?.text !== expectedText) return undefined;
    const releaseLease = leases.claim(editor);
    if (!releaseLease) return undefined;
    const stillSource = () => isEligible() && readSlatePlainDraft(editor)?.text === expectedText;
    let restoreOnRefusal: (() => void) | undefined;
    let prepared = false;
    try {
      const selection = holdSlatePlainDraft(editor, initial);
      if (!selection) return undefined;
      const releaseSelection = () => {
        if (stillSource()) selection.restore();
      };
      restoreOnRefusal = releaseSelection;
      const { startContainer, startOffset, endContainer, endOffset } = selection.range;
      const target = new view.StaticRange({ startContainer, startOffset, endContainer, endOffset });
      const payload = new view.DataTransfer();
      payload.setData('text/plain', text);
      const event = new view.InputEvent('beforeinput', {
        inputType: 'insertReplacementText',
        bubbles: true,
        cancelable: true,
        composed: true,
        dataTransfer: payload,
        targetRanges: [target],
      });
      const [range, extraRange] = event.getTargetRanges();
      if (
        !range ||
        extraRange ||
        range.startContainer !== startContainer ||
        range.startOffset !== startOffset ||
        range.endContainer !== endContainer ||
        range.endOffset !== endOffset
      ) {
        return undefined;
      }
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
      read: () => readSlatePlainDraft(editor)?.text,
      canReplace,
      replace,
    },
    currentConversation: () => (surface.isCurrent() ? visitId : undefined),
    isEligible,
    verifyHostText,
  };
}

/** Bind one already-selected substring of a plain channel composer for replacement. */
export function discordChannelSelectionDraft(
  surface: DiscordChannelSurface,
  scope: ComposerScope,
  leases: HostEditLeases,
  selection: SlateTextSelection,
): EditorBinding | undefined {
  const base = discordChannelDraft(surface, scope, leases);
  const { editor } = surface;
  const initial = readSlatePlainDraft(editor)?.text;
  if (
    initial === undefined ||
    selection.start < 0 ||
    selection.start >= selection.end ||
    selection.end > initial.length ||
    initial.slice(selection.start, selection.end) !== selection.text
  )
    return undefined;

  const state = { full: initial, start: selection.start, end: selection.end };
  let pending: { readonly full: string; readonly length: number } | undefined;
  let written = false;
  function selectionStillCurrent(): boolean {
    const current = readSlateSelection(editor);
    return (
      current?.start === selection.start &&
      current.end === selection.end &&
      current.text === selection.text
    );
  }
  function sync(): string | undefined {
    const full = readSlatePlainDraft(editor)?.text;
    if (pending && full === pending.full) {
      state.full = pending.full;
      state.end = state.start + pending.length;
      pending = undefined;
    }
    return full;
  }
  const access: EditorAccess = {
    element: editor,
    draftLivesInChildNodes: true,
    read() {
      const full = sync();
      if (full !== state.full) return undefined;
      if (!written && !selectionStillCurrent()) return undefined;
      return state.full.slice(state.start, state.end);
    },
    canReplace(text) {
      if (!written && !selectionStillCurrent()) return false;
      if (pending || sync() !== state.full) return false;
      const next = state.full.slice(0, state.start) + text + state.full.slice(state.end);
      return next !== state.full && base.access.canReplace(next);
    },
    replace(text, expectedText) {
      if (
        pending ||
        sync() !== state.full ||
        state.full.slice(state.start, state.end) !== expectedText ||
        (!written && !selectionStillCurrent())
      )
        return undefined;
      const next = state.full.slice(0, state.start) + text + state.full.slice(state.end);
      const edit = base.access.replace(next, state.full);
      if (!edit) return undefined;
      pending = { full: next, length: text.length };
      written = true;
      return edit;
    },
  };

  return {
    ...base,
    access,
    verifyHostText(text) {
      return (
        sync() === state.full &&
        !pending &&
        state.full.slice(state.start, state.end) === text &&
        base.verifyHostText(state.full)
      );
    },
  };
}
