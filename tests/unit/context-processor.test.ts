import { describe, expect, it } from 'vitest';

import {
  defaultContextLimits,
  estimateTokensFromBytes,
  planContextBudget,
  utf8Bytes,
} from '../../src/translation/context-budget';
import { selectContext } from '../../src/translation/context-processor';
import type { ContextMessage } from '../../src/translation/context-types';

const budget = { messageCount: 10, estimatedTokens: 2000, encodedBytes: 16 * 1024 };

function message(
  order: number,
  text: string,
  id = String(order),
  role: ContextMessage['role'] = 'unknown',
): ContextMessage {
  return { id, order, text, role };
}

describe('scoped context selection', () => {
  it('puts a resolved quote ahead of recent messages for allocation, then emits in dialogue order', () => {
    const older = message(2, 'Quoted plan', 'quote-id', 'other');
    const newest = message(15, 'Recent reply', 'reply-id', 'self');
    const selected = selectContext(
      {
        kind: 'available',
        messages: [newest, older, message(14, 'Falls out of the window')],
        quoted: older,
      },
      { ...budget, messageCount: 2 },
    );
    expect(selected).toEqual([
      { role: 'other', text: older.text, quoted: true },
      { role: 'self', text: newest.text, quoted: false },
    ]);
    expect(Object.isFrozen(selected)).toBe(true);
    expect(selected.every(Object.isFrozen)).toBe(true);
  });

  it('includes a separately captured quote without exceeding the message count', () => {
    const quoted = message(1, 'Quoted outside the rendered list');
    expect(
      selectContext({ kind: 'available', messages: [], quoted }, { ...budget, messageCount: 1 }),
    ).toEqual([{ role: 'unknown', text: quoted.text, quoted: true }]);
  });

  it('drops duplicate IDs and preserves identical text from different messages', () => {
    const selected = selectContext(
      {
        kind: 'available',
        messages: [
          message(5, 'Current version', 'same'),
          message(1, 'Old version', 'same'),
          message(6, 'Same text', 'another', 'other'),
          message(6, 'Same text', 'third', 'self'),
          message(7, '\n \u200b\t'),
          message(8, 'No scoped ID', ''),
          message(Infinity, 'Invalid order'),
        ],
      },
      budget,
    );
    expect(selected).toEqual([
      { role: 'unknown', text: 'Current version', quoted: false },
      { role: 'other', text: 'Same text', quoted: false },
      { role: 'self', text: 'Same text', quoted: false },
    ]);
  });

  it('skips whole oversize messages and can still fill remaining space with older smaller ones', () => {
    const short = message(2, 'Hi');
    const huge = message(3, '👩🏽‍💻'.repeat(900));
    const selected = selectContext(
      {
        kind: 'available',
        messages: [short, huge],
        quoted: message(1, 'Long '.repeat(3600)),
      },
      { ...budget, estimatedTokens: 60 },
    );
    expect(selected).toEqual([{ role: 'unknown', text: short.text, quoted: false }]);
  });

  it('charges JSON brackets, comma and serialized Unicode and escaped bytes exactly', () => {
    const capture = {
      kind: 'available' as const,
      messages: [message(1, ' 中\n" '), message(2, '👍')],
    };
    const full = selectContext(capture, budget);
    const encodedBytes = utf8Bytes(JSON.stringify(full));
    const estimatedTokens = estimateTokensFromBytes(encodedBytes);
    expect(full).toHaveLength(2);
    expect(selectContext(capture, { ...budget, encodedBytes, estimatedTokens })).toEqual(full);
    expect(selectContext(capture, { ...budget, encodedBytes: encodedBytes - 1 })).toEqual(
      full.slice(1),
    );
    expect(selectContext(capture, { ...budget, estimatedTokens: estimatedTokens - 1 })).toEqual(
      full.slice(1),
    );
  });

  it('falls back to draft-only context on failed or omitted capture or under either opt-out', () => {
    const capture = { kind: 'available' as const, messages: [message(1, 'Recent')] };
    expect(selectContext({ kind: 'unavailable' }, budget)).toEqual([]);
    expect(selectContext({ kind: 'omitted' }, budget)).toEqual([]);
    expect(selectContext(capture, { ...budget, messageCount: 0 })).toEqual([]);
    expect(selectContext(capture, { ...budget, estimatedTokens: 0 })).toEqual([]);
  });

  it('applies the default window and the independent hard count to a longer conversation', () => {
    const capture = {
      kind: 'available' as const,
      messages: Array.from({ length: 60 }, (_, index) => message(index, String(index))),
    };
    const defaults = selectContext(capture, { ...budget, ...defaultContextLimits });
    expect(defaults.map(({ text }) => text)).toEqual(
      capture.messages.slice(50).map(({ text }) => text),
    );

    const ceiling = planContextBudget({
      systemMessage: 'Translate.',
      userMessageWithoutContext: '{"context":[],"draft":"Hi"}',
      draft: 'Hi',
      limits: { messageCount: 60, estimatedTokens: 6000 },
      trustedContextWindowTokens: 8192,
    });
    if (ceiling === null) throw new Error('Expected room for context');
    expect(selectContext(capture, ceiling).map(({ text }) => text)).toEqual(
      capture.messages.slice(10).map(({ text }) => text),
    );
  });
});
