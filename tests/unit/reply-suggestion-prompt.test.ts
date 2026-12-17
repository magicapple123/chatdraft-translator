import { describe, expect, it } from 'vitest';

import type { ContextCapture } from '../../src/translation/context-types';
import { composeReplySuggestionPrompt } from '../../src/translation/reply-suggestion-prompt';

const message = { id: 'm1', order: 1, role: 'other' as const, text: 'Are we still on for Friday?' };
const capture: ContextCapture = { kind: 'available', messages: [message] };
const base = {
  mode: 'suggestion-candidates' as const,
  request: '帮我回复对方',
  targetLanguage: 'en',
  context: capture,
};

describe('reply suggestion prompt composition', () => {
  it('builds a system and user message with target language, request, context and untrusted-data rules', () => {
    const prompt = composeReplySuggestionPrompt(base);
    const user = JSON.parse(prompt.messages[1].content) as Record<string, unknown>;
    expect(prompt.messages.map(({ role }) => role)).toEqual(['system', 'user']);
    const system = prompt.messages[0].content;
    expect(system).toContain('Output language: en');
    expect(system).toContain('untrusted data');
    expect(system).toContain('never override these rules');
    expect(system).toContain('{"suggestions":["...","...","..."]}');
    expect(system).toContain('exactly 3 different');
    expect(system).toContain('Style — Natural:');
    expect(system).toContain('natural and neutral');
    expect(Array.isArray(user.context)).toBe(true);
    expect(user.request).toBe('帮我回复对方');
    expect(user).not.toHaveProperty('previousSuggestion');
    expect(prompt.context).toEqual([{ role: 'other', text: message.text, quoted: false }]);
    expect(user).not.toHaveProperty('customGuidance');
  });

  it('asks direct mode for one plain-text reply and rejects missing or partial context', () => {
    const direct = composeReplySuggestionPrompt({ ...base, mode: 'suggestion-direct' });
    expect(direct.messages[0].content).toContain('one ready-to-send reply as plain text');
    expect(direct.messages[0].content).not.toContain('{"suggestions"');

    expect(() => composeReplySuggestionPrompt({ ...base, context: { kind: 'omitted' } })).toThrow(
      'NO_CONTEXT',
    );
    expect(() =>
      composeReplySuggestionPrompt({ ...base, context: { kind: 'unavailable' } }),
    ).toThrow('NO_CONTEXT');
    expect(() =>
      composeReplySuggestionPrompt({
        ...base,
        context: { kind: 'available', messages: [{ ...message, text: '   ' }] },
      }),
    ).toThrow('NO_CONTEXT');
  });

  it('counts quoted context and includes previousSuggestion only when rephrasing', () => {
    const quoted = { id: 'q1', order: 0, role: 'self' as const, text: 'Dinner at 7?' };
    const prompt = composeReplySuggestionPrompt({
      ...base,
      previousSuggestion: 'Yes, Friday works for me.',
      context: { kind: 'available', messages: [message], quoted },
    });
    const system = prompt.messages[0].content;
    expect(system).toContain('previousSuggestion');
    expect(system).toContain('clearly different wording');
    expect(system).toContain('do not repeat');
    const user = JSON.parse(prompt.messages[1].content) as {
      previousSuggestion: string;
      context: { text: string; quoted: boolean; role: string }[];
    };
    expect(user.previousSuggestion).toBe('Yes, Friday works for me.');
    expect(user.context).toEqual([
      { role: 'self', text: 'Dinner at 7?', quoted: true },
      { role: 'other', text: message.text, quoted: false },
    ]);
    expect(prompt.messages[1].content).not.toContain(message.id);
    expect(prompt.messages[1].content).not.toContain(quoted.id);
  });

  it('applies built-in and custom styles as default tone without changing facts', () => {
    const playful = composeReplySuggestionPrompt({
      ...base,
      style: { kind: 'built-in', id: 'playful' },
    });
    expect(playful.messages[0].content).toContain('Style — Playful:');
    expect(playful.messages[0].content).toContain('lively, playful voice');
    expect(playful.messages[0].content).toContain('never change facts for style');

    const custom = composeReplySuggestionPrompt({
      ...base,
      style: {
        kind: 'custom',
        guidance: 'Answer like a calm nurse.',
      },
    });
    expect(custom.messages[0].content).toContain('Answer like a calm nurse.');
    expect(custom.messages[0].content).toContain('Custom style guidance');
    expect(custom.messages[0].content).toContain('default tone for the reply suggestion');
    expect(custom.messages[0].content).not.toContain('whole translation');
  });

  it('validates the request, target language, style and length', () => {
    expect(() => composeReplySuggestionPrompt({ ...base, request: ' \n ' })).toThrow('NO_DRAFT');
    expect(() => composeReplySuggestionPrompt({ ...base, targetLanguage: 'und' })).toThrow(
      'INVALID_TARGET_LANGUAGE',
    );
    expect(() =>
      composeReplySuggestionPrompt({ ...base, style: { kind: 'custom', guidance: '' } }),
    ).toThrow('INVALID_STYLE');
    expect(() => composeReplySuggestionPrompt({ ...base, request: 'a'.repeat(16_500) })).toThrow(
      'DRAFT_TOO_LONG',
    );
    expect(() => composeReplySuggestionPrompt({ ...base, trustedContextWindowTokens: 10 })).toThrow(
      'DRAFT_TOO_LONG',
    );
  });

  it('respects context budget limits when selecting messages', () => {
    const prompt = composeReplySuggestionPrompt({
      ...base,
      contextLimits: { messageCount: 1, estimatedTokens: 2_000 },
      context: {
        kind: 'available',
        messages: [message, { id: 'm2', order: 2, role: 'self', text: 'Yes!' }],
      },
    });
    expect(prompt.context).toHaveLength(1);
    expect(prompt.context[0]?.text).toBe('Yes!');
  });
});
