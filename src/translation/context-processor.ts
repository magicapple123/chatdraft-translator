import { estimateTokensFromBytes, type ContextBudget, utf8Bytes } from './context-budget';
import type {
  ContextCapture,
  ContextMessage,
  EffectiveContext,
  EffectiveContextMessage,
} from './context-types';

const emptyContext: EffectiveContext = Object.freeze([]);
export const usableContextText = /[^\p{White_Space}\p{Default_Ignorable_Code_Point}]/u;

interface Candidate {
  readonly message: ContextMessage;
  readonly index: number;
  readonly quoted: boolean;
}

function byConversationOrder(left: Candidate, right: Candidate): number {
  return left.message.order - right.message.order || left.index - right.index;
}

export function isUsableContextMessage(message: ContextMessage): boolean {
  return (
    message.id.length > 0 &&
    Number.isSafeInteger(message.order) &&
    usableContextText.test(message.text)
  );
}

export function hasUsableContextMessage(capture: ContextCapture): boolean {
  return capture.kind === 'available' && capture.messages.some(isUsableContextMessage);
}

export function selectContext(capture: ContextCapture, budget: ContextBudget): EffectiveContext {
  if (capture.kind !== 'available' || budget.messageCount === 0 || budget.estimatedTokens === 0) {
    return emptyContext;
  }

  const recent = capture.messages
    .map((message, index) => ({ message, index, quoted: false }))
    .filter(({ message }) => isUsableContextMessage(message))
    .sort((left, right) => byConversationOrder(right, left));
  const quote = capture.quoted;
  const candidates =
    quote && isUsableContextMessage(quote)
      ? [{ message: quote, index: -1, quoted: true }, ...recent]
      : recent;

  const seen = new Set<string>();
  const selected: { readonly candidate: Candidate; readonly value: EffectiveContextMessage }[] = [];
  let bytes = 2; // Array brackets. Charge each element's exact JSON bytes and its separator.

  for (const candidate of candidates) {
    if (selected.length >= budget.messageCount) break;
    const { id, role, text } = candidate.message;
    if (seen.has(id)) continue;
    seen.add(id);
    // A string cannot fit if even its unescaped code units exceed the byte allowance.
    if (text.length > budget.encodedBytes - bytes) continue;

    const value = { role, text, quoted: candidate.quoted };
    const nextBytes = bytes + utf8Bytes(JSON.stringify(value)) + (selected.length === 0 ? 0 : 1);
    if (
      nextBytes > budget.encodedBytes ||
      estimateTokensFromBytes(nextBytes) > budget.estimatedTokens
    ) {
      continue;
    }
    selected.push({ candidate, value: Object.freeze(value) });
    bytes = nextBytes;
  }

  return Object.freeze(
    selected
      .sort((left, right) => byConversationOrder(left.candidate, right.candidate))
      .map(({ value }) => value),
  );
}
