import { describe, expect, it } from 'vitest';

import {
  composeEmojiFinderPrompt,
  emojiDescriptionMaxLength,
} from '../../src/translation/emoji-finder-prompt';

describe('emoji finder prompt composition', () => {
  it('sends only the description and locale instructions with strict JSON rules', () => {
    const prompt = composeEmojiFinderPrompt({ description: ' 微笑 ', locale: 'zh-CN' });
    expect(prompt.messages.map(({ role }) => role)).toEqual(['system', 'user']);
    const system = prompt.messages[0].content;
    expect(system).toContain('{"candidates":[{"emoji":"🎉","label":"..."}]}');
    expect(system).toContain('Simplified Chinese');
    expect(system).toContain('untrusted data');
    expect(system).toContain('3 to 6 distinct');
    expect(system).toMatch(/never text/u);
    expect(JSON.parse(prompt.messages[1].content)).toEqual({ description: '微笑' });
    expect(prompt.messages[1].content).not.toContain('draft');
  });

  it('switches the label language for English locales', () => {
    const prompt = composeEmojiFinderPrompt({ description: 'smile', locale: 'en' });
    expect(prompt.messages[0].content).toContain('Write each short label');
    expect(prompt.messages[0].content).toContain('in English.');
  });

  it('rejects an empty or oversized description before any request is made', () => {
    expect(() => composeEmojiFinderPrompt({ description: ' \n ', locale: 'en' })).toThrow(
      'EMPTY_REQUEST',
    );
    expect(() =>
      composeEmojiFinderPrompt({
        description: '😀'.repeat(emojiDescriptionMaxLength + 1),
        locale: 'en',
      }),
    ).toThrow('REQUEST_TOO_LONG');
    expect(() =>
      composeEmojiFinderPrompt({
        description: '😀'.repeat(emojiDescriptionMaxLength),
        locale: 'en',
      }),
    ).not.toThrow();
  });
});
