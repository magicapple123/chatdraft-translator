import type { UiLocale } from '../settings/preferences';
import { emojiDescriptionMaxLength } from '../translation/emoji-finder-prompt';
import type { EmojiCandidate } from '../translation/task-contract';
import type { EmojiFinderPanelProps, EmojiFinderView } from '../ui/emoji-finder-panel-types';
import { editorHasFocus } from '../website-integration/editor/editor-contract';
import type { HostEditLeases } from '../website-integration/editor/host-edit';
import { insertEmojiAtCaret, type EmojiUndoResult } from './emoji-insertion';
import { runEmojiQuery, type EmojiQuery } from './emoji-finder-query';
import type { InvocationField as Field } from './universal-field';
import type { TranslationPath, UniversalMessage, UniversalScope } from './translation-wire';

type EmojiMessage = Extract<UniversalMessage, { kind: 'universal.emoji' }>;

export interface EmojiActionResult {
  undo(): Promise<EmojiUndoResult>;
  dispose(): void;
}

export interface EmojiFinderUi {
  showEmoji(editor: HTMLElement, props: Omit<EmojiFinderPanelProps, 'editor'>): void;
  hideEmoji(): void;
  ownsFocus(editor: HTMLElement): boolean;
}

export interface EmojiFinderDeps {
  readonly document: Document;
  readonly leases: HostEditLeases;
  readonly ui: EmojiFinderUi;
  live(): boolean;
  scope(): UniversalScope | undefined;
  locale(): UiLocale;
  verify(path: TranslationPath): Promise<boolean>;
  inserted(field: Field, emoji: string, handle: EmojiActionResult): void;
  settled?(): void;
}

interface Session {
  readonly field: Field;
  readonly scope: UniversalScope;
  readonly composerId: string;
  readonly path: TranslationPath;
  readonly sessionKey: number;
  view: EmojiFinderView;
  focusSignal: number;
  query: EmojiQuery | undefined;
  busy: boolean;
}

/** Drives the in-page emoji finder panel: queries, cancellation, insertion and notices. */
export function createEmojiFinder(deps: EmojiFinderDeps) {
  let session: Session | undefined;
  let sessionSeed = 0;

  function render(): void {
    const current = session;
    if (!current || !deps.live()) return;
    deps.ui.showEmoji(current.field.element, {
      sessionKey: current.sessionKey,
      view: current.view,
      locale: deps.locale(),
      focusSignal: current.focusSignal,
      actions: {
        submit: (description) => void submit(current, description),
        cancelMatch: () => cancelMatch(current),
        pick: (candidate) => void pick(current, candidate),
        close: () => close(true),
      },
    });
  }

  function setView(current: Session, view: EmojiFinderView): void {
    if (session !== current) return;
    current.view = view;
    render();
  }

  function cancelQuery(current: Session): void {
    const query = current.query;
    current.query = undefined;
    query?.cancel();
  }

  function close(refocus: boolean): void {
    const current = session;
    if (!current) return;
    session = undefined;
    cancelQuery(current);
    const focused = deps.ui.ownsFocus(current.field.element);
    deps.ui.hideEmoji();
    if (
      refocus &&
      focused &&
      deps.live() &&
      current.field.element.isConnected &&
      deps.document.hasFocus()
    ) {
      current.field.element.focus({ preventScroll: true });
    }
    if (refocus) deps.settled?.();
  }

  function open(message: EmojiMessage, field: Field): void {
    if (!deps.live()) return;
    const scope = deps.scope();
    if (!scope) return;
    if (session && session.field === field && session.scope.leaseId === scope.leaseId) {
      session.focusSignal += 1;
      render();
      return;
    }
    if (session) close(false);
    const current: Session = {
      field,
      scope,
      composerId: message.composerId,
      path: message.path,
      sessionKey: ++sessionSeed,
      view: { status: 'idle', description: '', candidates: [] },
      focusSignal: 0,
      query: undefined,
      busy: false,
    };
    session = current;
    render();
  }

  async function submit(current: Session, raw: string): Promise<void> {
    if (session !== current || current.busy) return;
    const description = raw.trim();
    if (!description) {
      setView(current, { status: 'empty-description', description: '', candidates: [] });
      return;
    }
    if ([...description].length > emojiDescriptionMaxLength) {
      setView(current, { status: 'too-long', description: '', candidates: [] });
      return;
    }
    cancelQuery(current);
    setView(current, { status: 'working', description, candidates: [] });
    const query = runEmojiQuery({
      scope: current.scope,
      composerId: current.composerId,
      path: current.path,
      description,
    });
    current.query = query;
    const result = await query.outcome;
    if (session !== current || current.query !== query) return;
    current.query = undefined;
    if (result.kind === 'cancelled') return;
    if (result.kind === 'candidates') {
      if (!deps.live() || !current.field.element.isConnected) {
        setView(current, { status: 'stale', description, candidates: [] });
        return;
      }
      setView(current, {
        status: result.candidates.length === 0 ? 'empty' : 'results',
        description,
        candidates: [...result.candidates],
      });
      return;
    }
    setView(current, {
      status: result.kind === 'failed' && result.timeout ? 'timed-out' : 'failed',
      description,
      candidates: [],
    });
  }

  function cancelMatch(current: Session): void {
    if (session !== current) return;
    cancelQuery(current);
    setView(current, { status: 'idle', description: '', candidates: [] });
  }

  async function pick(current: Session, candidate: EmojiCandidate): Promise<void> {
    if (session !== current || current.busy || current.view.status !== 'results') return;
    current.busy = true;
    try {
      const { field } = current;
      const inPanel = deps.ui.ownsFocus(field.element);
      const stale = () =>
        setView(current, {
          status: 'stale',
          description: current.view.description,
          candidates: [],
        });
      if (
        !deps.live() ||
        !field.element.isConnected ||
        (!inPanel && !editorHasFocus(field.element))
      ) {
        stale();
        return;
      }
      if (inPanel) field.element.focus({ preventScroll: true });
      if (!editorHasFocus(field.element) || !field.readiness.idle) {
        stale();
        return;
      }
      if (!(await deps.verify(field.path)) || session !== current) {
        if (session === current) stale();
        return;
      }
      if (!field.readiness.idle || !editorHasFocus(field.element)) {
        stale();
        return;
      }
      const identity = {
        tabId: current.scope.tabId,
        frameId: 0,
        documentId: current.scope.documentId,
        composerId: current.composerId,
      };
      const result = await insertEmojiAtCaret({
        document: deps.document,
        element: field.element,
        path: field.path,
        scope: identity,
        leases: deps.leases,
        emoji: candidate.emoji,
        idle: () => field.readiness.idle,
        // The undo handle outlives this panel session; it stays valid while the visit is live.
        owned: () => deps.live(),
      });
      if (session !== current) {
        if (result.kind === 'inserted') result.dispose();
        return;
      }
      if (result.kind === 'inserted') {
        const handle = result;
        const target = current.field;
        session = undefined;
        cancelQuery(current);
        deps.ui.hideEmoji();
        deps.inserted(target, candidate.emoji, {
          undo: () => handle.undo(),
          dispose: () => handle.dispose(),
        });
        return;
      }
      setView(current, {
        status: result.kind === 'stale' ? 'stale' : 'insert-failed',
        description: current.view.description,
        candidates: [],
      });
    } finally {
      if (session === current) current.busy = false;
    }
  }

  return {
    open,
    close(refocus = true) {
      close(refocus);
    },
    fieldInput(field: Field): void {
      const current = session;
      if (!current || current.field !== field || current.busy) return;
      cancelQuery(current);
      if (current.view.status !== 'stale') {
        setView(current, {
          status: 'stale',
          description: current.view.description,
          candidates: [],
        });
      }
    },
    refresh(): void {
      if (session) render();
    },
    isOpen: () => session !== undefined,
  };
}

export type { EmojiMessage };
