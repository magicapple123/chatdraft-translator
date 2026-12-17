import { browser, type Browser } from 'wxt/browser';

import { readSettingsRecord } from '../settings/settings-migrations';
import { includesHost, send, type Lease, type UniversalOperation } from './universal-command';
import { readUniversalConfiguration } from './universal-configuration';
import {
  findEmojiCommand,
  isInvocableTab,
  suggestReplyCommand,
  translateDraftCommand,
  undoTranslationCommand,
} from './translation-wire';
import { settingsKey } from './trusted-storage';

type Tab = Browser.tabs.Tab;

export interface InvocationListenerDeps {
  readonly leases: Map<number, Lease>;
  readonly pending: Map<number, symbol>;
  invoke(tab: Tab, operation: UniversalOperation): Promise<void>;
  clear(tabId: number): void;
}

/** Wires shortcut commands, tab/permission/storage changes for the universal invocation. */
export function registerInvocationListeners(deps: InvocationListenerDeps): void {
  const { leases, pending, invoke, clear } = deps;

  browser.commands.onCommand.addListener((name, tab) => {
    if (!tab) return;
    if (name === translateDraftCommand) void invoke(tab, 'translate').catch(() => undefined);
    else if (name === suggestReplyCommand) void invoke(tab, 'suggest-reply').catch(() => undefined);
    else if (name === findEmojiCommand) void invoke(tab, 'find-emoji').catch(() => undefined);
    else if (name === undoTranslationCommand && tab.id !== undefined) {
      const lease = leases.get(tab.id);
      if (lease && isInvocableTab(tab, lease.scope.url)) {
        void send(lease.scope, { kind: 'universal.undo', leaseId: lease.scope.leaseId });
      }
    }
  });
  browser.tabs.onRemoved.addListener(clear);
  browser.tabs.onUpdated.addListener((tabId, update, tab) => {
    const lease = leases.get(tabId);
    if (update.status === 'loading' || (lease && tab.url !== lease.scope.url)) clear(tabId);
  });
  browser.permissions.onRemoved.addListener(({ origins }) => {
    if (!origins?.length) return;
    pending.clear();
    for (const [tabId, { scope, destination }] of leases) {
      const source = new URL(scope.url);
      if (
        origins.some(
          (origin) =>
            includesHost(origin, source) || (destination && includesHost(origin, destination)),
        )
      ) {
        clear(tabId);
      }
    }
  });
  browser.storage.onChanged.addListener((changes, area) => {
    const change = changes[settingsKey];
    if (area !== 'local' || !change) return;
    const previous = readSettingsRecord(change.oldValue);
    const next = readSettingsRecord(change.newValue);
    if (
      previous.state !== 'ready' ||
      next.state !== 'ready' ||
      readUniversalConfiguration(previous.record).signature !==
        readUniversalConfiguration(next.record).signature
    ) {
      pending.clear();
      for (const tabId of leases.keys()) clear(tabId);
    } else if (previous.record.preferences.uiLocale !== next.record.preferences.uiLocale) {
      for (const { scope } of leases.values()) {
        void send(scope, {
          kind: 'universal.locale',
          leaseId: scope.leaseId,
          locale: next.record.preferences.uiLocale,
        });
      }
    }
  });
}
