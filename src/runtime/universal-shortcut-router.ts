import type { Browser } from 'wxt/browser';

import {
  isInvocationSender,
  isInvocableTab,
  universalShortcutRequestSchema,
  type TranslationPortSender,
  type UniversalScope,
} from './translation-wire';
type Tab = Browser.tabs.Tab;

interface PageShortcutHandlers {
  readonly extensionId: string;
  activeScope(tabId: number): UniversalScope | undefined;
  getTab(tabId: number): Promise<Tab | undefined>;
  translate(tab: Tab): void;
  undo(scope: UniversalScope): void;
}

export function createUniversalShortcutRouter(handlers: PageShortcutHandlers) {
  return (
    payload: unknown,
    sender: TranslationPortSender,
    reply: (response?: unknown) => void,
  ): void => {
    const parsed = universalShortcutRequestSchema.safeParse(payload);
    if (!parsed.success) return;
    const { scope, action } = parsed.data;
    const current = handlers.activeScope(scope.tabId);
    if (
      !current ||
      current.leaseId !== scope.leaseId ||
      current.documentId !== scope.documentId ||
      current.url !== scope.url ||
      !isInvocationSender(sender, scope, handlers.extensionId)
    ) {
      reply(false);
      return;
    }

    reply(true);

    void handlers
      .getTab(scope.tabId)
      .then((tab) => {
        const latest = handlers.activeScope(scope.tabId);
        if (
          !tab ||
          latest?.leaseId !== scope.leaseId ||
          latest.documentId !== scope.documentId ||
          latest.url !== scope.url ||
          !isInvocableTab(tab, scope.url)
        ) {
          return;
        }
        if (action === 'translate') handlers.translate(tab);
        else handlers.undo(scope);
      })
      .catch(() => undefined);
  };
}
