import { describe, expect, it, vi } from 'vitest';

import { readCompletedTranslation } from '../../src/translation/openai/completion';
import type { SseEvent } from '../../src/translation/openai/sse';

const usage = { prompt_tokens: 7, completion_tokens: 2, total_tokens: 9 };
const done = { type: 'message', data: '[DONE]' };

function event(value: unknown): SseEvent {
  return { type: 'message', data: JSON.stringify(value) };
}

function choice(delta: object, finishReason: string | null = null) {
  return { index: 0, delta, finish_reason: finishReason };
}

function content(text: string, finishReason: string | null = null): SseEvent {
  return event({ choices: [choice({ content: text }, finishReason)] });
}

function read(sequence: SseEvent[], onProgress?: Parameters<typeof readCompletedTranslation>[1]) {
  return readCompletedTranslation(
    {
      async *[Symbol.asyncIterator]() {
        yield* sequence;
      },
    },
    onProgress,
  );
}

describe('verified stream completion', () => {
  it('reports only content deltas and preserves translation text and Unicode', async () => {
    const progress = vi.fn();
    const result = await read(
      [
        event({ choices: [choice({ role: 'assistant', content: null })], usage: null }),
        event({ choices: [choice({ reasoning_content: 'Synthetic reasoning' })] }),
        content('  雪\uD83E'),
        content('\uDDCB\n', 'stop'),
        event({ choices: [], usage }),
        done,
      ],
      progress,
    );
    expect(result).toEqual({ kind: 'translation.completed', text: '  雪🧋\n' });
    expect(progress.mock.calls).toEqual([
      [{ kind: 'translation.progress', textDelta: '  雪\uD83E' }],
      [{ kind: 'translation.progress', textDelta: '\uDDCB\n' }],
    ]);
  });

  it('supports usage attached to the finishing choice', async () => {
    await expect(
      read([content('Ready.'), event({ choices: [choice({}, 'stop')], usage }), done]),
    ).resolves.toEqual({ kind: 'translation.completed', text: 'Ready.' });
  });

  it.each([
    ['an empty stream', []],
    ['EOF after content', [content('A draft')]],
    ['EOF after stop', [content('A draft', 'stop')]],
    ['DONE before stop', [content('A draft'), done]],
    ['DONE as the first event', [done]],
  ])('rejects %s as interrupted', async (_case, sequence) => {
    await expect(read(sequence)).rejects.toMatchObject({ code: 'PROVIDER_STREAM_INTERRUPTED' });
  });

  it.each(['', ' \r\n\t', '\u200B\uFEFF\u200D'])(
    'rejects empty or invisible text %j',
    async (text) => {
      await expect(read([content(text, 'stop'), done])).rejects.toMatchObject({
        code: 'PROVIDER_EMPTY_OUTPUT',
      });
    },
  );

  it.each(['length', 'content_filter', 'tool_calls', 'function_call', 'unknown'])(
    'rejects incomplete finish reason %s',
    async (reason) => {
      await expect(read([content('A draft', reason), done])).rejects.toMatchObject({
        code: 'PROVIDER_OUTPUT_INCOMPLETE',
      });
    },
  );

  it.each([
    ['malformed JSON', [{ type: 'message', data: '{' }]],
    ['SSE error', [{ type: 'error', data: 'upstream status' }]],
    ['error in a data event', [event({ choices: [], error: { message: 'sample' } })]],
    ['missing finish_reason', [event({ choices: [{ index: 0, delta: { content: 'x' } }] })]],
    ['a second choice', [event({ choices: [choice({}), choice({})] })]],
    ['an unexpected choice index', [event({ choices: [{ ...choice({}), index: 1 }] })]],
    ['array content', [event({ choices: [choice({ content: [{ type: 'text', text: 'x' }] })] })]],
    ['tool data', [event({ choices: [choice({ tool_calls: [{ type: 'function' }] })] })]],
    ['hosted tool data', [event({ choices: [choice({ server_tool_event: {} })] })]],
    ['legacy function data', [event({ choices: [choice({ function_call: {} })] })]],
    ['output refusal', [event({ choices: [choice({ refusal: 'sample' })] })]],
    ['usage before stop', [event({ choices: [], usage }), content('x', 'stop')]],
    [
      'repeated usage-only chunks',
      [content('x', 'stop'), event({ choices: [], usage }), event({ choices: [], usage })],
    ],
    ['content after stop', [content('first', 'stop'), content('late')]],
    ['a disallowed control character', [content('hello\u0000', 'stop')]],
    ['an unpaired surrogate', [content('hello\uD800', 'stop')]],
  ])('rejects %s', async (_case, sequence) => {
    await expect(read([...sequence, done])).rejects.toMatchObject({
      code: 'PROVIDER_INVALID_RESPONSE',
    });
  });

  it('bounds accumulated output, including across deltas', async () => {
    await expect(
      read([content('a'.repeat(20_000)), content('b'.repeat(20_000), 'stop'), done]),
    ).rejects.toMatchObject({ code: 'PROVIDER_RESPONSE_TOO_LARGE' });
  });
});
