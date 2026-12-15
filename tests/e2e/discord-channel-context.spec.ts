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

test('moves the exact same-channel reply into quoted context and clears it on cancel', async ({
  page,
}) => {
  await page.locator('.replyBar_fixture').evaluate((bar) => bar.removeAttribute('hidden'));
  expect(await page.evaluate(() => window.discordChannelFixture.context())).toMatchObject({
    kind: 'available',
    quoted: { id: '11', text: 'Exact quote' },
    messages: [
      { id: '10', text: 'First message' },
      { id: '12', text: 'Newest message' },
    ],
  });
  await page.locator('.replyBar_fixture').evaluate((bar) => bar.setAttribute('hidden', ''));
  const after = await page.evaluate(() => window.discordChannelFixture.context());
  expect(after).not.toHaveProperty('quoted');
  expect(after).toMatchObject({
    kind: 'available',
    messages: [{ id: '10' }, { id: '11' }, { id: '12' }],
  });
});

for (const scenario of [
  'valid',
  'grouped',
  'flash overlay',
  'visible overlay',
  'competing',
  'nested marker',
  'unrecognized wrapper',
  'foreign key',
  'cancelled',
] as const) {
  test(
    'resolves a Discord reply highlight only when it proves ownership: ' + scenario,
    async ({ page }) => {
      await page.evaluate((variant) => {
        const bar = document.querySelector('.replyBar_fixture');
        if (!bar) throw new Error('Missing fixture reply bar');
        bar.removeAttribute('aria-controls');
        if (variant !== 'cancelled') bar.removeAttribute('hidden');

        function highlight(id: string) {
          const row = document.getElementById('chat-messages-202-' + id);
          if (!row) throw new Error('Missing fixture message');
          const message = document.createElement('div');
          const article = variant === 'nested marker' ? document.createElement('div') : message;
          article.className = 'message_fixture replying_fixture';
          article.setAttribute('role', 'article');
          article.dataset.listItemId =
            'chat-messages___' + (variant === 'foreign key' ? 'chat-messages-203-' + id : row.id);
          article.append(...row.children);
          if (message !== article) message.append(article);
          row.append(message);
          if (
            variant === 'grouped' ||
            variant === 'flash overlay' ||
            variant === 'visible overlay' ||
            variant === 'unrecognized wrapper'
          ) {
            const group = document.createElement('div');
            group.className =
              variant === 'unrecognized wrapper' ? 'other_fixture' : 'groupStart_fixture';
            row.replaceWith(group);
            group.append(row);
            if (variant === 'flash overlay' || variant === 'visible overlay') {
              const overlay = document.createElement('span');
              overlay.className = 'flashOverlay_fixture';
              overlay.setAttribute('aria-hidden', variant === 'flash overlay' ? 'true' : 'false');
              group.append(overlay);
            }
          }
        }

        highlight('11');
        if (variant === 'competing') highlight('12');
      }, scenario);
      const context = await page.evaluate(() => window.discordChannelFixture.context());
      if (scenario === 'valid' || scenario === 'grouped' || scenario === 'flash overlay') {
        expect(context).toMatchObject({
          kind: 'available',
          quoted: { id: '11', text: 'Exact quote' },
          messages: [{ id: '10' }, { id: '12' }],
        });
      } else {
        expect(context).toMatchObject({ kind: 'available' });
        expect(context).not.toHaveProperty('quoted');
      }
    },
  );
}

for (const reason of ['no identifier', 'foreign link', 'duplicate mounted row'] as const) {
  test('omits a reply with ' + reason, async ({ page }) => {
    await page.evaluate((scenario) => {
      const bar = document.querySelector('.replyBar_fixture');
      if (!bar) throw new Error('Missing fixture reply bar');
      bar.removeAttribute('hidden');
      if (scenario === 'no identifier') bar.removeAttribute('aria-controls');
      if (scenario === 'foreign link') {
        const link = document.createElement('a');
        link.href = '/channels/101/203/11';
        link.textContent = 'Foreign reply';
        bar.append(link);
      }
      if (scenario === 'duplicate mounted row') {
        const row = document.getElementById('chat-messages-202-11');
        row?.parentElement?.append(row.cloneNode(true));
      }
    }, reason);
    const context = await page.evaluate(() => window.discordChannelFixture.context());
    expect(context).toMatchObject({ kind: 'available' });
    expect(context).not.toHaveProperty('quoted');
  });
}

test('bounds recent candidates while resolving an older mounted quote independently', async ({
  page,
}) => {
  await page.evaluate(() => {
    const list = document.getElementById('transcript');
    for (let id = 100; list && id < 182; id += 1) {
      const row = document.createElement('li');
      row.id = 'chat-messages-202-' + id;
      const body = document.createElement('div');
      body.id = 'message-content-' + id;
      body.textContent = 'Fixture message ' + id;
      row.append(body);
      list.append(row);
    }
    document.querySelector('.replyBar_fixture')?.removeAttribute('hidden');
  });
  const context = await page.evaluate(() => window.discordChannelFixture.context());
  expect(context).toMatchObject({ kind: 'available', quoted: { id: '11' } });
  if (context.kind !== 'available') throw new Error('Missing fixture context');
  expect(context.messages).toHaveLength(49);
  expect(context.messages[0]?.id).toBe('133');
  expect(context.messages.at(-1)?.id).toBe('181');
});

for (const disturbance of ['parallel list', 'detached list', 'different route'] as const) {
  test('falls back to the draft after ' + disturbance, async ({ page }) => {
    await page.evaluate((scenario) => {
      const list = document.getElementById('transcript');
      if (!list) throw new Error('Missing fixture transcript');
      if (scenario === 'parallel list') list.after(list.cloneNode(true));
      if (scenario === 'detached list') list.replaceWith(list.cloneNode(true));
      if (scenario === 'different route') history.replaceState(null, '', '/channels/101/203');
    }, disturbance);
    expect(await page.evaluate(() => window.discordChannelFixture.context())).toEqual({
      kind: 'unavailable',
    });
  });
}
