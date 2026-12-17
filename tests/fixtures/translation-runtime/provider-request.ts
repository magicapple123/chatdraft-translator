import type { ServerResponse } from 'node:http';

import { z } from 'zod';

const requestShape = z.object({
  model: z.literal('fixture'),
  stream: z.literal(true),
  messages: z.tuple([
    z.object({ role: z.literal('system'), content: z.string() }),
    z.object({ role: z.literal('user'), content: z.string() }),
  ]),
});
const promptShape = z.object({
  draft: z.string(),
  context: z.array(z.unknown()),
  customGuidance: z.string().nullable(),
});
const suggestionShape = z.object({
  request: z.string(),
  previousSuggestion: z.string().optional(),
  context: z.array(z.unknown()),
});
const emojiShape = z.object({ description: z.string() });

export class ProviderRequest {
  aborted = false;

  constructor(
    private readonly response: ServerResponse,
    readonly draft: string,
    readonly context: readonly unknown[],
    readonly authorized: boolean,
    readonly system: string,
    readonly customGuidance: string | null,
    readonly kind: 'translate' | 'suggestion' | 'emoji' = 'translate',
    readonly suggestion: {
      readonly request: string;
      readonly previousSuggestion: string | null;
    } | null = null,
    readonly emoji: { readonly description: string } | null = null,
  ) {
    response.on('close', () => {
      this.aborted = !response.writableEnded;
    });
  }

  chunk(content: string, terminal = false): void {
    const data = {
      choices: [{ index: 0, delta: { content }, finish_reason: terminal ? 'stop' : null }],
    };
    this.response.write('data: ' + JSON.stringify(data) + '\n\n');
  }

  finish(text: string, truncated = false): void {
    this.chunk(text, true);
    this.response.end(truncated ? '' : 'data: [DONE]\n\n');
  }
}

/** Parse one recorded fixture Provider request for translation or reply suggestions. */
export function parseProviderRequest(
  body: string,
  response: ServerResponse,
  authorization: string | undefined,
  key: string,
): ProviderRequest | undefined {
  try {
    const parsed = requestShape.parse(JSON.parse(body));
    const [system, user] = parsed.messages;
    const payload = JSON.parse(user.content) as Record<string, unknown>;
    const authorized = authorization === 'Bearer ' + key;
    if ('draft' in payload) {
      const { draft, context, customGuidance } = promptShape.parse(payload);
      return new ProviderRequest(
        response,
        draft,
        context,
        authorized,
        system.content,
        customGuidance,
      );
    }
    if ('description' in payload) {
      const { description } = emojiShape.parse(payload);
      return new ProviderRequest(
        response,
        '',
        [],
        authorized,
        system.content,
        null,
        'emoji',
        null,
        { description },
      );
    }
    const { request, previousSuggestion, context } = suggestionShape.parse(payload);
    return new ProviderRequest(
      response,
      request,
      context,
      authorized,
      system.content,
      null,
      'suggestion',
      {
        request,
        previousSuggestion: previousSuggestion ?? null,
      },
    );
  } catch {
    response.writeHead(400).end();
    return undefined;
  }
}
