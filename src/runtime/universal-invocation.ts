import { browser, type Browser } from 'wxt/browser';

import { readSettingsRecord } from '../settings/settings-migrations';
import type { SettingsStore } from '../settings/settings-store';
import { resolveSelectedStyle } from '../settings/translation-customization';
import { OpenAICompatibleProvider } from '../translation/openai/openai-compatible';
import { TranslationTaskManager } from '../translation/task-manager';
import { allowedTranslationPaths } from './site-access';
import type { ProviderAccess } from './provider-access';
import { createTranslationWorker } from './translation-worker';
import {
  includesHost,
  matchesDocument,
  replySuggestionAvailable,
  send,
  universalAdmissionMode,
  universalSetup,
  type Lease,
  type UniversalOperation,
} from './universal-command';
import { readUniversalConfiguration } from './universal-configuration';
import { handleInvocationMessage } from './universal-message-handler';
import {
  findEmojiCommand,
  isInvocableTab,
  preparationLifetimeMs,
  suggestReplyCommand,
  translateDraftCommand,
  undoTranslationCommand,
  universalReadySchema,
  universalScriptFile,
  type TranslationPath,
} from './translation-wire';
import { settingsKey } from './trusted-storage';

type Tab = Browser.tabs.Tab;

const TICKET_KINDS = {
  translate: 'universal.translate',
  'suggest-reply': 'universal.suggest',
  'find-emoji': 'universal.emoji',
} as const;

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
      return lease && matchesDocument(lease, route)
        ? authorize(lease, route.path, route.operation)
        : undefined;
    },
  });

  async function authorize(
    lease: Lease,
    path: TranslationPath,
    operation: UniversalOperation = 'translate',
  ) {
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
    if (operation === 'suggest-reply') {
      if (path !== 'dedicated' || !replySuggestionAvailable(preferences)) return undefined;
    }
    if (operation === 'find-emoji' && !preferences.emojiFinderEnabled) return undefined;
    if (!(await allowedTranslationPaths(preferences, url)).includes(path)) return undefined;
    const destination = {
      configurationId: provider.id,
      configurationRevision: provider.revision,
      endpoint,
    };
    if (!(await access.authorize(destination, AbortSignal.timeout(8_000)))) return undefined;
    if (leases.get(tabId) !== lease || lease.expiresAt <= Date.now()) return undefined;
    return {
      mode: universalAdmissionMode(preferences, operation),
      locale: preferences.uiLocale,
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

  async function invoke(tab: Tab, operation: UniversalOperation): Promise<void> {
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
      const allowed = await allowedTranslationPaths(preferences, url);
      if (!current()) return;
      const paths: TranslationPath[] =
        operation === 'suggest-reply'
          ? allowed.includes('dedicated')
            ? ['dedicated']
            : []
          : allowed;
      if (paths.length === 0) return;
      const hostGrant = provider && (await access.describe(result.record));
      if (!current()) return;
      const setup = universalSetup(
        preferences,
        provider,
        hostGrant?.state === 'allowed',
        operation,
      );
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
        selectionTranslation: preferences.selectionTranslation,
        contextMessageLimit:
          preferences.experimentalContextEnabled && preferences.contextLimits.estimatedTokens > 0
            ? preferences.contextLimits.messageCount
            : 0,
        replySuggestionsEnabled: replySuggestionAvailable(preferences),
        replySuggestionMode: preferences.replySuggestionMode,
      });
      const prepared = universalReadySchema.safeParse(response);
      if (!current() || setup !== 'ready' || !prepared.success) return;
      const { composerId, claimId, path } = prepared.data;
      if (!lease.paths.includes(path)) return;
      const ticket = worker.invite({
        scope: { tabId, documentId: scope.documentId, frameId: 0, composerId },
        url,
        path,
        operation,
      });
      if (ticket) {
        await send(scope, {
          kind: TICKET_KINDS[operation],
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
  browser.runtime.onMessage.addListener((payload, sender, reply) =>
    handleInvocationMessage(payload, sender, reply, {
      extensionId: browser.runtime.id,
      leases,
      authorize: (lease, path) => authorize(lease, path),
      openEmoji: (tabId) => {
        void browser.tabs
          .get(tabId)
          .then((tab) => invoke(tab, 'find-emoji'))
          .catch(() => undefined);
      },
    }),
  );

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
