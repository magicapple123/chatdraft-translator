import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/youtube-comments/', import.meta.url);
const watchUrl = 'https://www.youtube.com/watch?v=abc123';
const shortsUrl = 'https://www.youtube.com/shorts/abc123';
const liveUrl = 'https://www.youtube.com/live/abc123';
const draft = 'Great explanation, thanks for the video';
const translated = '素晴らしい説明をありがとう';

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
    build: { write: false, lib: { entry, name: 'YoutubeCommentsFixture', formats: ['iife'] } },
  });
  const result = Array.isArray(built) ? built[0] : built;
  const chunk = result && 'output' in result && result.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing YouTube fixture bundle.');
  fixture = { markup, script: chunk.code };
});

async function openYouTube(context: BrowserContext, url: string): Promise<Page> {
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.request().url() === url && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: fixture.markup })
      : route.abort(),
  );
  await page.goto(url);
  await page.addScriptTag({ content: fixture.script });
  await page.locator('#contenteditable-root').focus();
  return page;
}

function commentState(page: Page) {
  return page.evaluate(() => document.querySelector('#contenteditable-root')?.textContent ?? '');
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

test('translates the YouTube comment draft with instant-replace, scoped context and Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    youtubeEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('youtube', true);
  const page = await openYouTube(packaged.context, watchUrl);
  await page.evaluate(() => {
    const entries = document.querySelector('#comments-entries');
    if (!entries) throw new Error('Missing YouTube comments entries.');
    const comments = document.createElement('ytd-comments');
    const list = document.createElement('div');
    list.id = 'comments-entries';
    for (const text of ['First comment', 'Exact quote', 'Newest comment']) {
      const row = document.createElement('ytd-comment-renderer');
      const body = document.createElement('div');
      body.className = 'comment-text';
      body.textContent = text;
      row.append(body);
      list.append(row);
    }
    comments.append(list);
    entries.replaceWith(comments);
  });
  await page.locator('#contenteditable-root').fill(draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing YouTube translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'Exact quote' }),
    expect.objectContaining({ text: 'Newest comment' }),
  ]);

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect.poll(() => commentState(page)).toBe(translated);

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect.poll(() => commentState(page)).toBe(draft);
});

test('translates a YouTube Shorts reply draft', async ({ packaged }) => {
  await packaged.configure({ enabled: false, youtubeEnabled: true });
  await packaged.setSiteGrant('youtube', true);
  const page = await openYouTube(packaged.context, shortsUrl);
  await page.evaluate(() => {
    document.querySelector('#contenteditable-root')?.setAttribute('aria-label', 'Reply');
  });
  await page.locator('#contenteditable-root').fill('Nice short, thanks');
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing YouTube Shorts request.');
  expect(request.draft).toBe('Nice short, thanks');
  expect(request.context).toEqual([]);
  request.finish('いいショートをありがとう');
  await status(session, 'Draft translated.');
  await expect.poll(() => commentState(page)).toBe('いいショートをありがとう');
});

test('translates and undoes the YouTube live chat draft', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    youtubeEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('youtube', true);
  const page = await openYouTube(packaged.context, liveUrl);
  await page.evaluate(() => {
    document.querySelector('#commentbox')?.remove();
    const main = document.querySelector('main');
    if (!main) throw new Error('Missing YouTube main.');
    const list = document.createElement('yt-live-chat-item-list-renderer');
    const items = document.createElement('div');
    items.id = 'items';
    for (const text of ['First chat line', 'Second chat line', 'Latest chat line']) {
      const row = document.createElement('yt-live-chat-text-message-renderer');
      const body = document.createElement('div');
      body.textContent = text;
      row.append(body);
      items.append(row);
    }
    list.append(items);
    const input = document.createElement('yt-live-chat-message-input-renderer');
    const textarea = document.createElement('textarea');
    textarea.id = 'input';
    textarea.setAttribute('role', 'textbox');
    input.append(textarea);
    main.append(list, input);
  });
  await page.locator('textarea#input').focus();
  await page.locator('textarea#input').fill('Hello from the live chat');
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing YouTube live chat request.');
  expect(request.draft).toBe('Hello from the live chat');
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'Second chat line' }),
    expect.objectContaining({ text: 'Latest chat line' }),
  ]);
  request.finish('ライブチャットからこんにちは');
  await status(session, 'Draft translated.');
  await expect(page.locator('textarea#input')).toHaveValue('ライブチャットからこんにちは');

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect(page.locator('textarea#input')).toHaveValue('Hello from the live chat');
});

test('omits context when no reliable YouTube comment container exists', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    youtubeEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 5,
  });
  await packaged.setSiteGrant('youtube', true);
  const page = await openYouTube(packaged.context, watchUrl);
  await page.locator('#contenteditable-root').fill(draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing YouTube draft-only request.');
  expect(request.draft).toBe(draft);
  expect(request.context).toEqual([]);
  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect.poll(() => commentState(page)).toBe(translated);
});
