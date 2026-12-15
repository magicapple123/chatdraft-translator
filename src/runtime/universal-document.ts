import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import { universalSetupMessageKeys } from '../i18n/messages';
import type { UiLocale } from '../settings/preferences';
import {
  createUniversalControls,
  outcomeMessage,
  type UniversalPanel,
} from '../ui/UniversalControls';
import { editorHasFocus } from '../website-integration/editor/editor-contract';
import { HostEditLeases } from '../website-integration/editor/host-edit';
import { isRegularEditorDocument } from '../website-integration/universal/eligibility';
import {
  createInvocationField,
  focusedFieldSelection,
  focusedInvocationEditor,
  runUniversalTask,
  type InvocationSelection,
  type InvocationField as Field,
} from './universal-action';
import {
  preparationLifetimeMs,
  universalMessageSchema,
  type TranslationPath,
  type UniversalMessage,
} from './translation-wire';
import {
  installPageShortcutListener,
  sendPageShortcutMessage,
  type ActivePageShortcutState,
} from './page-shortcut-listener';
import { createResultRenderer } from './universal-result-renderer';

type Prepare = Extract<UniversalMessage, { kind: 'universal.prepare' }>;
type Translate = Extract<UniversalMessage, { kind: 'universal.translate' }>;
interface Visit extends ActivePageShortcutState {
  readonly fields: Map<HTMLElement, Field>;
  readonly contextMessageLimit: number;
  readonly selectionTranslation: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  claim?: { readonly id: string; readonly field: Field; readonly revision: number } | undefined;
}

export function installUniversalDocument(document: Document): void {
  const leases = new HostEditLeases();
  let visit: Visit | undefined;
  let locale: UiLocale = 'en';
  let panel: ReturnType<typeof createUniversalControls> | undefined;
  let shown: { field: Field | undefined; state: UniversalPanel } | undefined;
  installPageShortcutListener(document, () => visit, sendPageShortcutMessage);

  const live = (current: Visit) =>
    visit === current && !current.lifetime.signal.aborted && document.URL === current.scope.url;

  function hide(): void {
    panel?.dispose();
    panel = undefined;
    shown = undefined;
  }

  function reset(): void {
    const current = visit;
    visit = undefined;
    if (current) {
      clearTimeout(current.timer);
      current.lifetime.abort();
      for (const field of current.fields.values()) field.task.cancel();
    }
    hide();
  }

  function show(field: Field | undefined, state: UniversalPanel): void {
    shown = { field, state };
    panel ??= createUniversalControls(document);
    panel.show(field?.element, state, locale, () => {
      if (field && panel?.ownsFocus(field.element)) field.element.focus({ preventScroll: true });
      hide();
    });
  }

  function status(field: Field | undefined, message: MessageKey): void {
    show(field, { kind: 'status', message });
  }

  function prepare(message: Prepare) {
    if (document.URL !== message.scope.url || !isRegularEditorDocument(document)) return undefined;
    locale = message.locale;
    if (visit?.scope.leaseId !== message.scope.leaseId) {
      reset();
      const current: Visit = {
        scope: message.scope,
        lifetime: new AbortController(),
        fields: new Map(),
        translate: message.pageShortcuts.translate,
        undo: message.pageShortcuts.undo,
        canHandleEditor: (element) =>
          focusedInvocationEditor(document, message.paths)?.element === element,
        contextMessageLimit: message.contextMessageLimit,
        selectionTranslation: message.selectionTranslation,
        timer: undefined,
      };
      visit = current;
    }
    const current = visit;
    clearTimeout(current.timer);
    current.timer = setTimeout(reset, preparationLifetimeMs);
    current.claim = undefined;

    const editor = focusedInvocationEditor(document, message.paths);
    if (!editor) {
      status(undefined, 'universalUnsupported');
      return undefined;
    }
    let field = current.fields.get(editor.element);
    if (field && field.path !== editor.path) {
      reset();
      return undefined;
    }
    if (!field) {
      if (current.fields.size >= 32) {
        reset();
        return undefined;
      }
      const { element } = editor;
      const { signal } = current.lifetime;
      field = createInvocationField(element, editor.path, signal);
      current.fields.set(element, field);
      const watched = field;
      element.addEventListener(
        'input',
        (event) => {
          if (!event.isTrusted || (!watched.undo && shown?.state.kind !== 'preview')) return;
          if (!watched.undo && shown?.field !== watched) return;
          watched.run += 1;
          watched.undo = false;
          watched.task.cancel();
          if (shown?.field === watched) hide();
        },
        { signal },
      );
    }
    if (message.setup !== 'ready') {
      status(field, universalSetupMessageKeys[message.setup]);
      return undefined;
    }
    if (!field.readiness.idle) {
      status(field, 'universalReadyHint');
      return undefined;
    }
    const claimId = crypto.randomUUID();
    current.claim = { id: claimId, field, revision: field.readiness.revision };
    return { kind: 'universal.ready', composerId: field.id, claimId, path: field.path };
  }

  async function verify(current: Visit, path: TranslationPath): Promise<boolean> {
    if (!live(current)) return false;
    const response: unknown = await browser.runtime
      .sendMessage({ kind: 'universal.verify', scope: current.scope, path })
      .catch(() => false);
    return response === true && live(current);
  }

  async function finish(
    current: Visit,
    field: Field,
    run: number,
    action: 'undo' | 'confirm',
  ): Promise<void> {
    if (field.run !== run || field.finishing) return;
    field.finishing = true;
    try {
      if (!(await verify(current, field.path)) || field.run !== run) return;
      if (panel?.ownsFocus(field.element)) field.element.focus({ preventScroll: true });
      if (!editorHasFocus(field.element) || !field.readiness.idle) return;
      if (action === 'undo') {
        field.undo = false;
        const kind = await field.task.undo();
        if (live(current) && field.run === run) {
          status(field, kind === 'applied' ? 'universalRestored' : outcomeMessage({ kind }));
        }
      } else {
        render(current, field, run, await field.task.confirm());
      }
    } finally {
      field.finishing = false;
    }
  }

  const shownField = () => shown?.field;
  const render = createResultRenderer<Visit>({ live, shownField, show, status, finish });

  async function translate(current: Visit, message: Translate): Promise<void> {
    const claim = current.claim;
    if (
      !claim ||
      claim.id !== message.claimId ||
      claim.field.id !== message.composerId ||
      claim.field.path !== message.path
    )
      return;
    current.claim = undefined;
    const { field } = claim;
    const { element, readiness } = field;
    if (
      !readiness.idle ||
      readiness.revision !== claim.revision ||
      focusedInvocationEditor(document, [field.path])?.element !== element
    )
      return;
    const selectionResult: InvocationSelection = current.selectionTranslation
      ? focusedFieldSelection(document, field.path, element)
      : { kind: 'none' };
    if (selectionResult.kind === 'unavailable') {
      field.run += 1;
      field.undo = false;
      field.task.cancel();
      status(field, 'universalSelectionUnavailable');
      return;
    }
    const selection = selectionResult.kind === 'range' ? selectionResult.range : undefined;
    field.selectionUsed = !!selection;
    const run = ++field.run;
    const owned = () => live(current) && run === field.run;
    const ready = () => owned() && readiness.idle && readiness.revision === claim.revision;
    field.undo = false;
    field.task.cancel();
    const cancel = () => {
      field.run += 1;
      field.task.cancel();
      status(field, 'universalCancelled');
    };
    show(field, { kind: 'working', streaming: false, cancel });
    let streaming = false;
    const result = await runUniversalTask({
      document,
      element,
      message,
      scope: current.scope,
      task: field.task,
      leases,
      contextMessageLimit: current.contextMessageLimit,
      ...(selection && { selection }),
      owned,
      ready,
      idle: () => readiness.idle,
      verify: () => verify(current, field.path),
      progress() {
        if (!streaming && owned() && shown?.field === field) {
          streaming = true;
          show(field, { kind: 'working', streaming, cancel });
        }
      },
      disconnected() {
        if (owned() && !field.finishing) {
          field.undo = false;
          if (shown?.field === field) status(field, 'universalFailed');
        }
      },
    });
    render(current, field, run, result);
  }

  document.defaultView?.addEventListener('pagehide', reset);
  document.defaultView?.navigation?.addEventListener('currententrychange', reset);
  browser.runtime.onMessage.addListener((payload: unknown, sender, reply) => {
    if (
      sender.id !== browser.runtime.id ||
      sender.tab ||
      (sender.url && sender.url !== browser.runtime.getURL('/background.js'))
    )
      return;
    const parsed = universalMessageSchema.safeParse(payload);
    if (!parsed.success) return;
    const message = parsed.data;
    if (message.kind === 'universal.prepare') return reply(prepare(message));
    const current = visit;
    if (!current || current.scope.leaseId !== message.leaseId || !live(current)) return;
    switch (message.kind) {
      case 'universal.translate':
        void translate(current, message).catch(() => reset());
        break;
      case 'universal.undo': {
        const element = document.activeElement;
        const field = element instanceof HTMLElement ? current.fields.get(element) : undefined;
        if (field?.undo) void finish(current, field, field.run, 'undo');
        break;
      }
      case 'universal.clear':
        reset();
        break;
      case 'universal.locale':
        locale = message.locale;
        if (shown) show(shown.field, shown.state);
        break;
    }
    reply(true);
  });
}
