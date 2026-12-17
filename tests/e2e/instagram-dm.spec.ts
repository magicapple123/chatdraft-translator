import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { build } from 'vite';
import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/instagram-dm/', import.meta.url);
const threadUrl = 'https://www.instagram.com/direct/t/105000000000001/';
const draft = 'Instagram draft 🙂';
const translated = 'Instagram 翻訳ドラフト';
let markup: string;
let script: string;

test.beforeAll(async () => {
  markup = await readFile(new URL('index.html', folder), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', folder));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name: 'InstagramDmFixture', formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Instagram DM fixture bundle.');
  script = chunk.code;
});

async function openInstagram(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.request().url() === threadUrl && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(threadUrl);
  await page.addScriptTag({ content: script });
  await page.locator('#composer').focus();
  await page.evaluate((text) => window.instagramDmFixture.seed(text), draft);
  return page;
}

function hostState(page: Page) {
  return page.evaluate(() => window.instagramDmFixture.state());
}

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

async function clickControl(page: Page, session: CDPSession, name: string) {
  const node = await accessible(session, name);
  if (!node?.backendDOMNodeId) throw new Error('Missing accessible Instagram control.');
  const { model } = await session.send('DOM.getBoxModel', { backendNodeId: node.backendDOMNodeId });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || right === undefined || top === undefined || bottom === undefined) {
    throw new Error('Missing accessible control bounds.');
  }
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
}

for (const mode of ['instant-replace', 'preview-before-replace'] as const) {
  test(`translates and undoes an Instagram DM draft with ${mode} without sending`, async ({
    packaged,
  }) => {
    await packaged.configure({
      enabled: false,
      instagramEnabled: true,
      mode,
    });
    await packaged.setInstagramGrant(true);
    const page = await openInstagram(packaged.context);
    const session = await packaged.context.newCDPSession(page);
    await packaged.grant(page);
    await packaged.command();
    await expect.poll(() => packaged.requests.length).toBe(1);
    const [request] = packaged.requests;
    if (!request) throw new Error('Expected an Instagram draft request.');
    expect(request.authorized).toBe(true);
    expect(request.draft).toBe(draft);
    expect(request.context).toEqual([]);
    expect(JSON.stringify(request.context)).not.toContain('Newest visible message');
    request.finish(translated);
    if (mode === 'preview-before-replace') {
      await status(session, 'Review translation');
      expect(await hostState(page)).toMatchObject({ host: draft, visible: draft, beforeinput: 0 });
      await clickControl(page, session, 'Replace draft');
    }
    await status(session, 'Draft translated.');
    expect(await hostState(page)).toMatchObject({
      host: translated,
      visible: translated,
      beforeinput: 1,
      canceled: 1,
      sendClicks: 0,
      enter: 0,
      submit: 0,
      untrustedInput: 0,
    });
    await packaged.command('undo-translation');
    await status(session, 'Original draft restored.');
    expect(await hostState(page)).toMatchObject({ host: draft, visible: draft });
    expect(await hostState(page)).toMatchObject({
      host: draft,
      visible: draft,
      beforeinput: 2,
      canceled: 2,
      sendClicks: 0,
      enter: 0,
      submit: 0,
    });
  });
}

test('sends recent visible Instagram messages only after context opt-in', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 3,
    mode: 'instant-replace',
  });
  await packaged.setInstagramGrant(true);
  const page = await openInstagram(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  // Instagram's React tree is deep (>32 levels); keep a regression fixture for that depth.
  await page.evaluate(() => {
    let list = document.querySelector('[data-pagelet="IGDMessagesList"]');
    const parent = list?.parentElement;
    if (!list || !parent) throw new Error('Missing Instagram message list');
    for (let index = 0; index < 30; index += 1) {
      const wrapper = document.createElement('div');
      parent.insertBefore(wrapper, list);
      wrapper.append(list);
      list = wrapper;
    }
  });
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Expected an Instagram context request.');
  expect(request.authorized).toBe(true);
  expect(request.context).toEqual([
    { role: 'unknown', text: 'Second visible message', quoted: false },
    { role: 'unknown', text: 'Third visible message', quoted: false },
    { role: 'unknown', text: 'Newest visible message', quoted: false },
  ]);
  const sent = JSON.stringify(request.context);
  expect(sent).not.toContain('First visible message');
  expect(sent).not.toContain('Hidden context sentinel');
  expect(sent).not.toContain('Outside context sentinel');
  expect(sent).not.toContain('Non-message article sentinel');
  request.finish('Context translated');
  await expect.poll(async () => (await hostState(page)).host).toBe('Context translated');
  await status(session, 'Draft translated.');
  await status(session, 'Chat context referenced (3 messages).');
});

test('requires an enabled, granted Instagram site before dispatching', async ({ packaged }) => {
  await packaged.configure({ enabled: false, instagramEnabled: false });
  await packaged.setInstagramGrant(false);
  const page = await openInstagram(packaged.context);
  await packaged.grant(page);
  await packaged.command();
  await page.waitForTimeout(200);
  expect(packaged.requestCount()).toBe(0);

  await packaged.setInstagramGrant(true);
  await packaged.command();
  await page.waitForTimeout(200);
  expect(packaged.requestCount()).toBe(0);

  await packaged.configure({ enabled: false, instagramEnabled: true });
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
});

test('fails closed when a non-collapsed Instagram selection cannot be mapped', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    selectionTranslation: true,
  });
  await packaged.setInstagramGrant(true);
  const page = await openInstagram(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  expect(
    await page.evaluate(() => {
      const text = document.querySelector('[data-lexical-text="true"]')?.firstChild;
      if (!text) throw new Error('Missing Instagram draft text node.');
      window.getSelection()?.setBaseAndExtent(text, 0, text, 4);
      return window.getSelection()?.toString();
    }),
  ).not.toBe('');
  await packaged.command();
  await status(
    session,
    'The selected text could not be read reliably. Select text inside this field and try again.',
  );
  expect(packaged.requestCount()).toBe(0);
  expect(await hostState(page)).toMatchObject({
    host: draft,
    visible: draft,
    beforeinput: 0,
    sendClicks: 0,
    enter: 0,
    submit: 0,
  });
});
