import {
  matchesPageShortcut,
  type PageShortcut,
  type PageShortcutAction,
} from '../settings/page-shortcuts';
import type { UniversalScope, UniversalShortcutRequest } from './translation-wire';
import { browser } from 'wxt/browser';

export interface ActivePageShortcutState {
  readonly scope: UniversalScope;
  readonly translate: PageShortcut | null;
  readonly undo: PageShortcut | null;
  readonly lifetime: AbortController;
  canHandleEditor(element: HTMLElement): boolean;
}

export function sendPageShortcutMessage(message: UniversalShortcutRequest): Promise<unknown> {
  return browser.runtime.sendMessage(message);
}

export function installPageShortcutListener(
  document: Document,
  readState: () => ActivePageShortcutState | undefined,
  sendMessage: (message: UniversalShortcutRequest) => Promise<unknown>,
): void {
  const lifetime = new AbortController();
  document.addEventListener(
    'keydown',
    (event) => {
      if (!event.isTrusted || event.repeat || event.isComposing || event.keyCode === 229) return;
      const state = readState();
      const active = document.activeElement;
      if (
        !state ||
        state.lifetime.signal.aborted ||
        !(active instanceof HTMLElement) ||
        !state.canHandleEditor(active)
      )
        return;

      const action = resolveAction(state, event);
      if (!action) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void Promise.resolve()
        .then(() => sendMessage({ kind: 'universal.shortcut', scope: state.scope, action }))
        .catch(() => undefined);
    },
    { capture: true, signal: lifetime.signal },
  );
  document.defaultView?.addEventListener('pagehide', () => lifetime.abort(), { once: true });
}

function resolveAction(
  state: ActivePageShortcutState,
  event: KeyboardEvent,
): PageShortcutAction | undefined {
  if (matchesPageShortcut(state.translate, event)) return 'translate';
  if (matchesPageShortcut(state.undo, event)) return 'undo';
  return undefined;
}
