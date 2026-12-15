import { ProviderError } from '../provider-errors';

export interface SseEvent {
  readonly type: string;
  readonly data: string;
}

const maxResponseBytes = 1024 * 1024;
const maxLineUnits = 64 * 1024;
const maxEventUnits = 128 * 1024;

class SseFramer {
  private line = '';
  private skipLeadingLf = false;
  private data: string[] = [];
  private eventUnits = 0;
  private type = '';

  *push(text: string): Generator<SseEvent> {
    if (text === '') return;
    if (this.skipLeadingLf && text.startsWith('\n')) {
      text = text.slice(1);
    }
    this.skipLeadingLf = text.endsWith('\r');

    let start = 0;
    for (const separator of text.matchAll(/\r\n?|\n/gu)) {
      this.append(text.slice(start, separator.index));
      start = separator.index + separator[0].length;
      const event = this.finishLine();
      if (event !== undefined) yield event;
    }
    this.append(text.slice(start));
  }

  private append(text: string): void {
    this.line += text;
    if (this.line.length > maxLineUnits) {
      throw new ProviderError('PROVIDER_RESPONSE_TOO_LARGE');
    }
  }

  private finishLine(): SseEvent | undefined {
    const line = this.line;
    this.line = '';
    if (line === '') {
      const type = this.type || 'message';
      const event =
        this.data.length > 0 || type === 'error' ? { type, data: this.data.join('\n') } : undefined;
      this.type = '';
      this.data = [];
      this.eventUnits = 0;
      return event;
    }

    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /u, '');
    switch (field) {
      case 'data':
        this.eventUnits += value.length + 1;
        if (this.eventUnits > maxEventUnits) {
          throw new ProviderError('PROVIDER_RESPONSE_TOO_LARGE');
        }
        this.data.push(value);
        break;
      case 'event':
        this.type = value;
        break;
    }
    return undefined;
  }
}

function decode(decoder: TextDecoder, bytes?: Uint8Array): string {
  try {
    return decoder.decode(bytes, { stream: bytes !== undefined });
  } catch {
    throw new ProviderError('PROVIDER_INVALID_RESPONSE');
  }
}

export async function* readSse(
  body: ReadableStream<Uint8Array>,
  signal: AbortSignal,
): AsyncGenerator<SseEvent> {
  signal.throwIfAborted();
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const framer = new SseFramer();
  let bytesRead = 0;
  let ended = false;
  const cancel = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener('abort', cancel, { once: true });

  try {
    for (;;) {
      signal.throwIfAborted();
      const chunk = await reader.read().catch(() => {
        throw new ProviderError('PROVIDER_STREAM_INTERRUPTED');
      });
      signal.throwIfAborted();
      if (chunk.done) {
        ended = true;
        // Incomplete UTF-8 is invalid. An event without its blank separator is discarded.
        yield* framer.push(decode(decoder));
        return;
      }

      bytesRead += chunk.value.byteLength;
      if (bytesRead > maxResponseBytes) {
        throw new ProviderError('PROVIDER_RESPONSE_TOO_LARGE');
      }
      yield* framer.push(decode(decoder, chunk.value));
    }
  } finally {
    signal.removeEventListener('abort', cancel);
    if (!ended && !signal.aborted) cancel();
    reader.releaseLock();
  }
}
