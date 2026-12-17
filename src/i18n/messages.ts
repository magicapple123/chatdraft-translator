import type { UiLocale } from '../settings/preferences';
import { en, type MessageKey } from './en';
import { zhCN } from './zh-CN';

export type LocaleCatalog = Partial<Record<MessageKey, string>>;

export const catalogs: Readonly<Record<UiLocale, LocaleCatalog>> = {
  en,
  'zh-CN': zhCN,
};

export const localeLabelKeys = {
  en: 'languageEnglish',
  'zh-CN': 'languageSimplifiedChinese',
} as const satisfies Record<UiLocale, MessageKey>;

export const universalSetupMessageKeys = {
  target: 'universalChooseTarget',
  provider: 'universalChooseProvider',
  permission: 'universalAllowProvider',
  'reply-off': 'universalSuggestionOff',
  'reply-context': 'universalSuggestionNeedsContext',
  'emoji-off': 'emojiFindOff',
  'site-off': 'emojiFindSiteOff',
} as const satisfies Record<
  'target' | 'provider' | 'permission' | 'reply-off' | 'reply-context' | 'emoji-off' | 'site-off',
  MessageKey
>;

export function renderMessage(locale: UiLocale, key: MessageKey, resources = catalogs): string {
  return lookup(resources[locale], key) ?? lookup(en, key) ?? en.settingsUnavailable;
}

function lookup(catalog: LocaleCatalog | undefined, key: MessageKey): string | undefined {
  if (!catalog || !Object.hasOwn(catalog, key)) return;
  const text = catalog[key];
  return typeof text === 'string' && text.trim() ? text : undefined;
}
