import { describe, expect, it } from 'vitest';

import {
  defaultContextLimits,
  estimateTokensFromBytes,
  planContextBudget,
  utf8Bytes,
} from '../../src/translation/context-budget';

const draft = 'See you tomorrow.';
const emptyUserMessage = (text: string) => JSON.stringify({ context: [], draft: text });
const input = {
  draft,
  systemMessage: 'Translate the draft.',
  userMessageWithoutContext: emptyUserMessage(draft),
};

describe('context allocation', () => {
  it('keeps the product defaults separate from the system ceilings', () => {
    expect(defaultContextLimits).toEqual({ messageCount: 10, estimatedTokens: 2000 });
    expect(planContextBudget(input)).toEqual({ ...defaultContextLimits, encodedBytes: 16384 });
    expect(
      planContextBudget({
        ...input,
        limits: { messageCount: 51, estimatedTokens: 4001 },
        trustedContextWindowTokens: 8192,
      }),
    ).toEqual({ messageCount: 50, estimatedTokens: 4000, encodedBytes: 16384 });
    expect(
      planContextBudget({
        ...input,
        limits: { messageCount: 50, estimatedTokens: 4000 },
        trustedContextWindowTokens: 8192,
      }),
    ).toEqual({ messageCount: 50, estimatedTokens: 4000, encodedBytes: 16384 });
  });

  it('honors opt-outs, clamps usable values and falls back from invalid settings', () => {
    expect(
      planContextBudget({ ...input, limits: { messageCount: 0, estimatedTokens: 0 } }),
    ).toMatchObject({ messageCount: 0, estimatedTokens: 0 });
    expect(
      planContextBudget({ ...input, limits: { messageCount: -1, estimatedTokens: 500.5 } }),
    ).toMatchObject(defaultContextLimits);
    expect(planContextBudget({ ...input, limits: { messageCount: 2 } })).toMatchObject({
      messageCount: 2,
      estimatedTokens: 2000,
    });
  });

  it('accounts for multibyte UTF-8 and serialized escapes without rounding down', () => {
    expect(['a', '中', '👍', '👩🏽‍💻'].map(utf8Bytes)).toEqual([1, 3, 4, 15]);
    expect([1, 3, 4, 15].map(estimateTokensFromBytes)).toEqual([1, 3, 3, 12]);
    expect(utf8Bytes(JSON.stringify('中\n"'))).toBe(9);
  });

  it('uses 4,096 when capacity is absent or invalid and respects lower verified bounds', () => {
    const request = { ...input, limits: { estimatedTokens: 4000 } };
    const fallback = planContextBudget(request);
    expect(fallback?.estimatedTokens).toBe(3409);
    for (const invalid of [0, -1, 512.5, Infinity]) {
      expect(planContextBudget({ ...request, trustedContextWindowTokens: invalid })).toEqual(
        fallback,
      );
    }
    expect(
      planContextBudget({ ...request, trustedContextWindowTokens: 700 })?.estimatedTokens,
    ).toBe(13);
    expect(
      planContextBudget({ ...request, trustedContextWindowTokens: 687 })?.estimatedTokens,
    ).toBe(0);
    expect(planContextBudget({ ...request, trustedContextWindowTokens: 686 })).toBeNull();
  });

  it('counts the complete draft and custom guidance in the request cost', () => {
    const longerDraft = '猫 こんにちは 👋\n'.repeat(55);
    const base = {
      ...input,
      draft: longerDraft,
      userMessageWithoutContext: emptyUserMessage(longerDraft),
    };
    expect(planContextBudget(base)?.estimatedTokens).toBeLessThan(2000);
    expect(
      planContextBudget({
        ...base,
        userMessageWithoutContext: JSON.stringify({
          customGuidance: 'Use short sentences.'.repeat(27),
          draft: longerDraft,
          context: [],
        }),
      })?.estimatedTokens,
    ).toBeLessThan(planContextBudget(base)?.estimatedTokens ?? 0);
    const tooLong = longerDraft.repeat(5);
    expect(
      planContextBudget({
        ...base,
        draft: tooLong,
        userMessageWithoutContext: emptyUserMessage(tooLong),
      }),
    ).toBeNull();
  });
});
