import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test as base } from '@playwright/test';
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
const fixtureUrl = 'https://discord.com/channels/101/202';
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
    route.request().url() === fixtureUrl && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(fixtureUrl);
  await page.addScriptTag({ content: script });
  await page.locator('#composer').focus();
  expect(await page.evaluate(() => window.discordChannelFixture.bind())).toBe(true);
});

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.discordChannelFixture.state().submit)).toBe(0);
  await expect(page.locator('#nearby')).toHaveValue('Nearby draft');
});

test('accepts a host-rendered replacement and restores it with a one-use Undo token', async ({
  page,
}) => {
  const original = 'A typed draft';
  await page.keyboard.insertText(original);
  expect(await page.evaluate(() => window.discordChannelFixture.state())).toMatchObject({
    host: original,
    visible: original,
    hasPlaceholder: false,
    trusted: 1,
    untrusted: 0,
  });
  expect(await page.evaluate(() => window.discordChannelFixture.capture())).toBe(original);
  expect(
    await page.evaluate(() => window.discordChannelFixture.replace('A translated draft')),
  ).toBe('applied');
  expect(await page.evaluate(() => window.discordChannelFixture.state())).toMatchObject({
    host: 'A translated draft',
    visible: 'A translated draft',
    trusted: 1,
    untrusted: 0,
    beforeinput: 1,
    canceled: 1,
  });
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('applied');
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
  expect(await page.evaluate(() => window.discordChannelFixture.state())).toMatchObject({
    host: original,
    visible: original,
    trusted: 1,
    untrusted: 0,
    beforeinput: 2,
    canceled: 2,
  });
});

test('writes a multiline mixed-script draft and retains the host value after a fresh render', async ({
  page,
}) => {
  const original = 'First line\n第二行 🌿';
  const translated = '第一行 🌿\nSecond line';
  await page.evaluate((text) => window.discordChannelFixture.seed(text), original);
  expect(await page.evaluate(() => window.discordChannelFixture.capture())).toBe(original);
  expect(
    await page.evaluate((text) => window.discordChannelFixture.replace(text), translated),
  ).toBe('applied');
  await page.evaluate(() => window.discordChannelFixture.render());
  expect(await page.evaluate(() => window.discordChannelFixture.state())).toMatchObject({
    host: translated,
    visible: translated,
    untrusted: 0,
  });
  await page.keyboard.insertText('!');
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
  expect(await page.evaluate(() => window.discordChannelFixture.state().host)).toBe(
    translated + '!',
  );
});

for (const mode of ['ignore', 'visible-only'] as const) {
  test('refuses to confirm a write with the host in ' + mode, async ({ page }) => {
    await page.keyboard.insertText('Original host draft');
    await page.evaluate((scenario) => {
      window.discordChannelFixture.capture();
      window.discordChannelFixture.setInput(scenario);
    }, mode);
    expect(await page.evaluate(() => window.discordChannelFixture.replace('DOM only'))).toBe(
      'unconfirmed',
    );
    expect(await page.evaluate(() => window.discordChannelFixture.state())).toMatchObject({
      host: 'Original host draft',
      visible: mode === 'ignore' ? 'Original host draft' : 'DOM only',
      trusted: 1,
      untrusted: 0,
      beforeinput: 1,
      canceled: mode === 'ignore' ? 0 : 1,
    });
    expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
    await page.evaluate(() => window.discordChannelFixture.render());
    expect(await page.evaluate(() => window.discordChannelFixture.state().visible)).toBe(
      'Original host draft',
    );
  });
}

test('rejects a reentrant input during a host edit without issuing Undo', async ({ page }) => {
  await page.keyboard.insertText('Original host draft');
  await page.evaluate(() => {
    window.discordChannelFixture.capture();
    window.discordChannelFixture.setInput('extra-input');
  });
  expect(await page.evaluate(() => window.discordChannelFixture.replace('Candidate'))).toBe(
    'unconfirmed',
  );
  expect(await page.evaluate(() => window.discordChannelFixture.undo())).toBe('refused');
  expect(await page.evaluate(() => window.discordChannelFixture.state())).toMatchObject({
    host: 'Candidate',
    trusted: 1,
    untrusted: 1,
    beforeinput: 1,
    canceled: 1,
  });
});

for (const disturbance of ['typing', 'composition', 'detachment', 'route reuse'] as const) {
  test('refuses a captured draft after ' + disturbance, async ({ page }) => {
    await page.keyboard.insertText('Original draft');
    await page.evaluate(() => window.discordChannelFixture.capture());
    if (disturbance === 'typing') await page.keyboard.insertText(' edited');
    else {
      await page.evaluate((kind) => {
        const editor = document.querySelector('#composer');
        if (kind === 'composition') editor?.dispatchEvent(new CompositionEvent('compositionstart'));
        if (kind === 'detachment' && editor) editor.replaceWith(editor.cloneNode(true));
        if (kind === 'route reuse') {
          history.pushState(null, '', '/channels/101/203');
          history.back();
        }
      }, disturbance);
    }
    if (disturbance === 'route reuse') await expect(page).toHaveURL(fixtureUrl);
    const before = await page.evaluate(() => window.discordChannelFixture.state());
    expect(await page.evaluate(() => window.discordChannelFixture.replace('Wrong draft'))).toBe(
      'refused',
    );
    expect(await page.evaluate(() => window.discordChannelFixture.state())).toEqual(before);
  });
}

test('refuses a rich element inside the selected composer', async ({ page }) => {
  await page.keyboard.insertText('Original draft');
  await page.evaluate(() => {
    const marker = document.querySelector('#composer [data-slate-string]');
    if (!marker) throw new Error('Missing fixture leaf');
    const mention = document.createElement('strong');
    mention.textContent = 'Rich mention';
    marker.append(mention);
  });
  expect(await page.evaluate(() => window.discordChannelFixture.capture())).toBeUndefined();
  expect(await page.evaluate(() => window.discordChannelFixture.replace('Unrelated'))).toBe(
    'refused',
  );
  await expect(page.locator('#composer strong')).toHaveText('Rich mention');
});
