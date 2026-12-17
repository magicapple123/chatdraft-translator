import { browser } from 'wxt/browser';

import type { SettingsRecord } from '../settings/settings-record';
import type { TaskAdmissionMode } from '../translation/task-contract';
import type { TranslationPath, UniversalMessage, UniversalScope } from './translation-wire';
import type { TranslationRoute } from './translation-worker';

export interface Lease {
  readonly scope: UniversalScope;
  readonly signature: string;
  readonly destination: URL | undefined;
  readonly paths: readonly TranslationPath[];
  expiresAt: number;
}

export function matchesDocument(lease: Lease, route: TranslationRoute): boolean {
  return lease.scope.documentId === route.scope.documentId && lease.scope.url === route.url;
}

export function send(scope: UniversalScope, message: UniversalMessage): Promise<unknown> {
  return browser.tabs
    .sendMessage(scope.tabId, message, { documentId: scope.documentId })
    .catch(() => undefined);
}

export function includesHost(pattern: string, url: URL): boolean {
  const [protocol, host] = pattern.split('://');
  return (
    pattern === '<all_urls>' ||
    ((protocol === '*' || protocol + ':' === url.protocol) &&
      (host === '*/*' || host === url.hostname + '/*'))
  );
}

export type UniversalOperation = 'translate' | 'suggest-reply' | 'find-emoji';
export type UniversalSetup =
  | 'ready'
  | 'target'
  | 'provider'
  | 'permission'
  | 'reply-off'
  | 'reply-context'
  | 'emoji-off'
  | 'site-off';

type Preferences = SettingsRecord['preferences'];

export function replySuggestionAvailable(preferences: Preferences): boolean {
  return (
    preferences.replySuggestionsEnabled &&
    preferences.experimentalContextEnabled &&
    preferences.contextLimits.messageCount > 0 &&
    preferences.contextLimits.estimatedTokens > 0
  );
}

export function universalSetup(
  preferences: Preferences,
  provider: unknown,
  permissionAllowed: boolean,
  operation: UniversalOperation,
): UniversalSetup {
  if (!preferences.targetLanguage) return 'target';
  if (!provider) return 'provider';
  if (!permissionAllowed) return 'permission';
  if (operation === 'suggest-reply') {
    if (!preferences.replySuggestionsEnabled) return 'reply-off';
    if (
      !preferences.experimentalContextEnabled ||
      preferences.contextLimits.messageCount === 0 ||
      preferences.contextLimits.estimatedTokens === 0
    ) {
      return 'reply-context';
    }
  }
  if (operation === 'find-emoji' && !preferences.emojiFinderEnabled) return 'emoji-off';
  return 'ready';
}

export function universalAdmissionMode(
  preferences: Preferences,
  operation: UniversalOperation,
): TaskAdmissionMode {
  if (operation === 'translate') return preferences.mode;
  if (operation === 'find-emoji') return 'emoji-candidates';
  return preferences.replySuggestionMode === 'direct-replace'
    ? 'suggestion-direct'
    : 'suggestion-candidates';
}
