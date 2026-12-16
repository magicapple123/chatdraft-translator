import { expect, it } from 'vitest';

import { TARGET_LANGUAGES } from '../../src/ui/settings/target-languages';
import { resolveStyleSample, sampleSource, styleSample } from '../../src/ui/settings/style-samples';

it('covers all 39 target languages with unique source sentences', () => {
  expect(TARGET_LANGUAGES).toHaveLength(39);
  expect(new Set(TARGET_LANGUAGES).size).toBe(39);
  const texts = new Set<string>();
  for (const target of TARGET_LANGUAGES) {
    const resolved = resolveStyleSample(target, [target]);
    expect(resolved.language).toBe(target);
    expect(resolved.text.length).toBeGreaterThan(0);
    expect(resolved.sameLanguage).toBe(true);
    texts.add(resolved.text);
  }
  expect(texts.size).toBe(39);
});

it('resolves exact tags, base languages and script or region variants', () => {
  expect(resolveStyleSample('ja', ['ja-JP']).language).toBe('ja');
  expect(resolveStyleSample('en', ['en-GB']).language).toBe('en');
  expect(resolveStyleSample('zh-CN', ['zh-Hant']).language).toBe('zh-TW');
  expect(resolveStyleSample('zh-CN', ['zh-HK']).language).toBe('zh-TW');
  expect(resolveStyleSample('zh-CN', ['zh-TW']).language).toBe('zh-TW');
  expect(resolveStyleSample('zh-CN', ['zh-SG']).language).toBe('zh-CN');
  expect(resolveStyleSample('pt', ['pt-PT']).language).toBe('pt');
  expect(resolveStyleSample('pt', ['pt-BR']).language).toBe('pt-BR');
  expect(resolveStyleSample('fil', ['fil-PH']).language).toBe('fil');
  expect(resolveStyleSample('de', ['de-DE']).language).toBe('de');
});

it('uses the ordered device language list and ignores malformed tags', () => {
  expect(resolveStyleSample('en', ['not_a_locale', 'fr-CA', 'ja-JP']).language).toBe('fr');
  expect(resolveStyleSample('en', ['xx-YY', 'en-US']).language).toBe('en');
  expect(resolveStyleSample('en', []).language).toBe('zh-CN');
  expect(resolveStyleSample('zh-TW', ['', '???']).language).toBe('en');
  expect(resolveStyleSample(null, ['ja-JP']).language).toBe('ja');
  expect(resolveStyleSample('en', ['de-DE']).sameLanguage).toBe(false);
  expect(resolveStyleSample('zh-TW', ['zh-Hant-TW']).sameLanguage).toBe(true);
  expect(resolveStyleSample('zh-CN', ['zh-TW']).sameLanguage).toBe(false);
  expect(resolveStyleSample(null, ['zh-CN']).sameLanguage).toBe(false);
});

it('keeps the source sentence wrapper and style output samples', () => {
  const resolved = resolveStyleSample('ja', ['ja-JP']);
  expect(sampleSource('ja', ['ja-JP'])).toBe(resolved.text);
  expect(styleSample('ja', 'friendly')).toBe('明日また話せるのを楽しみにしてるね！');
  expect(styleSample(null, 'natural')).toBeUndefined();
  expect(styleSample('xx', 'natural')).toBeUndefined();
});
