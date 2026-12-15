import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test as base, type Page } from '@playwright/test';
import { build } from 'vite';

const test = base.extend({
  channel: async ({ channel }, use, info) => {
    await use(
      process.env.CHATDRAFT_TEST_BRANDED === '1'
        ? info.project.name === 'edge-mv3'
          ? 'msedge'
          : 'chrome'
        : channel,
    );
  },
});

const folder = new URL('../fixtures/discord-channel/', import.meta.url);
const url = 'https://discord.com/channels/101/202';
const source = 'A scoped source draft';
const candidate = 'A complete translated draft';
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
  if (!chunk) throw new Error('Missing Discord fixture bundle');
  script = chunk.code;
});

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) =>
    route.request().url() === url && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(url);
  await page.addScriptTag({ content: script });
  await page.locator('#composer').focus();
  expect(await page.evaluate(() => window.discordChannelFixture.bind())).toBe(true);
  await page.keyboard.insertText(source);
  expect(await page.evaluate(() => window.discordChannelFixture.capture())).toBe(source);
});

test.afterEach(async ({ page }) => {
  expect(await state(page)).toMatchObject({ submit: 0, untrusted: 0 });
  await expect(page.locator('#nearby')).toHaveValue('Nearby draft');
});

function state(page: Page) {
  return page.evaluate(() => window.discordChannelFixture.state());
}

function replace(page: Page, text: string) {
  return page.evaluate((draft) => window.discordChannelFixture.replace(draft), text);
}

async function hold(page: Page): Promise<void> {
  await page.evaluate(() => window.discordChannelFixture.setInput('held'));
}

async function expectPending(page: Page): Promise<void> {
  await expect
    .poll(() => state(page))
    .toMatchObject({
      host: source,
      visible: source,
      beforeinput: 1,
      canceled: 1,
    });
}

test('commits after the delayed host render and restores once through the same proof', async ({
  page,
}) => {
  await hold(page);
  const edit = replace(page, candidate);
  await expectPending(page);
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
  await page.evaluate(() => window.discordChannelFixture.flush());
  expect(await edit).toBe('applied');
  expect(await state(page)).toMatchObject({ host: candidate, visible: candidate, trusted: 1 });
  await page.evaluate(() => window.discordChannelFixture.setInput('accept'));
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('applied');
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
  expect(await state(page)).toMatchObject({ host: source, visible: source, beforeinput: 2 });
});

test('quarantines an unconfirmed canceled edit across a new session on the same node', async ({
  page,
}) => {
  await page.evaluate(() => window.discordChannelFixture.setInput('no-render'));
  expect(await replace(page, candidate)).toBe('unconfirmed');
  expect(await state(page)).toMatchObject({ host: source, visible: source, beforeinput: 1 });
  expect(
    await page.evaluate(() => {
      window.discordChannelFixture.setInput('accept');
      return window.discordChannelFixture.bind() && window.discordChannelFixture.capture();
    }),
  ).toBe(source);
  expect(await replace(page, 'Second result')).toBe('refused');
  expect(await state(page)).toMatchObject({ host: source, visible: source, beforeinput: 1 });
});

test('preserves native typing during a pending host render and refuses Undo', async ({ page }) => {
  await hold(page);
  const edit = replace(page, candidate);
  await expectPending(page);
  await page.keyboard.press('End');
  await page.keyboard.insertText(' + newer input');
  await page.evaluate(() => window.discordChannelFixture.flush());
  expect(await edit).toBe('unconfirmed');
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
  expect(await state(page)).toMatchObject({
    host: source + ' + newer input',
    visible: source + ' + newer input',
    trusted: 2,
    beforeinput: 1,
  });
});

for (const disturbance of ['composition', 'route reuse', 'permission', 'task'] as const) {
  test('rejects settling host proof after ' + disturbance, async ({ page }) => {
    await hold(page);
    const edit = replace(page, candidate);
    await expectPending(page);
    await page.evaluate((kind) => {
      if (kind === 'composition') {
        document
          .querySelector('#composer')
          ?.dispatchEvent(new CompositionEvent('compositionstart'));
        window.discordChannelFixture.flush();
      } else if (kind === 'route reuse') {
        history.pushState(null, '', '/channels/101/203');
        window.discordChannelFixture.flush();
        history.back();
      } else if (kind === 'permission') {
        window.discordChannelFixture.revoke();
      } else {
        window.discordChannelFixture.supersede();
      }
    }, disturbance);
    expect(await edit).toBe('unconfirmed');
    if (disturbance === 'route reuse') await expect(page).toHaveURL(url);
    expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
    expect(await state(page)).toMatchObject({
      host: source,
      visible: source,
      beforeinput: 1,
      canceled: 1,
    });
  });
}

test('skips identical text and invalidates Undo when an edit returns to the same text', async ({
  page,
}) => {
  expect(await replace(page, source)).toBe('refused');
  expect(await state(page)).toMatchObject({ host: source, beforeinput: 0 });
  expect(await replace(page, candidate)).toBe('applied');
  await page.keyboard.press('End');
  await page.keyboard.insertText('!');
  await page.keyboard.press('Backspace');
  expect(await state(page)).toMatchObject({ host: candidate, visible: candidate, beforeinput: 1 });
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
});
