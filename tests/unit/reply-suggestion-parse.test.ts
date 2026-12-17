import { describe, expect, it } from 'vitest';

import {
  parseDirectSuggestion,
  parseReplySuggestion,
  parseSuggestionCandidates,
} from '../../src/translation/reply-suggestion-parse';

const three = ['Sure, Friday works.', 'Friday sounds good.', 'Yes, see you Friday!'];

function candidatesJson(value: unknown): string {
  return JSON.stringify({ suggestions: value });
}

describe('reply suggestion parsing', () => {
  it('accepts three distinct plain candidates and trims each one', () => {
    const raw = candidatesJson([
      '  Sure, Friday works. ',
      'Friday sounds good.',
      ' Yes, Friday! \n',
    ]);
    expect(parseSuggestionCandidates(raw)).toEqual([
      'Sure, Friday works.',
      'Friday sounds good.',
      'Yes, Friday!',
    ]);
    expect(parseReplySuggestion(raw, 'suggestion-candidates')).toEqual([
      'Sure, Friday works.',
      'Friday sounds good.',
      'Yes, Friday!',
    ]);
  });

  it('strips exactly one outer markdown code fence', () => {
    expect(parseSuggestionCandidates('```json\n' + candidatesJson(three) + '\n```')).toEqual(three);
    expect(parseSuggestionCandidates('```\n' + candidatesJson(three) + '```')).toEqual(three);
    expect(() =>
      parseSuggestionCandidates('Here you go:\n```json\n' + candidatesJson(three) + '\n```'),
    ).toThrow('PROVIDER_INVALID_RESPONSE');
    expect(() => parseSuggestionCandidates('```json\n' + candidatesJson(three))).toThrow(
      'PROVIDER_INVALID_RESPONSE',
    );
  });

  it.each([
    ['not json', 'Sure.'],
    ['a bare array', JSON.stringify(three)],
    ['null', 'null'],
    ['two suggestions', candidatesJson(three.slice(0, 2))],
    ['four suggestions', candidatesJson([...three, 'Extra'])],
    ['duplicates after trim', candidatesJson(['Same', ' Same ', 'Other'])],
    ['a non-string item', candidatesJson([three[0], 42, three[2]])],
    ['an empty item', candidatesJson([three[0], '   ', three[2]])],
    ['an invisible-only item', candidatesJson([three[0], '\u200B\u200C', three[2]])],
    ['an overlong item', candidatesJson([three[0], 'a'.repeat(4097), three[2]])],
    ['an extra key', JSON.stringify({ suggestions: three, extra: true })],
    ['a missing key', JSON.stringify({ replies: three })],
    ['trailing text', candidatesJson(three) + ' Done.'],
    ['a fenced array with prose', '```json\n' + candidatesJson(three) + '\n```\nHope this helps'],
  ])('rejects invalid candidate output: %s', (_label, raw) => {
    expect(() => parseSuggestionCandidates(raw)).toThrow('PROVIDER_INVALID_RESPONSE');
  });

  it('trims direct replies and rejects empty or oversized text', () => {
    expect(parseDirectSuggestion('  Yes, Friday works. \n')).toBe('Yes, Friday works.');
    expect(parseReplySuggestion('  Yes.  ', 'suggestion-direct')).toBe('Yes.');
    expect(() => parseDirectSuggestion(' \n\t ')).toThrow('PROVIDER_INVALID_RESPONSE');
    expect(() => parseDirectSuggestion('\u200B\uFEFF')).toThrow('PROVIDER_INVALID_RESPONSE');
    expect(() => parseDirectSuggestion('')).toThrow('PROVIDER_INVALID_RESPONSE');
    expect(() => parseDirectSuggestion('a'.repeat(1_048_577))).toThrow('PROVIDER_INVALID_RESPONSE');
    expect(parseDirectSuggestion('a'.repeat(1_048_576))).toHaveLength(1_048_576);
  });
});
