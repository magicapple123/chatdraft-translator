import { describe, expect, it } from 'vitest';

import {
  maxEmojiLabelCodePoints,
  parseEmojiCandidates,
} from '../../src/translation/emoji-finder-parse';

function candidatesJson(value: unknown): string {
  return JSON.stringify({ candidates: value });
}

describe('emoji candidate parsing', () => {
  it('keeps valid emoji with trimmed labels in order and up to six items', () => {
    const raw = candidatesJson([
      { emoji: ' 😊 ', label: '  Warm   smile ' },
      { emoji: '🙏', label: 'Thanks' },
      { emoji: '👍🏽', label: 'Thumbs up' },
      { emoji: '👩🏽‍💻', label: 'Woman technologist' },
      { emoji: '❤️', label: 'Red heart' },
      { emoji: '🇨🇳', label: 'Flag of China' },
      { emoji: '🎉', label: 'Party' },
    ]);
    expect(parseEmojiCandidates(raw)).toEqual([
      { emoji: '😊', label: 'Warm smile' },
      { emoji: '🙏', label: 'Thanks' },
      { emoji: '👍🏽', label: 'Thumbs up' },
      { emoji: '👩🏽‍💻', label: 'Woman technologist' },
      { emoji: '❤️', label: 'Red heart' },
      { emoji: '🇨🇳', label: 'Flag of China' },
    ]);
  });

  it('accepts one outer json code fence and rejects extra prose or fences', () => {
    const body = candidatesJson([{ emoji: '😊', label: 'smile' }]);
    expect(parseEmojiCandidates('```json\n' + body + '\n```')).toEqual([
      { emoji: '😊', label: 'smile' },
    ]);
    expect(parseEmojiCandidates('```\n' + body + '\n```')).toEqual([
      { emoji: '😊', label: 'smile' },
    ]);
    expect(parseEmojiCandidates('Here you go:\n```json\n' + body + '\n```')).toBeUndefined();
    expect(parseEmojiCandidates('```json\n' + body)).toBeUndefined();
  });

  it('drops text, URLs, HTML, letters, digits, controls, duplicates and multi-emoji items', () => {
    const raw = candidatesJson([
      { emoji: 'smile', label: 'word' },
      { emoji: 'http://example.test', label: 'url' },
      { emoji: '<b>😊</b>', label: 'html' },
      { emoji: '😊😊', label: 'two emoji' },
      { emoji: '1️⃣', label: 'keycap digit' },
      { emoji: 'A', label: 'letter' },
      { emoji: '👍\u0007', label: 'control emoji' },
      { emoji: '😊', label: 'First smile' },
      { emoji: '😊', label: 'Duplicate smile' },
      { emoji: '🙏', label: '' },
      { emoji: '🎉', label: '   \u0007  ' },
      { emoji: '🔥', label: 'fire' },
    ]);
    expect(parseEmojiCandidates(raw)).toEqual([
      { emoji: '😊', label: 'First smile' },
      { emoji: '🔥', label: 'fire' },
    ]);
  });

  it('truncates labels to the code point budget and removes control characters', () => {
    const long = '😀'.repeat(30);
    const parsed = parseEmojiCandidates(
      candidatesJson([{ emoji: '😀', label: '  a\u0000b\tc ' + long }]),
    );
    expect(parsed).toHaveLength(1);
    const label = parsed?.[0]?.label ?? '';
    expect(Array.from(label)).toHaveLength(maxEmojiLabelCodePoints);
    expect(label.startsWith('abc 😀')).toBe(true);
    expect(Array.from(label).some((character) => character.charCodeAt(0) < 0x20)).toBe(false);
  });

  it('returns an empty list for a well-formed reply that matched nothing', () => {
    expect(parseEmojiCandidates('{"candidates":[]}')).toEqual([]);
    expect(parseEmojiCandidates(candidatesJson([{ emoji: 'plain text', label: 'x' }]))).toEqual(
      [],
    );
  });

  it.each([
    ['not json', 'Try 😊'],
    ['missing candidates', '{"items":[]}'],
    ['wrong candidates type', '{"candidates":"😊"}'],
    ['null', 'null'],
    ['an empty string', '   '],
    ['trailing prose', '{"candidates":[{"emoji":"😊","label":"smile"}]} Done.'],
  ])('fails closed for invalid response shape: %s', (_label, raw) => {
    expect(parseEmojiCandidates(raw)).toBeUndefined();
  });

  it('rejects a response above 16 KiB before parsing', () => {
    const padding = 'x'.repeat(17 * 1024);
    expect(
      parseEmojiCandidates(candidatesJson([{ emoji: '😊', label: 'smile' }]) + ' ' + padding),
    ).toBeUndefined();
  });
});