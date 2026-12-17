import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/instagram-comments/', import.meta.url);
const postUrl = 'https://www.instagram.com/p/Dg-1_m5eNz2/';
const reelUrl = 'https://www.instagram.com/reels/DZ4eOsHhfij/';
const comment = 'Nice shot today';
const translated = '今日の写真いいですね';

interface FixtureBundle {
  readonly markup: string;
  readonly script: string;
}

async function bundle(): Promise<FixtureBundle> {
  const markup = await readFile(new URL('index.html', folder), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', folder));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name: 'InstagramCommentsFixture', formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Instagram comments fixture bundle.');
  return { markup, script: chunk.code };
}

let fixture: FixtureBundle;

test.beforeAll(async () => {
  fixture = await bundle();
});

async function openComments(context: BrowserContext, url: string): Promise<Page> {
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
  return page.evaluate(() => window.instagramCommentsFixture.state());
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

test('translates the post comment draft with omitted context, replace and Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: true,
    instagramEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 5,
  });
  await packaged.setInstagramGrant(true);
  const page = await openComments(packaged.context, postUrl);
  await page.evaluate((text) => window.instagramCommentsFixture.seed(text), comment);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing comment translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(comment);
  expect(request.context).toEqual([]);

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect
    .poll(() => commentState(page))
    .toMatchObject({
      host: translated,
      beforeinput: 1,
      submit: 0,
    });

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => commentState(page))
    .toMatchObject({
      host: comment,
      beforeinput: 2,
      submit: 0,
    });
});

test('treats the Reels route as a comment composer and never sends context', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 5,
  });
  await packaged.setInstagramGrant(true);
  const page = await openComments(packaged.context, reelUrl);
  await page.evaluate((text) => window.instagramCommentsFixture.seed(text), comment);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Reels comment request.');
  expect(request.draft).toBe(comment);
  expect(request.context).toEqual([]);
  request.finish(translated);
  await expect.poll(() => commentState(page)).toMatchObject({ host: translated, submit: 0 });
});

test('declares selection support, context and reply-suggestion gating for comment composers', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    replySuggestionsEnabled: true,
  });
  await packaged.setInstagramGrant(true);
  const page = await openComments(packaged.context, postUrl);
  const bound = await page.evaluate(() => window.instagramCommentsFixture.bind());
  expect(bound).toBe(true);
  await expect
    .poll(() => commentState(page))
    .toMatchObject({
      features: { supportsSelection: true, supportsContext: false, supportsReplySuggestion: false },
    });
  const context = await page.evaluate(() => window.instagramCommentsFixture.context());
  expect(context).toEqual({ kind: 'omitted' });
});

test('translates only the selected comment substring and restores it with Undo', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, instagramEnabled: true, selectionTranslation: true });
  await packaged.setInstagramGrant(true);
  const page = await openComments(packaged.context, postUrl);
  await page.evaluate((text) => window.instagramCommentsFixture.seed(text), comment);
  await page.evaluate(() => {
    const fixture = window.instagramCommentsFixture;
    fixture.select(0, 4);
  });
  const mapped = await page.evaluate(() => window.instagramCommentsFixture.selection());
  expect(mapped).toEqual({ start: 0, end: 4, text: 'Nice' });

  const bound = await page.evaluate(() => window.instagramCommentsFixture.bind());
  expect(bound).toBe(true);
  const captured = await page.evaluate(() => window.instagramCommentsFixture.capture());
  expect(captured).toBe('Nice');
  const result = await page.evaluate(() => window.instagramCommentsFixture.replace('良い'));
  expect(result).toBe('applied');
  await expect
    .poll(() => commentState(page))
    .toMatchObject({
      host: '良い shot today',
      beforeinput: 1,
      submit: 0,
    });
  const undo = await page.evaluate(() => window.instagramCommentsFixture.undo());
  expect(undo).toBe('applied');
  await expect.poll(() => commentState(page)).toMatchObject({ host: comment, submit: 0 });
});

test('refuses an unreliably mapped comment selection without falling back to the whole draft', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, instagramEnabled: true, selectionTranslation: true });
  await packaged.setInstagramGrant(true);
  const page = await openComments(packaged.context, postUrl);
  await page.evaluate((text) => window.instagramCommentsFixture.seed(text), comment);
  await page.evaluate(() => {
    const article = document.querySelector('ul li p');
    const composer = document.querySelector('#composer span[data-lexical-text]');
    if (!(article instanceof HTMLElement) || !(composer instanceof HTMLElement)) {
      throw new Error('Missing comment article or composer.');
    }
    const start = article.firstChild;
    const end = composer.firstChild;
    if (!(start instanceof Text) || !(end instanceof Text)) throw new Error('Missing text nodes.');
    const range = document.createRange();
    range.setStart(start, 0);
    range.setEnd(end, 4);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  const mapped = await page.evaluate(() => window.instagramCommentsFixture.selection());
  expect(mapped).toBeNull();
  const bound = await page.evaluate(() => window.instagramCommentsFixture.bind());
  expect(bound).toBe(false);
  await expect
    .poll(() => commentState(page))
    .toMatchObject({ host: comment, beforeinput: 0, submit: 0 });
});

test('fails closed when two comment composers are visible at once', async ({ packaged }) => {
  await packaged.configure({ enabled: false, instagramEnabled: true });
  await packaged.setInstagramGrant(true);
  const page = await openComments(packaged.context, postUrl);
  await page.evaluate((text) => window.instagramCommentsFixture.seed(text), comment);
  await page.evaluate(() => window.instagramCommentsFixture.revealReplyComposer());
  const bound = await page.evaluate(() => window.instagramCommentsFixture.bind());
  expect(bound).toBe(false);
  await expect
    .poll(() => commentState(page))
    .toMatchObject({ host: comment, beforeinput: 0, submit: 0 });
});
