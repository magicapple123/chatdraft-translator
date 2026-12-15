import { browser, type Browser } from 'wxt/browser';

import { readSettingsRecord } from '../settings/settings-record';
import type { SettingsStore } from '../settings/settings-store';
import { resolveSelectedStyle } from '../settings/translation-customization';
import { OpenAICompatibleProvider } from '../translation/openai/openai-compatible';
import { TranslationTaskManager } from '../translation/task-manager';
import { allowedTranslationPaths } from './site-access';
import type { ProviderAccess } from './provider-access';
import { createTranslationWorker, type TranslationRoute } from './translation-worker';
import { readUniversalConfiguration } from './universal-configuration';
import { createUniversalShortcutRouter } from './universal-shortcut-router';
import {
  isInvocationSender,
  isInvocableTab,
  preparationLifetimeMs,
  translateDraftCommand,
  undoTranslationCommand,
  universalReadySchema,
  universalScriptFile,
  universalVerifySchema,
  type TranslationPath,
  type UniversalMessage,
  type UniversalScope,
} from './translation-wire';
import { settingsKey } from './trusted-storage';

type Tab = Browser.tabs.Tab;

interface Lease {
  readonly scope: UniversalScope;
  readonly signature: string;
  readonly destination: URL | undefined;
  readonly paths: readonly TranslationPath[];
  expiresAt: number;
}

function matchesDocument(lease: Lease, route: TranslationRoute): boolean {
  return lease.scope.documentId === route.scope.documentId && lease.scope.url === route.url;
}

function send(scope: UniversalScope, message: UniversalMessage): Promise<unknown> {
  return browser.tabs
    .sendMessage(scope.tabId, message, { documentId: scope.documentId })
    .catch(() => undefined);
}

function includesHost(pattern: string, url: URL): boolean {
  const [protocol, host] = pattern.split('://');
  return (
    pattern === '<all_urls>' ||
    ((protocol === '*' || protocol + ':' === url.protocol) &&
      (host === '*/*' || host === url.hostname + '/*'))
  );
}

export function installUniversalInvocation(store: SettingsStore, access: ProviderAccess) {
  const leases = new Map<number, Lease>();
  const pending = new Map<number, symbol>();
  const manager = new TranslationTaskManager(
    new OpenAICompatibleProvider((destination, signal) => access.authorize(destination, signal)),
  );
  const worker = createTranslationWorker(manager, {
    extensionId: browser.runtime.id,
    async prepare(route) {
      if (route.scope.frameId !== 0) return undefined;
      const lease = leases.get(route.scope.tabId);
      return lease && matchesDocument(lease, route) ? authorize(lease, route.path) : undefined;
    },
  });

  async function authorize(lease: Lease, path: TranslationPath) {
    const { tabId, url } = lease.scope;
    if (!lease.paths.includes(path) || lease.expiresAt <= Date.now() || leases.get(tabId) !== lease)
      return undefined;
    const [current, tab] = await Promise.all([
      store.read(),
      browser.tabs.get(tabId).catch(() => undefined),
    ]);
    if (current.state !== 'ready' || !tab || !isInvocableTab(tab, url)) return undefined;
    const { provider, endpoint, preferences, signature } = readUniversalConfiguration(
      current.record,
    );
    if (!provider || !endpoint || !preferences.targetLanguage || signature !== lease.signature) {
      return undefined;
    }
    if (!(await allowedTranslationPaths(preferences, url)).includes(path)) return undefined;
    const destination = {
      configurationId: provider.id,
      configurationRevision: provider.revision,
      endpoint,
    };
    if (!(await access.authorize(destination, AbortSignal.timeout(8_000)))) return undefined;
    if (leases.get(tabId) !== lease || lease.expiresAt <= Date.now()) return undefined;
    return {
      mode: preferences.mode,
      targetLanguage: preferences.targetLanguage,
      style: resolveSelectedStyle(preferences),
      contextLimits: preferences.contextLimits,
      provider: {
        ...destination,
        baseUrl: provider.baseUrl,
        model: provider.model,
        apiKey: provider.apiKey,
      },
      timeoutMs: 45_000,
    };
  }

  function clear(tabId: number): void {
    pending.delete(tabId);
    const lease = leases.get(tabId);
    if (!lease) return;
    leases.delete(tabId);
    worker.invalidate((route) => route.scope.tabId === tabId && matchesDocument(lease, route));
    void send(lease.scope, { kind: 'universal.clear', leaseId: lease.scope.leaseId });
  }

  async function translate(tab: Tab): Promise<void> {
    const { id: tabId, url } = tab;
    if (tabId === undefined || !url || !isInvocableTab(tab, url)) return;
    for (const [known, lease] of leases) {
      if (lease.expiresAt <= Date.now()) clear(known);
    }
    const mark = Symbol();
    pending.set(tabId, mark);
    const current = () => pending.get(tabId) === mark;
    try {
      const result = await store.read();
      if (!current() || result.state !== 'ready') return;
      const { signature, preferences, provider, endpoint } = readUniversalConfiguration(
        result.record,
      );
      const paths = await allowedTranslationPaths(preferences, url);
      if (!current() || paths.length === 0) return;
      const hostGrant = provider && (await access.describe(result.record));
      if (!current()) return;
      const setup = !preferences.targetLanguage
        ? 'target'
        : !provider
          ? 'provider'
          : hostGrant?.state === 'allowed'
            ? 'ready'
            : 'permission';
      const [injection] = await browser.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        files: [universalScriptFile],
        world: 'ISOLATED',
        injectImmediately: true,
      });
      if (!current() || injection?.frameId !== 0 || !injection.documentId) return;
      const active = await browser.tabs.get(tabId);
      if (!current() || !isInvocableTab(active, url)) return;

      let lease = leases.get(tabId);
      if (
        lease?.scope.documentId !== injection.documentId ||
        lease.scope.url !== url ||
        lease.signature !== signature ||
        lease.paths.join() !== paths.join()
      ) {
        if (lease) {
          worker.invalidate((route) => route.scope.tabId === tabId);
          void send(lease.scope, { kind: 'universal.clear', leaseId: lease.scope.leaseId });
        }
        lease = {
          scope: { tabId, documentId: injection.documentId, url, leaseId: crypto.randomUUID() },
          signature,
          destination: endpoint ? new URL(endpoint) : undefined,
          paths,
          expiresAt: 0,
        };
        leases.set(tabId, lease);
      }
      lease.expiresAt = Date.now() + preparationLifetimeMs;
      const { scope } = lease;
      const response = await send(scope, {
        kind: 'universal.prepare',
        scope,
        setup,
        locale: preferences.uiLocale,
        paths,
        pageShortcuts: {
          translate: preferences.translatePageShortcut,
          undo: preferences.undoPageShortcut,
        },
        selectionTranslation: preferences.selectionTranslation,
        contextMessageLimit:
          preferences.experimentalContextEnabled && preferences.contextLimits.estimatedTokens > 0
            ? preferences.contextLimits.messageCount
            : 0,
      });
      const prepared = universalReadySchema.safeParse(response);
      if (!current() || setup !== 'ready' || !prepared.success) return;
      const { composerId, claimId, path } = prepared.data;
      if (!lease.paths.includes(path)) return;
      const ticket = worker.invite({
        scope: { tabId, documentId: scope.documentId, frameId: 0, composerId },
        url,
        path,
      });
      if (ticket) {
        await send(scope, {
          kind: 'universal.translate',
          leaseId: scope.leaseId,
          ...ticket,
          composerId,
          claimId,
          path,
        });
      }
    } finally {
      if (current()) pending.delete(tabId);
    }
  }

  browser.runtime.onConnect.addListener(worker.connect);
  browser.runtime.onMessage.addListener(
    createUniversalShortcutRouter({
      extensionId: browser.runtime.id,
      activeScope: (tabId) => leases.get(tabId)?.scope,
      getTab: (tabId) => browser.tabs.get(tabId).catch(() => undefined),
      translate: (tab) => void translate(tab).catch(() => undefined),
      undo: (scope) => void send(scope, { kind: 'universal.undo', leaseId: scope.leaseId }),
    }),
  );
  browser.runtime.onMessage.addListener((payload: unknown, sender, reply) => {
    const parsed = universalVerifySchema.safeParse(payload);
    if (!parsed.success) return undefined;
    const { scope, path } = parsed.data;
    const lease = leases.get(scope.tabId);
    if (
      !lease ||
      lease.scope.leaseId !== scope.leaseId ||
      !isInvocationSender(sender, lease.scope, browser.runtime.id)
    ) {
      reply(false);
      return undefined;
    }
    void authorize(lease, path).then(
      (allowed) => reply(!!allowed),
      () => reply(false),
    );
    return true;
  });

  browser.commands.onCommand.addListener((name, tab) => {
    if (!tab) return;
    if (name === translateDraftCommand) void translate(tab).catch(() => undefined);
    if (name === undoTranslationCommand && tab.id !== undefined) {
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
