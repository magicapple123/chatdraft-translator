import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { createServer, type RequestListener, type ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium, expect, test as base, type Worker } from '@playwright/test';
import { build } from 'vite';
import { z } from 'zod';

const fixtureSource = new URL('./', import.meta.url);
const page = [
  '<!doctype html><meta charset="utf-8"><title>Translation runtime fixture</title>',
  '<section><div class="transcript"><p>Synthetic conversation message</p></div><form>',
  '<textarea id="first">Draft A 🙂</textarea><textarea id="second">Draft B</textarea>',
  '<button type="submit">User send</button></form></section>',
  '<script>document.body.dataset.submissions = "0";',
  'document.addEventListener("submit", (event) => {',
  'event.preventDefault(); document.body.dataset.submissions = String(Number(document.body.dataset.submissions) + 1);',
  '}); HTMLFormElement.prototype.submit = () => { document.body.dataset.submissions = "called"; };',
  '</script>',
].join('');

async function bundle(entry: string, format: 'iife' | 'es'): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      target: 'es2022',
      write: false,
      lib: {
        entry: fileURLToPath(new URL(entry, fixtureSource)),
        name: 'TranslationRuntimeFixture',
        formats: [format],
      },
    },
  });
  const output = Array.isArray(result) ? result[0] : result;
  if (!output || !('output' in output) || output.output.length !== 1) {
    throw new Error('Expected one fixture bundle');
  }
  const chunk = output.output[0];
  if (chunk?.type !== 'chunk') throw new Error('Expected a fixture script');
  return chunk.code;
}

async function serve(listener: RequestListener) {
  const server = createServer(listener);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing loopback address');
  return {
    origin: 'http://127.0.0.1:' + String(address.port),
    async close() {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    },
  };
}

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

class ProviderRequest {
  aborted = false;

  constructor(
    private readonly response: ServerResponse,
    readonly draft: string,
    readonly context: readonly unknown[],
    readonly authorized: boolean,
    readonly system: string,
    readonly customGuidance: string | null,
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

export async function openFixture() {
  const key = randomUUID();
  const requests: ProviderRequest[] = [];
  let requestCount = 0;
  const pageServer = await serve((request, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(
      page + (request.url?.startsWith('/framed') ? '<iframe src="/frame"></iframe>' : ''),
    );
  });
  const provider = await serve((request, response) => {
    requestCount += 1;
    if (request.method !== 'POST' || request.url !== '/v1/chat/completions') {
      response.writeHead(404).end();
      return;
    }
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (text: string) => {
      body += text;
    });
    request.on('end', () => {
      try {
        const parsed = requestShape.parse(JSON.parse(body));
        const [system, user] = parsed.messages;
        const { draft, context, customGuidance } = promptShape.parse(JSON.parse(user.content));
        const authorized = request.headers.authorization === 'Bearer ' + key;
        requests.push(
          new ProviderRequest(response, draft, context, authorized, system.content, customGuidance),
        );
        response.writeHead(200, { 'Content-Type': 'text/event-stream' }).flushHeaders();
      } catch {
        response.writeHead(400).end();
      }
    });
  });
  return { key, requests, pageServer, provider, requestCount: () => requestCount };
}

export const test = base.extend<
  {
    runtime: {
      readonly pageOrigin: string;
      readonly requests: readonly ProviderRequest[];
      requestCount(): number;
      worker(): Promise<Worker>;
      stopWorker(): Promise<void>;
    };
  },
  { packagePath: string }
>({
  packagePath: [
    async ({ browserName }, use) => {
      const path = await mkdtemp(join(tmpdir(), 'cdtb-' + browserName + '-'));
      const [worker, content] = await Promise.all([
        bundle('worker.ts', 'es'),
        bundle('content.ts', 'iife'),
      ]);
      const manifest = {
        manifest_version: 3,
        name: 'ChatDraft runtime fixture',
        version: '0.0.1',
        permissions: ['storage', 'scripting'],
        host_permissions: ['http://127.0.0.1/*'],
        background: { service_worker: 'worker.js', type: 'module' },
      };
      await Promise.all([
        writeFile(join(path, 'manifest.json'), JSON.stringify(manifest), { flag: 'wx' }),
        writeFile(join(path, 'worker.js'), worker, { flag: 'wx' }),
        writeFile(join(path, 'content.js'), content, { flag: 'wx' }),
        writeFile(join(path, 'wake.html'), '<!doctype html><script src="wake.js"></script>', {
          flag: 'wx',
        }),
        writeFile(join(path, 'wake.js'), 'chrome.runtime.connect({name:"fixture.wake"});', {
          flag: 'wx',
        }),
      ]);
      await use(path);
    },
    { scope: 'worker' },
  ],
  context: async ({ packagePath }, use, testInfo) => {
    const branded = process.env.CHATDRAFT_TEST_BRANDED === '1';
    const channel = branded
      ? testInfo.project.name === 'edge-mv3'
        ? 'msedge'
        : 'chrome'
      : 'chromium';
    const profile = await mkdtemp(join(tmpdir(), 'cdtb-profile-'));
    const context = await chromium.launchPersistentContext(profile, {
      channel,
      ignoreDefaultArgs: ['--disable-extensions'],
      args: branded ? ['--enable-unsafe-extension-debugging'] : ['--load-extension=' + packagePath],
    });
    try {
      if (branded) {
        const browser = context.browser();
        if (!browser) throw new Error('Missing Chromium session');
        const cdp = await browser.newBrowserCDPSession();
        await cdp.send('Extensions.loadUnpacked', { path: packagePath });
        await cdp.detach();
      }
      await use(context);
    } finally {
      await context.close();
    }
  },
  runtime: async ({ context }, use) => {
    const fixture = await openFixture();
    const matches = (worker: Worker) =>
      worker.url().startsWith('chrome-extension:') && worker.url().endsWith('/worker.js');
    const worker = async () =>
      context.serviceWorkers().find(matches) ?? context.waitForEvent('serviceworker', matches);
    try {
      const initial = await worker();
      const wakeUrl = new URL('wake.html', initial.url()).href;
      const initialize = async (current: Worker, key?: string) =>
        current.evaluate(
          ({ pageOrigin, providerOrigin, key }) =>
            globalThis.fixtureTranslationWorker.initialize(pageOrigin, providerOrigin, key),
          { pageOrigin: fixture.pageServer.origin, providerOrigin: fixture.provider.origin, key },
        );
      await initialize(initial, fixture.key);
      await use({
        pageOrigin: fixture.pageServer.origin,
        requests: fixture.requests,
        requestCount: fixture.requestCount,
        worker,
        async stopWorker() {
          const before = await worker();
          const bootId = await before.evaluate(() => fixtureTranslationWorker.bootId);
          const browser = context.browser();
          if (!browser) throw new Error('Missing worker CDP session');
          const cdp = await browser.newBrowserCDPSession();
          const { targetInfos } = await cdp.send('Target.getTargets');
          const target = targetInfos.find(
            (item) => item.type === 'service_worker' && item.url === before.url(),
          );
          if (!target) throw new Error('Missing worker target');
          try {
            const result = await cdp.send('Target.closeTarget', { targetId: target.targetId });
            if (!result.success) throw new Error('Browser refused to terminate the worker');
            const wake = await context.newPage();
            try {
              await wake.goto(wakeUrl);
              await expect
                .poll(
                  async () => {
                    try {
                      return (
                        (await (await worker()).evaluate(() => fixtureTranslationWorker.bootId)) !==
                        bootId
                      );
                    } catch {
                      return false;
                    }
                  },
                  { timeout: 8000 },
                )
                .toBe(true);
              await initialize(await worker());
            } finally {
              await wake.close();
            }
          } finally {
            await cdp.detach();
          }
        },
      });
    } finally {
      await Promise.all([fixture.pageServer.close(), fixture.provider.close()]);
    }
  },
});
