import { z } from 'zod';

import { ProviderError } from '../provider-errors';
import type { CompletedTranslation, TranslationProgress } from '../provider';
import type { SseEvent } from './sse';

const maxOutputUnits = 32 * 1024;

const deltaSchema = z.object({
  role: z.literal('assistant').nullable().optional(),
  content: z.string().nullable().optional(),
  tool_calls: z.null().optional(),
  function_call: z.null().optional(),
  server_tool_calls: z.null().optional(),
  server_tool_event: z.null().optional(),
  annotations: z.null().optional(),
  refusal: z.null().optional(),
  audio: z.null().optional(),
});

const chunkSchema = z.object({
  choices: z
    .array(
      z.object({
        index: z.literal(0),
        delta: deltaSchema,
        finish_reason: z.string().nullable(),
      }),
    )
    .max(1),
  usage: z
    .object({
      prompt_tokens: z.number().int().nonnegative(),
      completion_tokens: z.number().int().nonnegative(),
      total_tokens: z.number().int().nonnegative(),
    })
    .nullable()
    .optional(),
  error: z.never().optional(),
});

function parseChunk(data: string): z.infer<typeof chunkSchema> {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    throw new ProviderError('PROVIDER_INVALID_RESPONSE');
  }
  const chunk = chunkSchema.safeParse(value);
  if (!chunk.success) throw new ProviderError('PROVIDER_INVALID_RESPONSE');
  return chunk.data;
}

function hasDisallowedControl(text: string): boolean {
  for (const character of text) {
    const code = character.charCodeAt(0);
    if (
      (code < 32 && character !== '\t' && character !== '\n' && character !== '\r') ||
      code === 127
    ) {
      return true;
    }
  }
  return false;
}

export async function readCompletedTranslation(
  events: AsyncIterable<SseEvent>,
  onProgress?: (progress: TranslationProgress) => void,
): Promise<CompletedTranslation> {
  let stopped = false;
  let sawUsage = false;
  let text = '';

  for await (const event of events) {
    if (event.type !== 'message') throw new ProviderError('PROVIDER_INVALID_RESPONSE');

    if (event.data === '[DONE]') {
      if (!stopped) throw new ProviderError('PROVIDER_STREAM_INTERRUPTED');
      if (!/[^\p{White_Space}\p{Default_Ignorable_Code_Point}]/u.test(text)) {
        throw new ProviderError('PROVIDER_EMPTY_OUTPUT');
      }
      if (/[\uD800-\uDFFF]/u.test(text)) throw new ProviderError('PROVIDER_INVALID_RESPONSE');
      return { kind: 'translation.completed', text };
    }

    const { choices, usage } = parseChunk(event.data);
    const choice = choices[0];
    if (choice === undefined && stopped && !sawUsage && usage != null) {
      sawUsage = true;
      continue;
    }
    if (choice === undefined || stopped) throw new ProviderError('PROVIDER_INVALID_RESPONSE');
    if (choice.finish_reason !== null && choice.finish_reason !== 'stop') {
      throw new ProviderError('PROVIDER_OUTPUT_INCOMPLETE');
    }

    const delta = choice.delta.content ?? '';
    if (text.length + delta.length > maxOutputUnits) {
      throw new ProviderError('PROVIDER_RESPONSE_TOO_LARGE');
    }
    if (hasDisallowedControl(delta)) throw new ProviderError('PROVIDER_INVALID_RESPONSE');
    if (delta !== '') {
      text += delta;
      onProgress?.({ kind: 'translation.progress', textDelta: delta });
    }
    stopped = choice.finish_reason === 'stop';
  }

  throw new ProviderError('PROVIDER_STREAM_INTERRUPTED');
}
