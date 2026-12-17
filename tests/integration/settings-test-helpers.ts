import { vi } from 'vitest';

import {
  settingsPortName,
  settingsProtocolVersion,
  type OptionsReadyView,
  type SettingsPort,
  type SettingsRequest,
  type SettingsResponse,
} from '../../src/runtime/settings-protocol';
import { createSettingsWorker } from '../../src/runtime/settings-worker';
import { createTrustedStorage } from '../../src/runtime/trusted-storage';
import { SettingsStore } from '../../src/settings/settings-store';

export const origin = 'chrome-extension://synthetic';
export const pages = {
  extensionId: 'synthetic',
  origin,
  optionsUrl: origin + '/options.html',
  popupUrl: origin + '/popup.html',
};

export function fakePort(
  sender: SettingsPort['sender'] = { id: pages.extensionId, url: pages.optionsUrl },
) {
  const messages = new Set<(message: unknown) => void>();
  const disconnects = new Set<() => void>();
  return {
    name: settingsPortName,
    sender,
    onMessage: { addListener: (listener: (message: unknown) => void) => messages.add(listener) },
    onDisconnect: { addListener: (listener: () => void) => disconnects.add(listener) },
    postMessage: vi.fn<(message: SettingsRequest | SettingsResponse) => void>(),
    disconnect: vi.fn(() => disconnects.forEach((listener) => listener())),
    receive: (message: unknown) => messages.forEach((listener) => listener(message)),
  } satisfies SettingsPort & { receive(message: unknown): void };
}

export function setupWorker() {
  let stored: Record<string, unknown> = {};
  const area = {
    setAccessLevel: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    get: vi.fn(async () => structuredClone(stored)),
    set: vi.fn(async (items: Record<string, unknown>) => {
      stored = structuredClone(items);
    }),
  };
  const connect = createSettingsWorker(new SettingsStore(createTrustedStorage(area)), pages);
  return { area, connect };
}

export const get = {
  version: settingsProtocolVersion,
  kind: 'settings.get',
  requestId: 'read',
} as const;
export const update = {
  version: settingsProtocolVersion,
  kind: 'settings.update',
  requestId: 'write',
  expectedRevision: 0,
  patch: { uiLocale: 'zh-CN' },
} as const;

export const freshPreferences: NonNullable<OptionsReadyView['translation']>['preferences'] = {
  universalMode: true,
  discordEnabled: false,
  instagramEnabled: false,
  telegramEnabled: false,
  xEnabled: false,
  redditEnabled: false,
  tiktokEnabled: false,
  facebookEnabled: false,
  whatsappEnabled: false,
  youtubeEnabled: false,
  threadsEnabled: false,
  targetLanguage: null,
  mode: 'instant-replace',
  styleId: 'natural',
  customStyles: [],
  contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
  selectionTranslation: false,
  experimentalContextEnabled: false,
  replySuggestionsEnabled: false,
  replySuggestionMode: 'choose-candidates',
  emojiFinderEnabled: false,
};

export const optionsTranslation: NonNullable<OptionsReadyView['translation']> = {
  preferences: freshPreferences,
  providers: [],
  defaultProviderId: null,
};

export const ready = (
  revision: number,
  uiLocale: 'en' | 'zh-CN',
  translation: NonNullable<OptionsReadyView['translation']> = optionsTranslation,
): OptionsReadyView => ({ state: 'ready', uiLocale, revision, translation });

export function result(
  requestId: string,
  view: Extract<SettingsResponse, { kind: 'settings.result' }>['view'],
): Extract<SettingsResponse, { kind: 'settings.result' }> {
  return { version: settingsProtocolVersion, kind: 'settings.result', requestId, view };
}
