import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const directFolder = new URL('../fixtures/discord-direct/', import.meta.url);
const threadFolder = new URL('../fixtures/discord-thread/', import.meta.url);
const directUrl = 'https://discord.com/channels/@me/404000000000000001';
const threadUrl = 'https://discord.com/channels/707000000000000001/808000000000000001';
const draft = 'Can we meet at seven tonight?';
const translated = '今夜七時に会えますか？';

interface FixtureBundle {
  readonly markup: string;
  readonly script: string;
}

async function bundle(folder: URL, name: string): Promise<FixtureBundle> {
  const markup = await readFile(new URL('index.html', folder), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', folder));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name, formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Discord fixture bundle.');
  return { markup, script: chunk.code };
}

let direct: FixtureBundle;
let thread: FixtureBundle;

test.beforeAll(async () => {
  [direct, thread] = await Promise.all([
    bundle(directFolder, 'DiscordDirectFixture'),
    bundle(threadFolder, 'DiscordThreadFixture'),
  ]);
});

async function openDiscord(
  context: BrowserContext,
  url: string,
  fixture: FixtureBundle,
): Promise<Page> {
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

function directState(page: Page) {
  return page.evaluate(() => window.discordDirectFixture.state());
}

function threadState(page: Page) {
  return page.evaluate(() => window.discordThreadFixture.state());
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

async function selectSlateText(page: Page, start: number, end: number) {
  await page.evaluate(
    ({ start, end }) => {
      const editor = document.getElementById('composer');
      if (!(editor instanceof HTMLElement)) throw new Error('Missing Discord editor.');
      const text = editor.querySelector('[data-slate-string="true"]')?.firstChild;
      if (!(text instanceof Text)) throw new Error('Missing Discord leaf text.');
      editor.focus();
      const range = document.createRange();
      range.setStart(text, start);
      range.setEnd(text, end);
      const selection = window.getSelection();
      if (!selection) throw new Error('Missing selection.');
      selection.removeAllRanges();
      selection.addRange(range);
    },
    { start, end },
  );
}

test('translates the 1:1 DM draft with DM-scoped context and verifies replace and Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: true,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, directUrl, direct);
  await page.evaluate((text) => window.discordDirectFixture.seed(text), draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing DM translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  expect(request.context).toHaveLength(2);
  expect(request.context).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ text: 'Are we still on for tonight?' }),
      expect.objectContaining({ text: 'Yes, seven works for me.' }),
    ]),
  );

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect
    .poll(() => directState(page))
    .toMatchObject({
      host: translated,
      beforeinput: 1,
      submit: 0,
    });

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => directState(page))
    .toMatchObject({ host: draft, beforeinput: 2, submit: 0 });
});

test('translates only the selected part of the DM composer without chat context', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: true,
    discordEnabled: true,
    selectionTranslation: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, directUrl, direct);
  await page.evaluate((text) => window.discordDirectFixture.seed(text), draft);
  await packaged.grant(page);
  const start = draft.indexOf('seven');
  await selectSlateText(page, start, start + 'seven'.length);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing selected DM request.');
  expect(request.draft).toBe('seven');
  expect(request.context).toEqual([]);
  request.finish('七時');
  await expect
    .poll(() => directState(page))
    .toMatchObject({ host: 'Can we meet at 七時 tonight?', beforeinput: 1, submit: 0 });
});

test('binds a thread composer and scopes context to thread messages', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, threadUrl, thread);
  await page.evaluate((text) => window.discordThreadFixture.seed(text), draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing thread translation request.');
  expect(request.draft).toBe(draft);
  expect(request.context).toHaveLength(2);
  expect(request.context).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ text: 'Should we ship the fix today?' }),
      expect.objectContaining({ text: 'Yes, after the check passes.' }),
    ]),
  );

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect
    .poll(() => threadState(page))
    .toMatchObject({
      host: translated,
      beforeinput: 1,
      submit: 0,
    });
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => threadState(page))
    .toMatchObject({ host: draft, beforeinput: 2, submit: 0 });
});

test('fails closed when the DM layout exposes two visible composers', async ({ packaged }) => {
  await packaged.configure({ enabled: false, discordEnabled: true });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, directUrl, direct);
  await page.evaluate(() => {
    const extra = document.createElement('div');
    extra.dataset.slateEditor = 'true';
    extra.dataset.slateNode = 'value';
    extra.setAttribute('role', 'textbox');
    extra.setAttribute('aria-multiline', 'true');
    extra.contentEditable = 'true';
    document.querySelector('#channel-form')?.append(extra);
  });
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  expect(packaged.requestCount()).toBe(0);
  await expect.poll(() => directState(page)).toMatchObject({ beforeinput: 0, submit: 0 });
  await expect.poll(async () => !!(await accessible(session, 'Translating…'))).toBe(false);
});
