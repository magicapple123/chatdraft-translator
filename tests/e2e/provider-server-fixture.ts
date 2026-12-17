import { once } from 'node:events';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { test as extensionTest } from './extension-fixture';

export type ProviderMode = 'success' | 'unauthorized' | 'waiting';

export interface ProviderServer {
  readonly baseUrl: string;
  readonly editorUrl: string;
  readonly bodies: string[];
  setMode(mode: ProviderMode): void;
  closedResponses(): number;
}

export const test = extensionTest.extend<{ providerServer: ProviderServer }>({
  providerServer: async ({ loopbackExtension }, use) => {
    if (!loopbackExtension.origin.startsWith('chrome-extension://')) {
      throw new Error('Expected the loopback test extension fixture.');
    }
    const bodies: string[] = [];
    let mode: ProviderMode = 'success';
    let closed = 0;
    const server = createServer((request, response) => {
      void receiveProviderRequest(
        request,
        response,
        bodies,
        () => mode,
        () => {
          closed += 1;
        },
      );
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string')
      throw new Error('Missing local test service address.');
    const provider: ProviderServer = {
      baseUrl: `http://127.0.0.1:${address.port}`,
      editorUrl: `http://127.0.0.1:${address.port}/editor`,
      bodies,
      setMode(value) {
        mode = value;
      },
      closedResponses() {
        return closed;
      },
    };
    try {
      await use(provider);
    } finally {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  },
});

async function receiveProviderRequest(
  request: IncomingMessage,
  response: ServerResponse,
  bodies: string[],
  mode: () => ProviderMode,
  onClose: () => void,
): Promise<void> {
  if (request.method === 'GET' && request.url === '/editor') {
    response
      .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      .end(
        '<!doctype html><meta charset="utf-8"><title>Shortcut fixture</title>' +
          '<form id="message-form"><label for="message-draft">Message draft</label>' +
          '<textarea id="message-draft">Original synthetic draft</textarea>' +
          '<button type="submit">Send</button></form>' +
          '<script>document.body.dataset.submissions="0";' +
          'document.querySelector("#message-form").addEventListener("submit",event=>{' +
          'event.preventDefault();document.body.dataset.submissions=String(Number(document.body.dataset.submissions)+1)});' +
          '</script>',
      );
    return;
  }
  if (request.method === 'GET' && request.url === '/v1/models') {
    if (mode() === 'unauthorized') {
      response.writeHead(401, { 'Content-Type': 'application/json' }).end('{"error":"private"}');
      return;
    }
    if (mode() === 'waiting') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).flushHeaders();
      response.on('close', () => {
        if (!response.writableEnded) onClose();
      });
      response.write('{"object":"list","data":[');
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({
        object: 'list',
        data: [{ id: 'fixture-model' }, { id: 'fixture-model-2' }],
      }),
    );
    return;
  }
  if (request.method !== 'POST' || request.url !== '/v1/chat/completions') {
    response.writeHead(404).end();
    return;
  }
  let body = '';
  request.setEncoding('utf8');
  request.on('data', (chunk: string) => {
    body += chunk;
  });
  await new Promise<void>((resolve) => request.on('end', resolve));
  bodies.push(body);
  if (mode() === 'unauthorized') {
    response.writeHead(401, { 'Content-Type': 'application/json' }).end('{"error":"private"}');
    return;
  }

  response.writeHead(200, { 'Content-Type': 'text/event-stream' }).flushHeaders();
  response.on('close', () => {
    if (!response.writableEnded) onClose();
  });
  if (mode() === 'waiting') {
    response.write(sseChunk('partial', null));
    return;
  }
  response.end(sseChunk('Connection confirmed.', null) + sseChunk('', 'stop') + 'data: [DONE]\n\n');
}

function sseChunk(content: string, finishReason: string | null): string {
  const data = JSON.stringify({
    choices: [{ index: 0, delta: content ? { content } : {}, finish_reason: finishReason }],
  });
  return `data: ${data}\n\n`;
}
