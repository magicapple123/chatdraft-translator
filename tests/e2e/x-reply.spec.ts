import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/x-reply/', import.meta.url);
const replyUrl = 'https://x.com/compose/post?in_reply_to=1234567890';
const newPostUrl = 'https://x.com/compose/post';
const draft = 'Thanks for sharing this update';
const translated = '共有ありがとうございます';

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
    build: { write: false, lib: { entry, name: 'XReplyFixture', formats: ['iife'] } },
  });
  const result = Array.isArray(built) ? built[0] : built;
  const chunk = result && 'output' in result && result.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing X reply fixture bundle.');
  return { markup, script: chunk.code };
}

let fixture: FixtureBundle;

test.beforeAll(async () => {
  fixture = await bundle();
});

async function openPage(context: BrowserContext, url: string): Promise<Page> {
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
  return page.evaluate(() => window.xReplyFixture.state());
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

test('translates and undoes an X reply dialog draft without sending', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    xEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('x', true);
  const page = await openPage(packaged.context, replyUrl);
  await page.evaluate((text) => window.xReplyFixture.seed(text), draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing X reply translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  // The reply dialog's quoted article is not a transcript container, so context is omitted.
  expect(request.context).toEqual([]);

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect
    .poll(() => replyState(page))
    .toMatchObject({
      host: translated,
      beforeinput: 1,
      submit: 0,
      sendClicks: 0,
      enter: 0,
    });

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => replyState(page))
    .toMatchObject({
      host: draft,
      beforeinput: 2,
      submit: 0,
      sendClicks: 0,
      enter: 0,
    });
});

test('fails closed on the standalone X new-post composer', async ({ packaged }) => {
  await packaged.configure({ enabled: false, xEnabled: true });
  await packaged.setSiteGrant('x', true);
  const page = await openPage(packaged.context, newPostUrl);
  await page.evaluate((text) => window.xReplyFixture.seed(text), draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await page.waitForTimeout(500);
  expect(packaged.requestCount()).toBe(0);
  await expect
    .poll(() => replyState(page))
    .toMatchObject({
      host: draft,
      beforeinput: 0,
      submit: 0,
      sendClicks: 0,
      enter: 0,
    });
  expect(await accessible(session, 'Translating…')).toBeUndefined();
});
