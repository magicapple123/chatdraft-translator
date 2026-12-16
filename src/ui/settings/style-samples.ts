import type { BuiltInStyleId } from '../../translation/styles';
import { TARGET_LANGUAGES, type TargetLanguage } from './target-languages';

export type StyleSample = Readonly<Record<BuiltInStyleId, string>>;

const samples: Readonly<Partial<Record<string, StyleSample>>> = {
  en: {
    natural: "Let's catch up tomorrow!",
    casual: "Let's chat tomorrow!",
    friendly: 'Looking forward to talking tomorrow!',
    playful: 'Same time tomorrow? 😉',
    professional: 'Let’s continue our conversation tomorrow.',
    literal: 'Let’s talk again tomorrow!',
  },
  ja: {
    natural: 'また明日話そう！',
    casual: 'じゃ、また明日ね！',
    friendly: '明日また話せるのを楽しみにしてるね！',
    playful: '続きは明日のお楽しみ！',
    professional: 'また明日お話ししましょう。',
    literal: '明日また話しましょう！',
  },
  fr: {
    natural: 'On se reparle demain !',
    casual: 'À demain !',
    friendly: 'Au plaisir de te reparler demain !',
    playful: 'La suite demain !',
    professional: 'Reprenons cette discussion demain.',
    literal: 'Parlons à nouveau demain !',
  },
  es: {
    natural: '¡Hablamos mañana!',
    casual: '¡Hasta mañana!',
    friendly: '¡Qué ganas de hablar mañana!',
    playful: '¡Mañana más!',
    professional: 'Retomemos la conversación mañana.',
    literal: '¡Volvamos a hablar mañana!',
  },
  de: {
    natural: 'Wir sprechen uns morgen!',
    casual: 'Bis morgen!',
    friendly: 'Ich freue mich auf morgen!',
    playful: 'Morgen geht’s weiter!',
    professional: 'Lassen Sie uns morgen weiterreden.',
    literal: 'Reden wir morgen wieder!',
  },
  ko: {
    natural: '내일 다시 얘기해요!',
    casual: '내일 또 얘기하자!',
    friendly: '내일 또 얘기해요, 기대할게요!',
    playful: '다음 이야기는 내일 공개!',
    professional: '내일 다시 이야기 나누시죠.',
    literal: '내일 다시 이야기합시다!',
  },
  'zh-CN': {
    natural: '我们明天再聊吧！',
    casual: '明儿聊！',
    friendly: '期待明天再和你聊！',
    playful: '欲知后事，明天再聊！',
    professional: '我们明天再继续讨论。',
    literal: '让我们明天再谈吧！',
  },
  'zh-TW': {
    natural: '我們明天再聊吧！',
    casual: '明天聊！',
    friendly: '期待明天再和你聊！',
    playful: '未完待續，明天見！',
    professional: '我們明天再繼續討論。',
    literal: '讓我們明天再談吧！',
  },
};

const sourceSentences = {
  ar: 'لنتحدث مجددًا غدًا!',
  bg: 'Нека поговорим отново утре!',
  bn: 'আসুন আগামীকাল আবার কথা বলি!',
  cs: 'Pojďme si zítra znovu popovídat!',
  da: 'Lad os tale sammen igen i morgen!',
  de: 'Sprechen wir morgen wieder!',
  el: 'Ας μιλήσουμε ξανά αύριο!',
  en: 'Let’s talk again tomorrow!',
  es: '¡Hablemos de nuevo mañana!',
  fa: 'بیایید فردا دوباره صحبت کنیم!',
  fi: 'Jutellaan taas huomenna!',
  fil: 'Mag-usap ulit tayo bukas!',
  fr: 'Reparlons-en demain !',
  he: 'בואו נדבר שוב מחר!',
  hi: 'चलिए, कल फिर बात करते हैं!',
  hr: 'Razgovarajmo ponovno sutra!',
  hu: 'Beszéljünk újra holnap!',
  id: 'Ayo ngobrol lagi besok!',
  it: 'Parliamo di nuovo domani!',
  ja: 'また明日話そう！',
  ko: '내일 다시 이야기해요!',
  ms: 'Jom kita berbual lagi esok!',
  nl: 'Laten we morgen weer praten!',
  no: 'La oss snakkes igjen i morgen!',
  pl: 'Porozmawiajmy znowu jutro!',
  pt: 'Voltamos a falar amanhã!',
  'pt-BR': 'Conversamos de novo amanhã!',
  ro: 'Să vorbim din nou mâine!',
  ru: 'Давайте поговорим завтра ещё раз!',
  sk: 'Pohovorme si zajtra znova!',
  sv: 'Låt oss prata igen imorgon!',
  ta: 'நாளை மீண்டும் பேசுவோம்!',
  th: 'พรุ่งนี้มาคุยกันอีกนะ!',
  tr: 'Yarın tekrar konuşalım!',
  uk: 'Поговорімо знову завтра!',
  ur: 'آئیے کل دوبارہ بات کریں!',
  vi: 'Ngày mai lại trò chuyện tiếp nhé!',
  'zh-CN': '我们明天再聊吧！',
  'zh-TW': '我們明天再聊吧！',
} as const satisfies Record<TargetLanguage, string>;

export type SourceLanguage = TargetLanguage;

export interface ResolvedStyleSample {
  readonly language: SourceLanguage;
  readonly text: string;
  readonly sameLanguage: boolean;
}

const sourceLanguageSet: ReadonlySet<string> = new Set(TARGET_LANGUAGES);

function canonicalTag(tag: string): string | undefined {
  const trimmed = tag.trim();
  if (!trimmed) return undefined;
  try {
    const [canonical] = Intl.getCanonicalLocales(trimmed);
    return canonical;
  } catch {
    return undefined;
  }
}

function supportedLanguageFor(tag: string): SourceLanguage | undefined {
  const canonical = canonicalTag(tag);
  if (!canonical) return undefined;
  const lower = canonical.toLowerCase();
  if (sourceLanguageSet.has(lower)) {
    return TARGET_LANGUAGES.find((language) => language.toLowerCase() === lower);
  }
  const [rawBase, ...rest] = canonical.split('-');
  const base = rawBase?.toLowerCase();
  const parts = rest.map((part) => part.toLowerCase());
  if (!base) return undefined;
  const region = parts.find((part) => /^[a-z]{2}$|^\d{3}$/u.test(part));
  if (base === 'zh') {
    if (parts.includes('hant') || region === 'tw' || region === 'hk' || region === 'mo') {
      return 'zh-TW';
    }
    return 'zh-CN';
  }
  if (base === 'pt') return region === 'br' ? 'pt-BR' : 'pt';
  if (base === 'fil') return 'fil';
  return sourceLanguageSet.has(base)
    ? TARGET_LANGUAGES.find((language) => language.toLowerCase() === base)
    : undefined;
}

function deviceLanguages(languages?: readonly string[]): readonly string[] {
  if (languages !== undefined) return languages;
  if (typeof navigator === 'undefined') return [];
  if (navigator.languages && navigator.languages.length > 0) return navigator.languages;
  return navigator.language ? [navigator.language] : [];
}

function sourceLanguageFor(
  targetLanguage: string | null,
  languages?: readonly string[],
): SourceLanguage {
  for (const tag of deviceLanguages(languages)) {
    try {
      const language = supportedLanguageFor(tag);
      if (language) return language;
    } catch {
      // Ignore malformed tags and keep looking.
    }
  }
  return targetLanguage?.startsWith('zh') ? 'en' : 'zh-CN';
}

export function resolveStyleSample(
  targetLanguage: string | null,
  languages?: readonly string[],
): ResolvedStyleSample {
  const language = sourceLanguageFor(targetLanguage, languages);
  const target = targetLanguage ? supportedLanguageFor(targetLanguage) : undefined;
  return {
    language,
    text: sourceSentences[language],
    sameLanguage: target !== undefined && target === language,
  };
}

export function sampleSource(targetLanguage: string | null, languages?: readonly string[]): string {
  return resolveStyleSample(targetLanguage, languages).text;
}

export function styleSample(
  targetLanguage: string | null,
  style: BuiltInStyleId,
): string | undefined {
  return targetLanguage ? samples[targetLanguage]?.[style] : undefined;
}
