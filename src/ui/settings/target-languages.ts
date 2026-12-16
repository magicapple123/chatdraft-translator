export const TARGET_LANGUAGES = [
  'ar',
  'bg',
  'bn',
  'cs',
  'da',
  'de',
  'el',
  'en',
  'es',
  'fa',
  'fi',
  'fil',
  'fr',
  'he',
  'hi',
  'hr',
  'hu',
  'id',
  'it',
  'ja',
  'ko',
  'ms',
  'nl',
  'no',
  'pl',
  'pt',
  'pt-BR',
  'ro',
  'ru',
  'sk',
  'sv',
  'ta',
  'th',
  'tr',
  'uk',
  'ur',
  'vi',
  'zh-CN',
  'zh-TW',
] as const;

export type TargetLanguage = (typeof TARGET_LANGUAGES)[number];

const targetLanguageSet: ReadonlySet<string> = new Set(TARGET_LANGUAGES);

export function isTargetLanguage(value: string): value is TargetLanguage {
  return targetLanguageSet.has(value);
}
