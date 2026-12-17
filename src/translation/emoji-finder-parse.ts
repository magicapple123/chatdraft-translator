import type { EmojiCandidate } from './task-contract';

export const maxEmojiCandidates = 6;
export const maxEmojiResponseBytes = 16 * 1024;
export const maxEmojiLabelCodePoints = 24;
const maxEmojiCodePoints = 16;

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const utf8 = new TextEncoder();
const allowedEmojiSequence =
  /\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Regional_Indicator}/u;
const emojiDecoration = /(?:\uFE0E|\uFE0F|\u200D|\u20E3|[\u{E0020}-\u{E007F}])/gu;
const emojiRemainder =
  /^(?:\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Regional_Indicator}|[\u200D])+$/u;
const controlCharacters = /[\p{Cc}\p{Cf}]+/gu;

/**
 * Accept exactly one emoji grapheme cluster: no words, punctuation, HTML,
 * whitespace or multi-emoji strings. Standard ZWJ, VS16, keycap, tag and skin
 * tone sequences stay intact.
 */
function cleanEmoji(value: string): string | undefined {
  const emoji = value.trim();
  if (!emoji || [...emoji].length > maxEmojiCodePoints) return undefined;
  if (!allowedEmojiSequence.test(emoji)) return undefined;
  const segments = Array.from(segmenter.segment(emoji));
  if (segments.length !== 1) return undefined;
  const body = emoji.replace(emojiDecoration, '').replace(/\p{Emoji_Modifier}/gu, '');
  if (!body || !emojiRemainder.test(body)) return undefined;
  return emoji;
}

function cleanLabel(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const label = value.replace(controlCharacters, '').replace(/\s+/gu, ' ').trim();
  if (!label) return undefined;
  return Array.from(label).slice(0, maxEmojiLabelCodePoints).join('').trim() || undefined;
}

function entries(parsed: unknown): unknown[] | undefined {
  if (Array.isArray(parsed)) return parsed;
  if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as { candidates?: unknown }).candidates)
  ) {
    return (parsed as { candidates: unknown[] }).candidates;
  }
  return undefined;
}

/**
 * Parse the model reply into at most six validated candidates. Returns
 * undefined when the reply is oversized or not the expected JSON shape; an
 * empty array means the model legitimately matched nothing.
 */
export function parseEmojiCandidates(text: string): EmojiCandidate[] | undefined {
  if (utf8.encode(text).length > maxEmojiResponseBytes) return undefined;
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*\n?([\s\S]*?)\n?\s*```$/iu.exec(trimmed);
  if (trimmed.includes('```') && !fenced) return undefined;
  const body = fenced?.[1] ?? trimmed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return undefined;
  }
  const list = entries(parsed);
  if (!list) return undefined;
  const candidates: EmojiCandidate[] = [];
  const seen = new Set<string>();
  for (const entry of list) {
    if (candidates.length === maxEmojiCandidates) break;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const { emoji, label } = entry as { emoji?: unknown; label?: unknown };
    if (typeof emoji !== 'string') continue;
    const clean = cleanEmoji(emoji);
    const cleanText = cleanLabel(label);
    if (!clean || !cleanText || seen.has(clean)) continue;
    seen.add(clean);
    candidates.push(Object.freeze({ emoji: clean, label: cleanText }));
  }
  return candidates;
}
