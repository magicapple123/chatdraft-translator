import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/discord-channel/', import.meta.url);
const channel = 'https://discord.com/channels/101/202';
const draft = 'Please send the details tomorrow';
let markup: string;
let script: string;

test.beforeAll(async () => {
  markup = await readFile(new URL('index.html', folder), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', folder));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name: 'DiscordChannelFixture', formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing Discord fixture bundle.');
  script = chunk.code;
});

async function openDiscord(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.request().url() === channel && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(channel);
  await page.addScriptTag({ content: script });
  await page.locator('#composer').focus();
  await page.evaluate((text) => window.discordChannelFixture.seed(text), draft);
  return page;
}

function hostState(page: Page) {
  return page.evaluate(() => window.discordChannelFixture.state());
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
  if (!node?.backendDOMNodeId) throw new Error('Missing accessible Discord control.');
  const { model } = await session.send('DOM.getBoxModel', { backendNodeId: node.backendDOMNodeId });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || right === undefined || top === undefined || bottom === undefined) {
    throw new Error('Missing accessible control bounds.');
  }
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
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

async function selectAcrossEmptyLine(page: Page) {
  await page.evaluate(() => {
    const editor = document.getElementById('composer');
    if (!(editor instanceof HTMLElement)) throw new Error('Missing Discord editor.');
    const blocks = editor.querySelectorAll(':scope > div[data-slate-node="element"]');
    const marker = blocks[1]?.querySelector('span[data-slate-zero-width="n"]')?.firstChild;
    const target = blocks[2]?.querySelector('span[data-slate-string="true"]')?.firstChild;
    if (!(marker instanceof Text) || !(target instanceof Text)) {
      throw new Error('Missing Discord empty-line selection boundaries.');
    }
    editor.focus();
    const selection = window.getSelection();
    if (!selection) throw new Error('Missing selection.');
    selection.setBaseAndExtent(marker, 0, target, 0);
  });
}

test('translates only the selected part of the Discord composer without chat context', async ({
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
  const page = await openDiscord(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  const start = draft.indexOf('details');
  await selectSlateText(page, start, start + 'details'.length);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing selected Discord request.');
  expect(request.draft).toBe('details');
  expect(request.context).toEqual([]);
  request.finish('詳細');
  await expect
    .poll(() => hostState(page))
    .toMatchObject({ host: 'Please send the 詳細 tomorrow', beforeinput: 1, submit: 0 });
  await status(session, 'Draft translated.');

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => hostState(page))
    .toMatchObject({ host: draft, beforeinput: 2, submit: 0 });
  await expect(page.locator('#nearby')).toHaveValue('Nearby draft');
});

test('fails closed when a non-collapsed Discord selection cannot be mapped', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, discordEnabled: true, selectionTranslation: true });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  await page.evaluate(() => window.discordChannelFixture.seed('foo\n\nbar'));
  await packaged.grant(page);
  await selectAcrossEmptyLine(page);
  expect(await page.evaluate(() => window.getSelection()?.toString())).not.toBe('');
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  await status(
    session,
    'The selected text could not be read reliably. Select text inside this field and try again.',
  );
  expect(packaged.requestCount()).toBe(0);
  expect(await hostState(page)).toMatchObject({
    host: 'foo\n\nbar',
    beforeinput: 0,
    submit: 0,
  });
});

test('invalidates a pending Discord selection result when the range changes', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, discordEnabled: true, selectionTranslation: true });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  await packaged.grant(page);
  const start = draft.indexOf('details');
  await selectSlateText(page, start, start + 'details'.length);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing selected Discord request.');
  await selectSlateText(page, 0, 6);
  request.finish('詳細');
  await status(session, 'The field changed or is no longer available. Use Translate to try again.');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0, submit: 0 });
});

test('confirms a selected Discord substring in Preview and restores it with Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    selectionTranslation: true,
    mode: 'preview-before-replace',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  await packaged.grant(page);
  const start = draft.indexOf('details');
  await selectSlateText(page, start, start + 'details'.length);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing selected Discord request.');
  expect(request.draft).toBe('details');
  request.finish('詳細');
  await status(session, 'Review translation');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0, submit: 0 });
  await clickControl(page, session, 'Replace draft');
  await status(session, 'Draft translated.');
  await expect
    .poll(() => hostState(page))
    .toMatchObject({ host: 'Please send the 詳細 tomorrow', beforeinput: 1, submit: 0 });
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect
    .poll(() => hostState(page))
    .toMatchObject({ host: draft, beforeinput: 2, submit: 0 });
});
