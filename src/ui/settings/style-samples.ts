import type { BuiltInStyleId } from '../../translation/styles';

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

export function styleSample(
  targetLanguage: string | null,
  style: BuiltInStyleId,
): string | undefined {
  return targetLanguage ? samples[targetLanguage]?.[style] : undefined;
}

export function sampleSource(targetLanguage: string | null): string {
  return targetLanguage?.startsWith('zh') ? 'Let’s talk again tomorrow!' : '我们明天再聊吧！';
}
