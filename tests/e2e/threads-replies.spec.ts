import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/threads-thread/', import.meta.url);
const replyUrl = 'https://www.threads.net/@user/post/abc123';
const dmUrl = 'https://www.threads.com/direct/t/123456789';
const draft = 'Thanks for sharing this, really helpful';
const translated = '共有ありがとう、とても参考になります';

interface FixtureBundle {
  readonly markup: string;
  readonly script: string;
}

let fixture: FixtureBundle;

test.beforeAll(async () => {
  const markup = await readFile(new URL('index.html', folder), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', folder));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name: 'ThreadsThreadFixture', formats: ['iife'] } },
  });
  const result = Array.isArray(built) ? built[0] : built;
  const chunk = result && 'output' in result && result.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Threads fixture bundle.');
  fixture = { markup, script: chunk.code };
});

async function openThreads(context: BrowserContext, url: string): Promise<Page> {
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.request().url() === url && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: fixture.markup })
      : route.abort(),
  );
  await page.goto(url);
  await page.addScriptTag({ content: fixture.script });
  await page.locator('#composer').focus();
  return page;
}

function replyState(page: Page) {
  return page.evaluate(() => document.querySelector('#composer')?.textContent ?? '');
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

test('translates the Threads reply draft with instant-replace, scoped context and Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    threadsEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('threads', true);
  const page = await openThreads(packaged.context, replyUrl);
  await page.locator('#composer').fill(draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Threads translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'Quote post' }),
    expect.objectContaining({ text: 'Newest post' }),
  ]);

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect.poll(() => replyState(page)).toBe(translated);

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect.poll(() => replyState(page)).toBe(draft);
});

test('translates and undoes a Threads DM draft on www.threads.com', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    threadsEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('threads', true);
  const page = await openThreads(packaged.context, dmUrl);
  await page.evaluate(() => {
    document.querySelector('#thread')?.remove();
    const main = document.querySelector('main');
    if (!main) throw new Error('Missing Threads main.');
    const list = document.createElement('div');
    list.setAttribute('data-testid', 'message-list');
    for (const text of ['First DM', 'Latest DM']) {
      const row = document.createElement('div');
      row.setAttribute('data-testid', 'message');
      row.textContent = text;
      list.append(row);
    }
    main.prepend(list);
    document.querySelector('#composer')?.setAttribute('aria-label', 'Message');
  });
  await page.locator('#composer').focus();
  await page.locator('#composer').fill('See you there tonight');
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Threads DM request.');
  expect(request.draft).toBe('See you there tonight');
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'First DM' }),
    expect.objectContaining({ text: 'Latest DM' }),
  ]);
  request.finish('今夜そこで会いましょう');
  await status(session, 'Draft translated.');
  await expect.poll(() => replyState(page)).toBe('今夜そこで会いましょう');

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect.poll(() => replyState(page)).toBe('See you there tonight');
});
