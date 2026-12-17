import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

import { test } from '../fixtures/translation-runtime/packaged';

const folder = new URL('../fixtures/discord-channel/', import.meta.url);
const channel = 'https://discord.com/channels/101/202';
const draft = 'Please send the details tomorrow';
const translated = '明日、詳しい内容を教えてください';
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

async function expectNoAccessibleText(session: CDPSession, text: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  expect(nodes.some((node) => (node.name?.value ?? '').includes(text))).toBe(false);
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

test('previews the sent context and verifies replace and Undo in the packaged Discord path', async ({
  packaged,
}, info) => {
  await packaged.configure({
    enabled: true,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    mode: 'preview-before-replace',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  await page.locator('.replyBar_fixture').evaluate((bar) => bar.removeAttribute('hidden'));
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Expected a scoped loopback request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(draft);
  expect(request.context).toHaveLength(2);
  expect(request.context).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ text: 'Exact quote', quoted: true }),
      expect.objectContaining({ text: 'Newest message', quoted: false }),
    ]),
  );
  request.chunk(translated.slice(0, 4));
  await status(session, 'Receiving translation…');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0, submit: 0 });
  request.finish(translated.slice(4));
  await status(session, 'Review translation');
  await status(session, 'Chat context sent');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0 });
  await clickControl(page, session, 'Chat context sent');
  await status(session, 'Quoted message');
  // Keep the screenshot from changing the editor style tracked by the draft guard.
  await page.screenshot({ path: info.outputPath('discord-context-preview.png'), caret: 'initial' });

  await clickControl(page, session, 'Replace draft');
  await status(session, 'Draft translated.');
  await status(session, 'Chat context referenced (2 messages).');
  expect(await hostState(page)).toMatchObject({ host: translated, beforeinput: 1, submit: 0 });
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await packaged.command('undo-translation');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 2, submit: 0 });
  await expect(page.locator('#nearby')).toHaveValue('Nearby draft');
});

test('omits conversation context by default even when the limits are non-zero', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    contextMessageCount: 2,
    mode: 'preview-before-replace',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Expected a Discord request.');
  expect(request.draft).toBe(draft);
  expect(request.context).toEqual([]);
  request.finish(translated);
  await status(session, 'Review translation');
  await status(session, 'Chat context sent');
  await clickControl(page, session, 'Chat context sent');
  await status(session, 'Only your draft was sent.');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0, submit: 0 });
});

test('requires explicit site enablement and a site grant, and aborts on revocation', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, discordEnabled: false });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  expect(packaged.requestCount()).toBe(0);

  await packaged.configure({ enabled: false, discordEnabled: true });
  await packaged.setDiscordGrant(false);
  await packaged.command();
  expect(packaged.requestCount()).toBe(0);

  await packaged.setDiscordGrant(true);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Missing admitted Discord translation.');
  await status(session, 'Translating…');
  await packaged.setDiscordGrant(false);
  await expect.poll(() => request.aborted).toBe(true);
  await expect.poll(async () => !!(await accessible(session, 'Translating…'))).toBe(false);
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0, submit: 0 });
});

test('uses draft-only Universal Mode for an eligible field beside the Discord composer', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: true,
    discordEnabled: true,
    experimentalContextEnabled: true,
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  await page.locator('#nearby').focus();
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Missing draft-only request.');
  expect(request.draft).toBe('Nearby draft');
  expect(request.context).toEqual([]);
  request.finish('Independent draft');
  await expect(page.locator('#nearby')).toHaveValue('Independent draft');
  await status(session, 'Draft translated.');
  await expectNoAccessibleText(session, 'Chat context referenced');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 0, submit: 0 });
});

test('uses default Instant Replace and one-use Undo in the packaged Discord path', async ({
  packaged,
}) => {
  await packaged.configure({ enabled: false, discordEnabled: true });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Missing admitted Discord translation.');
  expect(request.draft).toBe(draft);
  request.finish(translated);

  await expect
    .poll(() => hostState(page))
    .toMatchObject({
      host: translated,
      beforeinput: 1,
      submit: 0,
    });
  await status(session, 'Draft translated.');
  await expectNoAccessibleText(session, 'Chat context referenced');
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  expect(await hostState(page)).toMatchObject({ host: draft, beforeinput: 2, submit: 0 });
});
