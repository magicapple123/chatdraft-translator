import { browser, type Browser } from 'wxt/browser';

import type { SettingsStore } from '../settings/settings-store';
import { allowedTranslationPaths } from './site-access';
import type { ProviderAccess } from './provider-access';
import { readUniversalConfiguration } from './universal-configuration';
import { send, universalSetup, type Lease } from './universal-command';
import { isInvocableTab, preparationLifetimeMs, type TranslationPath } from './translation-wire';
import type { TranslationRoute } from './translation-worker';

export interface CompanionServiceDeps {
  readonly leases: Map<number, Lease>;
  readonly store: SettingsStore;
  readonly access: ProviderAccess;
  invalidate(tabId: number): void;
  invite(input: TranslationRoute): { invocationId: string; taskId: string } | undefined;
}

/** Answers the companion-button probes and issues one-use tickets for the open emoji panel. */
export function createCompanionService(deps: CompanionServiceDeps) {
  const { leases, store, access } = deps;

  async function companion(sender: Browser.runtime.MessageSender, url: string) {
    const tabId = sender.tab?.id;
    const documentId = sender.documentId;
    if (tabId === undefined || !documentId || sender.frameId !== 0) return undefined;
    const [tab, result] = await Promise.all([
      browser.tabs.get(tabId).catch(() => undefined),
      store.read(),
    ]);
    if (!tab || !isInvocableTab(tab, url) || result.state !== 'ready') return undefined;
    const { signature, preferences, provider, endpoint } = readUniversalConfiguration(
      result.record,
    );
    if (!provider || !endpoint || preferences.targetLanguage === null) return undefined;
    const paths = await allowedTranslationPaths(preferences, url);
    if (paths.length === 0) return undefined;
    const hostGrant = await access.describe(result.record);
    if (
      hostGrant?.state !== 'allowed' ||
      universalSetup(preferences, provider, true, 'find-emoji') !== 'ready'
    ) {
      return undefined;
    }
    let lease = leases.get(tabId);
    if (
      lease?.scope.documentId !== documentId ||
      lease.scope.url !== url ||
      lease.signature !== signature ||
      lease.paths.join() !== paths.join()
    ) {
      if (lease) {
        deps.invalidate(tabId);
        void send(lease.scope, { kind: 'universal.clear', leaseId: lease.scope.leaseId });
      }
      lease = {
        scope: { tabId, documentId, url, leaseId: crypto.randomUUID() },
        signature,
        destination: new URL(endpoint),
        paths,
        expiresAt: 0,
      };
      leases.set(tabId, lease);
    }
    lease.expiresAt = Date.now() + preparationLifetimeMs;
    return { scope: lease.scope, paths, locale: preferences.uiLocale };
  }

  function issueEmojiTicket(scope: Lease['scope'], composerId: string, path: TranslationPath) {
    const lease = leases.get(scope.tabId);
    if (
      !lease ||
      lease.scope.leaseId !== scope.leaseId ||
      lease.scope.documentId !== scope.documentId ||
      lease.scope.url !== scope.url ||
      !lease.paths.includes(path) ||
      lease.expiresAt <= Date.now()
    ) {
      return undefined;
    }
    lease.expiresAt = Date.now() + preparationLifetimeMs;
    return deps.invite({
      scope: {
        tabId: lease.scope.tabId,
        documentId: lease.scope.documentId,
        frameId: 0,
        composerId,
      },
      url: lease.scope.url,
      path,
      operation: 'find-emoji',
    });
  }

  return { companion, issueEmojiTicket };
}
