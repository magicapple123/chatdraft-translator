import { type Browser, browser } from 'wxt/browser';

import type { DocumentInvitation } from '../../../src/runtime/translation-document';
import type { TranslationPath } from '../../../src/runtime/translation-wire';
import {
  createTranslationWorker,
  type TranslationRoute,
} from '../../../src/runtime/translation-worker';
import { OpenAICompatibleProvider } from '../../../src/translation/openai/openai-compatible';
import type { SuggestionContext } from '../../../src/website-integration/editor/editor-task';
import type { TranslationMode } from '../../../src/translation/task-contract';
import type { ReplySuggestionTaskMode } from '../../../src/translation/reply-suggestion-prompt';
import { TranslationTaskManager } from '../../../src/translation/task-manager';

// Fixture bundles have their own paths, independent of the production WXT path registry.
declare const chrome: { readonly scripting: typeof Browser.scripting };

const credentialKey = 'fixture.provider.credential';
const protectedStorage = browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
const bootId = crypto.randomUUID();
const policy: {
  site: boolean;
  provider: boolean;
  disclosed: boolean;
  enabled: boolean;
  mode: TranslationMode;
  replySuggestions: boolean;
  replyContext: boolean;
  replySuggestionMode: 'choose-candidates' | 'direct-replace';
} = {
  site: true,
  provider: true,
  disclosed: true,
  enabled: true,
  mode: 'instant-replace',
  replySuggestions: true,
  replyContext: true,
  replySuggestionMode: 'choose-candidates',
};
let origin = '';
let baseUrl = '';

interface FixtureTarget {
  readonly tabId: number;
  readonly frameId: number;
  readonly documentId: string;
  readonly url: string;
}

export type FixtureAction =
  | {
      readonly kind: 'launch';
      readonly invitation: DocumentInvitation;
      readonly suggestion?: SuggestionContext;
    }
  | { readonly kind: 'choose'; readonly editorId: string; readonly index: number }
  | { readonly kind: 'probe'; readonly invocationId: string; readonly start?: unknown }
  | { readonly kind: 'confirm' | 'cancel' | 'undo'; readonly editorId: string }
  | { readonly kind: 'check-storage' };

async function providerAllowed(): Promise<boolean> {
  if (!baseUrl || !policy.provider || !policy.disclosed) return false;
  const granted = await browser.permissions.contains({ origins: ['http://127.0.0.1/*'] });
  return granted && policy.provider && policy.disclosed;
}

function siteAllowed(route: TranslationRoute): boolean {
  return (
    policy.site &&
    URL.parse(route.url)?.origin === origin &&
    (route.path === 'dedicated' || policy.enabled)
  );
}

const provider = new OpenAICompatibleProvider(async (destination) => {
  return (
    destination.configurationId === 'synthetic' &&
    destination.configurationRevision === 1 &&
    (await providerAllowed()) &&
    destination.endpoint === baseUrl + '/v1/chat/completions'
  );
});

const worker = createTranslationWorker(new TranslationTaskManager(provider), {
  extensionId: browser.runtime.id,
  async prepare(route: TranslationRoute) {
    if (route.operation === 'suggest-reply') {
      if (route.path !== 'dedicated' || !policy.replySuggestions || !policy.replyContext) {
        return undefined;
      }
    }
    if (!siteAllowed(route) || !(await providerAllowed())) return undefined;
    await protectedStorage;
    const store = await browser.storage.local.get(credentialKey);
    const apiKey: unknown = store[credentialKey];
    if (typeof apiKey !== 'string' || !siteAllowed(route) || !policy.provider || !policy.disclosed)
      return undefined;
    const suggestionMode: ReplySuggestionTaskMode =
      policy.replySuggestionMode === 'direct-replace'
        ? 'suggestion-direct'
        : 'suggestion-candidates';
    return {
      mode: route.operation === 'suggest-reply' ? suggestionMode : policy.mode,
      locale: 'en',
      targetLanguage: 'zh-CN',
      timeoutMs: 25_000,
      ...(route.operation === 'suggest-reply' && {
        contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
      }),
      provider: {
        configurationId: 'synthetic',
        configurationRevision: 1,
        baseUrl,
        apiKey,
        model: 'fixture',
      },
    };
  },
});
browser.runtime.onConnect.addListener(worker.connect);

const translationFixtureWorker = {
  bootId,
  async initialize(pageOrigin: string, providerOrigin: string, token?: string) {
    origin = pageOrigin;
    baseUrl = providerOrigin;
    await protectedStorage;
    if (token) await browser.storage.local.set({ [credentialKey]: token });
  },
  change(overrides: Partial<typeof policy>) {
    Object.assign(policy, overrides);
    worker.invalidate((route) => !siteAllowed(route) || !policy.provider || !policy.disclosed);
  },
  async target(topUrl: string, frameUrl: string = topUrl): Promise<FixtureTarget> {
    const tabs = await browser.tabs.query({});
    const tabId = tabs.find((tab) => tab.url === topUrl)?.id;
    if (tabId === undefined) throw new Error('Synthetic tab not found');
    const documents = await browser.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => location.href,
    });
    const current = documents.find(({ result }) => result === frameUrl);
    if (!current?.documentId) throw new Error('Synthetic document not found');
    return { tabId, frameId: current.frameId, documentId: current.documentId, url: frameUrl };
  },
  ticket(
    target: FixtureTarget,
    composerId: string,
    path: TranslationPath,
    operation: TranslationRoute['operation'] = 'translate',
  ): DocumentInvitation {
    const { url, ...identity } = target;
    const scope = { ...identity, composerId };
    const credentials = worker.invite({ scope, url, path, operation });
    if (!credentials) throw new Error('Invitation unavailable');
    return { ...credentials, scope, path };
  },
  async deliver(target: FixtureTarget, action: FixtureAction) {
    const destination = { tabId: target.tabId, documentIds: [target.documentId] };
    await chrome.scripting.executeScript({ target: destination, files: ['content.js'] });
    await browser.scripting.executeScript({
      target: destination,
      func: (input: FixtureAction) => {
        globalThis.translationFixtureContent(input);
      },
      args: [action],
    });
  },
};

declare global {
  var fixtureTranslationWorker: typeof translationFixtureWorker;
  var translationFixtureContent: (action: FixtureAction) => void;
}

globalThis.fixtureTranslationWorker = translationFixtureWorker;
