export interface ContextLimits {
  readonly messageCount: number;
  readonly estimatedTokens: number;
}

export const defaultContextLimits: ContextLimits = Object.freeze({
  messageCount: 10,
  estimatedTokens: 2_000,
});

export const maximumContextLimits: ContextLimits = Object.freeze({
  messageCount: 50,
  estimatedTokens: 4_000,
});

const maxContextEncodedBytes = 16 * 1024;
const fallbackContextWindowTokens = 4_096;
const framingTokens = 128;
const encoder = new TextEncoder();

export interface ContextBudget extends ContextLimits {
  readonly encodedBytes: number;
}

interface BudgetInput {
  readonly systemMessage: string;
  readonly userMessageWithoutContext: string;
  readonly draft: string;
  readonly limits?: Partial<ContextLimits> | undefined;
  /** The trusted runtime may supply a verified window for the selected model and deployment. */
  readonly trustedContextWindowTokens?: number | undefined;
}

export function utf8Bytes(text: string): number {
  return encoder.encode(text).byteLength;
}

export function estimateTokensFromBytes(bytes: number): number {
  return Math.ceil(0.75 * bytes);
}

function estimateTokens(text: string): number {
  return estimateTokensFromBytes(utf8Bytes(text));
}

function nonnegativeInteger(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

/** Return null when the intact draft and output reserve cannot fit even without context. */
export function planContextBudget(input: BudgetInput): ContextBudget | null {
  const windowTokens = nonnegativeInteger(input.trustedContextWindowTokens, 0);
  const capacity = windowTokens || fallbackContextWindowTokens;
  const draftTokens = estimateTokens(JSON.stringify(input.draft));
  const outputReserve = Math.max(512, 2 * draftTokens + 128);
  const baseTokens =
    estimateTokens(input.systemMessage) +
    estimateTokens(input.userMessageWithoutContext) +
    framingTokens +
    outputReserve;
  const remainingTokens = capacity - baseTokens;

  if (remainingTokens < 0) return null;

  return {
    messageCount: Math.min(
      nonnegativeInteger(input.limits?.messageCount, defaultContextLimits.messageCount),
      maximumContextLimits.messageCount,
    ),
    estimatedTokens: Math.min(
      nonnegativeInteger(input.limits?.estimatedTokens, defaultContextLimits.estimatedTokens),
      maximumContextLimits.estimatedTokens,
      remainingTokens,
    ),
    encodedBytes: maxContextEncodedBytes,
  };
}
