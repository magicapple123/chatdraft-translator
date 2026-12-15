export const uiLocales = ['en', 'zh-CN'] as const;
export type UiLocale = (typeof uiLocales)[number];

export interface Preferences {
  uiLocale: UiLocale;
  universalMode: boolean;
}

export const defaultPreferences: Readonly<Preferences> = {
  uiLocale: 'en',
  universalMode: false,
};

export function isUiLocale(value: unknown): value is UiLocale {
  return uiLocales.some((locale) => locale === value);
}
