import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/reddit-post/', import.meta.url);
const postUrl = 'https://www.reddit.com/r/test/comments/abc/title/';
const chatUrl = 'https://chat.reddit.com/chat/rooms/123';
const draft = 'This fixes the issue I saw today';
const translated = '今日見た問題を修正します';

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
    build: { write: false, lib: { entry, name: 'RedditPostFixture', formats: ['iife'] } },
  });
  const result = Array.isArray(built) ? built[0] : built;
  const chunk = result && 'output' in result && result.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Reddit fixture bundle.');
  fixture = { markup, script: chunk.code };
});

async function openReddit(context: BrowserContext, url: string): Promise<Page> {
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

function commentState(page: Page) {
  return page.evaluate(() => ({
    host: document.querySelector('#composer')?.textContent ?? '',
    placeholderHidden: document.querySelector('#placeholder')?.hasAttribute('hidden') ?? false,
  }));
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

test('translates the Reddit comment draft with instant-replace, scoped context and Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    redditEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('reddit', true);
  const page = await openReddit(packaged.context, postUrl);
  await page.locator('#composer').fill(draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Reddit translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  expect(request.context).toHaveLength(2);
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'Exact quote' }),
    expect.objectContaining({ text: 'Newest comment' }),
  ]);

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect.poll(() => commentState(page)).toMatchObject({ host: translated });

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect.poll(() => commentState(page)).toMatchObject({ host: draft });
});

test('binds only the focused Reddit composer when two are visible at once', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, redditEnabled: true });
  await packaged.setSiteGrant('reddit', true);
  const page = await openReddit(packaged.context, postUrl);
  await page.evaluate(() => {
    const extra = document.createElement('div');
    extra.id = 'extra-composer';
    extra.contentEditable = 'true';
    extra.setAttribute('role', 'textbox');
    extra.setAttribute('aria-multiline', 'true');
    extra.setAttribute('aria-label', 'Reply draft');
    extra.textContent = 'Second visible draft';
    document.querySelector('#composer-form')?.append(extra);
  });
  await page.locator('#composer').fill(draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Reddit focused-composer request.');
  expect(request.draft).toBe(draft);
  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect.poll(() => commentState(page)).toMatchObject({ host: translated });
  const extra = await page.locator('#extra-composer').textContent();
  expect(extra).toBe('Second visible draft');
});

test('refuses a partial selection in the rich Reddit comment editor without replacing the draft', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, redditEnabled: true, selectionTranslation: true });
  await packaged.setSiteGrant('reddit', true);
  const page = await openReddit(packaged.context, postUrl);
  await page.locator('#composer').fill(draft);
  await page.evaluate(() => {
    const editor = document.querySelector('#composer');
    if (!editor) throw new Error('Missing Reddit editor.');
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    const text = walker.nextNode();
    if (!text) throw new Error('Missing Reddit text leaf.');
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 5);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  await packaged.grant(page);

  await packaged.command();
  await page.waitForTimeout(500);
  expect(packaged.requestCount()).toBe(0);
  await expect.poll(() => commentState(page)).toMatchObject({ host: draft });
});

test('treats the new-post title and body as separate focus-bound fields', async ({ packaged }) => {
  await packaged.configure({ enabled: false, redditEnabled: true });
  await packaged.setSiteGrant('reddit', true);
  const page = await openReddit(packaged.context, postUrl);
  await page.evaluate(() => {
    const form = document.querySelector('#composer-form');
    if (!form) throw new Error('Missing Reddit form.');
    const title = document.createElement('input');
    title.id = 'post-title';
    title.type = 'text';
    title.setAttribute('role', 'textbox');
    title.setAttribute('aria-label', 'Title');
    const body = document.createElement('textarea');
    body.id = 'post-body';
    body.setAttribute('aria-label', 'Body');
    form.prepend(title, body);
    document.querySelector('#composer')?.remove();
  });
  const session = await packaged.context.newCDPSession(page);
  await page.locator('#post-title').focus();
  await page.locator('#post-title').fill('Release notes title');
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const first = packaged.requests[0];
  if (!first) throw new Error('Missing Reddit title request.');
  expect(first.draft).toBe('Release notes title');
  first.finish('リリースノートのタイトル');
  await status(session, 'Draft translated.');
  await expect(page.locator('#post-title')).toHaveValue('リリースノートのタイトル');
  await expect(page.locator('#post-body')).toHaveValue('');

  await page.locator('#post-body').focus();
  await page.locator('#post-body').fill('Release notes body');
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(2);
  const second = packaged.requests[1];
  if (!second) throw new Error('Missing Reddit body request.');
  expect(second.draft).toBe('Release notes body');
  second.finish('リリースノート本文');
  await expect(page.locator('#post-body')).toHaveValue('リリースノート本文');
  await expect(page.locator('#post-title')).toHaveValue('リリースノートのタイトル');
});

test('translates and undoes a Reddit Chat DM draft on chat.reddit.com', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    redditEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('reddit', true);
  const page = await openReddit(packaged.context, chatUrl);
  await page.evaluate(() => {
    const tree = document.querySelector('#transcript');
    if (!tree) throw new Error('Missing Reddit chat transcript.');
    tree.innerHTML = '';
    for (const text of ['First chat message', 'Latest chat message']) {
      const row = document.createElement('shreddit-chat-message');
      const body = document.createElement('div');
      body.className = 'comment-body';
      body.textContent = text;
      row.append(body);
      tree.append(row);
    }
  });
  await page.locator('#composer').fill('See you in the chat later');
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Reddit chat request.');
  expect(request.draft).toBe('See you in the chat later');
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'First chat message' }),
    expect.objectContaining({ text: 'Latest chat message' }),
  ]);
  request.finish('後でチャットで会いましょう');
  await status(session, 'Draft translated.');
  await expect
    .poll(() => commentState(page))
    .toMatchObject({
      host: '後でチャットで会いましょう',
    });
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect.poll(() => commentState(page)).toMatchObject({ host: 'See you in the chat later' });
});
