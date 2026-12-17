import { ProviderError } from './provider-errors';
import type { ReplySuggestionTaskMode } from './reply-suggestion-prompt';

export const suggestionCandidateCount = 3;
export const maxSuggestionLength = 4096;
export const maxDirectSuggestionLength = 1_048_576;
export type SuggestionCandidates = readonly [string, string, string];
const usableText = /[^\p{White_Space}\p{Default_Ignorable_Code_Point}]/u;

function invalidResponse(): ProviderError {
  return new ProviderError('PROVIDER_INVALID_RESPONSE');
}

/** Remove exactly one outer markdown code fence (``` or ```json) when it wraps the whole text. */
function stripSingleFence(raw: string): string {
  if (!raw.startsWith('```') || !raw.endsWith('```') || raw.length < 6) return raw;
  const newline = raw.indexOf('\n');
  if (newline < 0) return raw;
  const opener = raw.slice(0, newline).trim().toLowerCase();
  if (opener !== '```' && opener !== '```json') return raw;
  return raw.slice(newline + 1, -3).trim();
}

export function parseDirectSuggestion(raw: string): string {
  const text = raw.trim();
  if (!usableText.test(text) || text.length > maxDirectSuggestionLength) throw invalidResponse();
  return text;
}

export function parseSuggestionCandidates(raw: string): SuggestionCandidates {
  const candidate = stripSingleFence(raw.trim());
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    throw invalidResponse();
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw invalidResponse();
  }
  const record = parsed as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 1 || keys[0] !== 'suggestions') throw invalidResponse();
  const list = record.suggestions;
  if (!Array.isArray(list) || list.length !== suggestionCandidateCount) throw invalidResponse();
  const cleaned: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') throw invalidResponse();
    const value = item.trim();
    if (!usableText.test(value) || value.length > maxSuggestionLength) throw invalidResponse();
    cleaned.push(value);
  }
  const [first, second, third] = cleaned;
  if (first === undefined || second === undefined || third === undefined) throw invalidResponse();
  if (new Set(cleaned).size !== suggestionCandidateCount) throw invalidResponse();
  return [first, second, third];
}

export function parseReplySuggestion(
  raw: string,
  mode: ReplySuggestionTaskMode,
): string | SuggestionCandidates {
  return mode === 'suggestion-direct' ? parseDirectSuggestion(raw) : parseSuggestionCandidates(raw);
}
