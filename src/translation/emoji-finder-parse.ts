import type { EmojiCandidate } from './task-contract';

export const maxEmojiCandidates = 6;
const maxEmojiLength = 16;
const maxLabelLength = 48;
const minLabelLength = 1;

function cleanEmoji(value: string): string | undefined {
  const emoji = value.trim();
  if (!emoji || emoji.length > maxEmojiLength) return undefined;
  if (/[\p{L}\s]/u.test(emoji.replace(/[\uFE0E\uFE0F\u20E3]/gu, ''))) return undefined;
  return /\p{Extended_Pictographic}/u.test(emoji) ? emoji : undefined;
}

function cleanLabel(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const label = value.replace(/\s+/gu, ' ').trim();
  if (label.length < minLabelLength || [...label].length > maxLabelLength) return undefined;
  return /[\p{L}\p{N}]/u.test(label) ? label : undefined;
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
 * undefined when the reply is not the expected JSON shape.
 */
export function parseEmojiCandidates(text: string): EmojiCandidate[] | undefined {
  const trimmed = text.trim();
  const unfenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/iu.exec(trimmed)?.[1] ?? trimmed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(unfenced);
  } catch {
    return undefined;
  }
  const list = entries(parsed);
  if (!list) return undefined;
  const candidates: EmojiCandidate[] = [];
  const seen = new Set<string>();
  for (const entry of list) {
    if (candidates.length === maxEmojiCandidates) break;
    if (!entry || typeof entry !== 'object') continue;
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
