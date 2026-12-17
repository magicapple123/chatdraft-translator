import { browser } from 'wxt/browser';

import { matchDedicatedSiteUrl } from '../dedicated-sites';
import type { ComposerScope } from '../translation/task-contract';
import { bindDiscordDraft } from '../website-integration/discord/channel-draft';
import { bindDiscordChannel } from '../website-integration/discord/channel-surface';
import { bindInstagramDraft } from '../website-integration/instagram/dm-draft';
import { bindInstagramDirect } from '../website-integration/instagram/dm-surface';
import { EditorTask, type LastSuggestion } from '../website-integration/editor/editor-task';
import type { HostEditLeases } from '../website-integration/editor/host-edit';
import { plaintextEditableAccess } from '../website-integration/editor/plaintext-editable';
import {
  textInputAccess,
  textInputSupportsSelection,
} from '../website-integration/editor/text-input';
import { textareaAccess } from '../website-integration/editor/textarea';
import {
  plaintextSelection,
  textControlSelection,
  type TextSelection,
} from '../website-integration/editor/text-selection';
import { readSlateSelection } from '../website-integration/discord/slate-selection';
import { observeComposition } from '../website-integration/universal/composition-readiness';
import { eligibleFocusedEditor } from '../website-integration/universal/eligibility';
import { bindFocusedDraft } from '../website-integration/universal/focused-draft';
import { openTranslationDocument } from './translation-document';
import {
  translationPortName,
  type TranslationPath,
  type UniversalMessage,
  type UniversalScope,
} from './translation-wire';

type InvocationMessage = Extract<
  UniversalMessage,
  { kind: 'universal.translate' | 'universal.suggest' }
>;
export type UniversalResult = Awaited<ReturnType<EditorTask['start']>>;

export type InvocationSelection =
  | { readonly kind: 'none' }
  | { readonly kind: 'range'; readonly range: TextSelection }
  | { readonly kind: 'unavailable' };

function hasDomSelection(document: Document, element: HTMLElement): boolean {
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return false;
  return selection.getRangeAt(0).intersectsNode(element);
}

function textControlHasSelection(element: HTMLInputElement | HTMLTextAreaElement): boolean {
  const { selectionStart, selectionEnd } = element;
  return selectionStart !== null && selectionEnd !== null && selectionStart !== selectionEnd;
}

/** Read the selected substring of the invocation's focused field, if any. */
export function focusedFieldSelection(
  document: Document,
  path: TranslationPath,
  element: HTMLElement,
): InvocationSelection {
  if (path === 'dedicated') {
    if (matchDedicatedSiteUrl(document.URL) === 'discord') {
      const selection = readSlateSelection(element);
      if (selection) return { kind: 'range', range: selection };
    }
    return hasDomSelection(document, element) ? { kind: 'unavailable' } : { kind: 'none' };
  }
  const editor = eligibleFocusedEditor(element, document);
  if (!editor) return { kind: 'none' };
  if (editor.kind === 'input') {
    if (!textInputSupportsSelection(editor.element)) return { kind: 'none' };
    const selection = textControlSelection(editor.element);
    if (selection) return { kind: 'range', range: selection };
    return textControlHasSelection(editor.element) ? { kind: 'unavailable' } : { kind: 'none' };
  }
  if (editor.kind === 'textarea') {
    const selection = textControlSelection(editor.element);
    if (selection) return { kind: 'range', range: selection };
    return textControlHasSelection(editor.element) ? { kind: 'unavailable' } : { kind: 'none' };
  }
  const selection = plaintextSelection(editor.element);
  if (selection) return { kind: 'range', range: selection };
  return hasDomSelection(document, editor.element) ? { kind: 'unavailable' } : { kind: 'none' };
}

export function focusedInvocationEditor(
  document: Document,
  paths: readonly TranslationPath[],
): { element: HTMLElement; path: TranslationPath } | undefined {
  if (paths.includes('dedicated')) {
    const site = matchDedicatedSiteUrl(document.URL);
    const surface =
      site === 'instagram'
        ? bindInstagramDirect(document)
        : site === 'discord'
          ? bindDiscordChannel(document)
          : undefined;
    if (surface) {
      surface.dispose();
      return { element: surface.editor, path: 'dedicated' };
    }
  }
  const active = document.activeElement;
  if (
    paths.includes('universal') &&
    active instanceof HTMLElement &&
    eligibleFocusedEditor(active, document)
  ) {
    return { element: active, path: 'universal' };
  }
  return undefined;
}

export function createInvocationField(
  element: HTMLElement,
  path: TranslationPath,
  signal: AbortSignal,
) {
  return {
    id: crypto.randomUUID(),
    element,
    path,
    readiness: observeComposition(element, signal),
    task: new EditorTask(),
    run: 0,
    undo: false,
    finishing: false,
    selectionUsed: false,
    lastSuggestion: undefined as LastSuggestion | undefined,
  };
}

export type InvocationField = ReturnType<typeof createInvocationField>;

interface UniversalAction {
  readonly document: Document;
  readonly scope: UniversalScope;
  readonly message: InvocationMessage;
  readonly element: HTMLElement;
  readonly selection?: TextSelection | undefined;
  readonly task: EditorTask;
  readonly leases: HostEditLeases;
  readonly contextMessageLimit: number;
  readonly lastSuggestion?: LastSuggestion | undefined;
  ready(): boolean;
  owned(): boolean;
  idle(): boolean;
  verify(): Promise<boolean>;
  progress(): void;
  disconnected(): void;
}

function afterPaint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
}

export async function runUniversalTask(action: UniversalAction): Promise<UniversalResult> {
  const { document, element, message } = action;
  const { tabId, documentId } = action.scope;
  const { taskId, invocationId, composerId, path } = message;
  const scope = { tabId, frameId: 0, documentId, composerId };
  if (!action.ready() || focusedInvocationEditor(document, [path])?.element !== element) {
    return { kind: 'refused' };
  }
  const admission = await openTranslationDocument(
    browser.runtime.connect({ name: translationPortName }),
    { invocationId, taskId, scope, path },
  );
  if (admission.kind !== 'ready') return { kind: 'disconnected' };
  const channel = admission.channel;
  if (!action.ready()) {
    channel.dispose();
    return { kind: 'refused' };
  }
  const binding =
    path === 'dedicated'
      ? matchDedicatedSiteUrl(document.URL) === 'instagram'
        ? bindInstagramDraft({
            editor: element,
            scope,
            leases: action.leases,
            channelSignal: channel.signal,
            messageLimit: action.contextMessageLimit,
            isCurrent: action.owned,
            idle: action.idle,
          })
        : bindDiscordDraft({
            editor: element,
            scope,
            leases: action.leases,
            channelSignal: channel.signal,
            messageLimit: action.contextMessageLimit,
            ...(action.selection && { selection: action.selection }),
            isCurrent: action.owned,
            idle: action.idle,
          })
      : bindUniversalAction(action, scope, channel.signal);
  if (!binding) {
    channel.dispose();
    return { kind: 'refused' };
  }
  channel.signal.addEventListener('abort', action.disconnected, { once: true });
  return action.task.start(
    binding,
    {
      ...channel,
      async request(...args) {
        const outcome = await channel.request(...args);
        return outcome?.kind === 'complete' && !(await action.verify()) ? undefined : outcome;
      },
    },
    action.progress,
    action.message.kind === 'universal.suggest'
      ? { ...(action.lastSuggestion !== undefined && { last: action.lastSuggestion }) }
      : undefined,
  );
}

function bindUniversalAction(action: UniversalAction, scope: ComposerScope, signal: AbortSignal) {
  const { document, element } = action;
  const editor = eligibleFocusedEditor(element, document);
  if (!editor) return undefined;
  const read =
    editor.kind === 'input'
      ? textInputAccess(editor.element).read
      : editor.kind === 'textarea'
        ? textareaAccess(editor.element).read
        : plaintextEditableAccess(editor.element).read;
  return bindFocusedDraft({
    userInitiated: true,
    document,
    element,
    scope,
    ...(action.selection && { selection: { kind: editor.kind, range: action.selection } }),
    currentAccess: () => ({
      ...scope,
      enabled: action.owned(),
      granted: !signal.aborted,
      dedicatedEligible: false,
      document,
    }),
    subscribeAccessChanges(changed) {
      signal.addEventListener('abort', changed, { once: true });
      return () => signal.removeEventListener('abort', changed);
    },
    compositionIsIdle: action.idle,
    async verifyHostText(_, text, signal) {
      await afterPaint();
      return !signal.aborted && read() === text;
    },
  });
}
