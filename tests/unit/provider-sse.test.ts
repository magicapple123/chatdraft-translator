import { describe, expect, it } from 'vitest';

import { readSse, type SseEvent } from '../../src/translation/openai/sse';

const encoder = new TextEncoder();

function readable(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

async function collect(
  chunks: Uint8Array[],
  signal = new AbortController().signal,
): Promise<SseEvent[]> {
  const events: SseEvent[] = [];
  for await (const event of readSse(readable(chunks), signal)) events.push(event);
  return events;
}

describe('SSE event framing', () => {
  it('reconstructs UTF-8, BOM, split CRLF, CR, LF and multiline fields one byte at a time', async () => {
    const bytes = encoder.encode(
      '\uFEFF: heartbeat\r\nid: 42\r\nretry: 200\r\n' +
        'data: 雪🧋\r\ndata:  second\r\n\r\n' +
        'event: update\rdata:third\r\r' +
        'data: [DONE]\n\n',
    );
    const chunks = Array.from(bytes, (byte) => Uint8Array.of(byte));
    await expect(collect(chunks)).resolves.toEqual([
      { type: 'message', data: '雪🧋\n second' },
      { type: 'update', data: 'third' },
      { type: 'message', data: '[DONE]' },
    ]);
  });

  it('handles repeated blank lines and ignores unknown and comment fields', async () => {
    await expect(
      collect([encoder.encode('\n\n: ignore\nunknown: ignore\ndata\n\n\ndata: inline:colon\n\n')]),
    ).resolves.toEqual([
      { type: 'message', data: '' },
      { type: 'message', data: 'inline:colon' },
    ]);
  });

  it('surfaces an explicit error event even with no data', async () => {
    await expect(collect([encoder.encode('event: error\n\n')])).resolves.toEqual([
      { type: 'error', data: '' },
    ]);
  });

  it('ignores unterminated events at EOF', async () => {
    await expect(collect([encoder.encode('data: complete\n\ndata: [DONE]\n')])).resolves.toEqual([
      { type: 'message', data: 'complete' },
    ]);
  });

  it.each([Uint8Array.of(0xc3, 0x28), Uint8Array.of(0xf0, 0x9f, 0x8c)])(
    'rejects broken or truncated UTF-8',
    async (invalidBytes) => {
      await expect(collect([encoder.encode('data: '), invalidBytes])).rejects.toMatchObject({
        code: 'PROVIDER_INVALID_RESPONSE',
      });
    },
  );

  it.each([
    ['line', () => 'data: ' + 'a'.repeat(65_536)],
    ['event', () => ('data: ' + 'a'.repeat(50_000) + '\n').repeat(3) + '\n'],
    ['response', () => (': ' + 'a'.repeat(16_000) + '\n').repeat(66)],
  ])('rejects an oversized %s', async (_limit, wire) => {
    const bytes = encoder.encode(wire());
    const chunks = [];
    for (let start = 0; start < bytes.length; start += 4096) {
      chunks.push(bytes.subarray(start, start + 4096));
    }
    await expect(collect(chunks)).rejects.toMatchObject({ code: 'PROVIDER_RESPONSE_TOO_LARGE' });
  });

  it('cancels and unlocks a stalled reader when the caller aborts', async () => {
    const caller = new AbortController();
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      cancel() {
        cancelled = true;
      },
    });
    const iterator = readSse(body, caller.signal);
    const pending = iterator.next();
    const reason = new Error('Synthetic abort');
    caller.abort(reason);
    await expect(pending).rejects.toBe(reason);
    expect(cancelled).toBe(true);
    expect(body.locked).toBe(false);
  });

  it('maps a rejected reader without retaining the underlying error', async () => {
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error('Synthetic upstream detail'));
      },
    });
    await expect(readSse(body, new AbortController().signal).next()).rejects.toMatchObject({
      message: 'PROVIDER_STREAM_INTERRUPTED',
      code: 'PROVIDER_STREAM_INTERRUPTED',
    });
    expect(body.locked).toBe(false);
  });
});
