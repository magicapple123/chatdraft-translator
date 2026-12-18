import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/telegram-web-a/', import.meta.url);
const chatUrl = 'https://web.telegram.org/a/#-123456789';
const draft = 'Can we meet at seven tonight?';
const translated = '今夜七時に会えますか？';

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
    build: { write: false, lib: { entry, name: 'TelegramWebAFixture', formats: ['iife'] } },
  });
  const result = Array.isArray(built) ? built[0] : built;
  const chunk = result && 'output' in result && result.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Telegram Web A fixture bundle.');
  return { markup, script: chunk.code };
}

let fixture: FixtureBundle;

test.beforeAll(async () => {
  fixture = await bundle();
});

async function openChat(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  const base = chatUrl.split('#')[0];
  await page.route('**/*', (route) => {
    const request = route.request();
    return request.url().split('#')[0] === base && request.isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: fixture.markup })
      : route.abort();
  });
  await page.goto(chatUrl);
  await page.addScriptTag({ content: fixture.script });
  await page.locator('#composer').focus();
  return page;
}

function chatState(page: Page) {
  return page.evaluate(() => window.telegramWebAFixture.state());
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

test('translates and undoes a Telegram Web A group draft without sending', async ({ packaged }) => {
  await packaged.configure({ enabled: false, telegramEnabled: true });
  await packaged.setSiteGrant('telegram', true);
  const page = await openChat(packaged.context);
  await page.evaluate((text) => window.telegramWebAFixture.seed(text), draft);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Telegram translation request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  expect(request.context).toEqual([]);

  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect
    .poll(() => chatState(page))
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
    .poll(() => chatState(page))
    .toMatchObject({
      host: draft,
      beforeinput: 2,
      submit: 0,
      sendClicks: 0,
      enter: 0,
    });
});

test('binds a Telegram Web A chat layout without a main landmark', async ({ packaged }) => {
  await packaged.configure({ enabled: false, telegramEnabled: true });
  await packaged.setSiteGrant('telegram', true);
  const page = await openChat(packaged.context);
  await page.evaluate(() => {
    const main = document.querySelector('main');
    if (!main) throw new Error('Missing fixture main.');
    const wrapper = document.createElement('div');
    wrapper.className = 'Transition_slide Transition_slide-active';
    main.replaceWith(wrapper);
    while (main.firstChild) wrapper.appendChild(main.firstChild);
    document.querySelector('aside')?.remove();
  });
  await page.locator('#composer').focus();
  await page.evaluate((text) => window.telegramWebAFixture.seed(text), draft);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Telegram layout translation request.');
  expect(request.draft).toBe(draft);
  expect(request.context).toEqual([]);

  request.finish(translated);
  await expect.poll(() => chatState(page)).toMatchObject({ host: translated, submit: 0 });
});

test('sends only recent visible Telegram Web A messages after context opt-in', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    telegramEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
  });
  await packaged.setSiteGrant('telegram', true);
  const page = await openChat(packaged.context);
  await page.evaluate((text) => window.telegramWebAFixture.seed(text), draft);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Telegram context request.');
  expect(request.draft).toBe(draft);
  expect(request.context).toHaveLength(2);
  expect(request.context).toEqual([
    expect.objectContaining({ text: 'Second visible' }),
    expect.objectContaining({ text: 'Newest visible' }),
  ]);
  expect(request.context).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ text: 'Outside context sentinel' })]),
  );

  request.finish(translated);
  await expect.poll(() => chatState(page)).toMatchObject({ host: translated, submit: 0 });
});

test('falls back to a native insert command when Telegram ignores synthetic beforeinput', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, telegramEnabled: true });
  await packaged.setSiteGrant('telegram', true);
  const page = await openChat(packaged.context);
  await page.evaluate((text) => window.telegramWebAFixture.seed(text), draft);
  await page.evaluate(() => window.telegramWebAFixture.setInput('ignore'));
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Telegram fallback translation request.');
  expect(request.draft).toBe(draft);
  request.finish(translated);
  await status(session, 'Draft translated.');
  await expect
    .poll(() => chatState(page))
    .toMatchObject({ host: translated, submit: 0, sendClicks: 0, enter: 0 });

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => chatState(page))
    .toMatchObject({ host: draft, submit: 0, sendClicks: 0, enter: 0 });
});
