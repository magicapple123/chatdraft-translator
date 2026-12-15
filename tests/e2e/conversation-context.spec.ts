import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test as base } from '@playwright/test';
import { build } from 'vite';

const test = base.extend({
  channel: async ({ channel }, use, testInfo) => {
    await use(
      process.env.CHATDRAFT_TEST_BRANDED === '1'
        ? testInfo.project.name === 'edge-mv3'
          ? 'msedge'
          : 'chrome'
        : channel,
    );
  },
});

const fixture = new URL('../fixtures/conversation-context/', import.meta.url);
let markup: string;
let script: string;

test.beforeAll(async () => {
  markup = await readFile(new URL('index.html', fixture), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', fixture));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name: 'ConversationFixture', formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing conversation fixture bundle');
  script = chunk.code;
});

test.beforeEach(async ({ page }) => {
  await page.setContent(markup);
  await page.addScriptTag({ content: script });
  await page.locator('#draft').focus();
});

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.conversationFixture.submitCount())).toBe(0);
});

const original = 'Original draft 第二行 🙂';
const quoted = { role: 'other', text: 'Old reply reference 🌍', quoted: true };
const latest = { role: 'self', text: '中文 and English 👩🏽‍💻\nsecond line', quoted: false };

test('keeps chronological order, distinct repeated messages, and only verified plain text', async ({
  page,
}) => {
  const result = await page.evaluate(() => window.conversationFixture.run('normal'));
  expect(result.unread).toBe(0);
  expect(result.capture).toEqual({
    kind: 'available',
    messages: [
      { id: 'first', order: 2, role: 'unknown', text: 'Same message' },
      { id: 'second', order: 3, role: 'other', text: 'Same message' },
      { id: 'current', order: 5, role: 'self', text: latest.text },
    ],
    quoted: { id: 'quote', order: 1, role: 'other', text: quoted.text },
  });
  expect(result.prompt.context).toEqual([
    quoted,
    { role: 'unknown', text: 'Same message', quoted: false },
    { role: 'other', text: 'Same message', quoted: false },
    latest,
  ]);
  expect(JSON.parse(result.prompt.messages[1].content)).toEqual({
    draft: original,
    context: result.prompt.context,
    customGuidance: null,
  });
  await expect(page.locator('#draft')).toHaveValue(original);
  await expect(page.locator('#other-draft')).toHaveValue('Adjacent draft');
});

test('prioritizes the resolved quote under the production context budget', async ({ page }) => {
  const result = await page.evaluate(() =>
    window.conversationFixture.run('normal', { messageCount: 1, estimatedTokens: 2000 }),
  );
  expect(result.prompt.context).toEqual([quoted]);
  expect(JSON.parse(result.prompt.messages[1].content)).toMatchObject({
    draft: original,
    context: [quoted],
  });
});

for (const scenario of ['outside', 'wrong-quote'] as const) {
  test('ignores an unverified candidate or quote (' + scenario + ')', async ({ page }) => {
    const result = await page.evaluate(
      (variant) => window.conversationFixture.run(variant),
      scenario,
    );
    expect(result.capture).toMatchObject({ kind: 'available' });
    expect(result.capture).not.toHaveProperty('quoted');
    expect(result.prompt.context).toHaveLength(3);
    expect(result.prompt.context.at(-1)).toEqual(latest);
    expect(result.unread).toBe(0);
  });
}

for (const scenario of [
  'body-root',
  'foreign-document',
  'stale-draft',
  'transcript-replaced',
  'route-switch',
  'route-switch-after-read',
  'resolver-error',
] as const) {
  test(
    'falls back to the draft when the transcript cannot be proven (' + scenario + ')',
    async ({ page }) => {
      const result = await page.evaluate(
        (variant) => window.conversationFixture.run(variant),
        scenario,
      );
      expect(result.capture).toEqual({ kind: 'unavailable' });
      expect(result.prompt.context).toEqual([]);
      expect(result.unread).toBe(0);
      if (
        scenario === 'body-root' ||
        scenario === 'foreign-document' ||
        scenario === 'stale-draft'
      ) {
        expect(result.enumerated).toBe(0);
      }
      expect(JSON.parse(result.prompt.messages[1].content)).toMatchObject({
        draft: original,
        context: [],
      });
    },
  );
}

test('bounds candidate visits, whole excerpts, and the result including the quote', async ({
  page,
}) => {
  const result = await page.evaluate(() => window.conversationFixture.run('budgets'));
  expect(result.enumerated).toBe(64);
  expect(result.unread).toBe(0);
  expect(result.capture.kind).toBe('available');
  if (result.capture.kind !== 'available') throw new Error('Expected a verified transcript');
  expect(result.capture.messages).toHaveLength(49);
  expect(result.capture.quoted?.id).toBe('quote');
  expect(result.capture.messages.every((message) => message.id.startsWith('message-'))).toBe(true);
  expect(result.capture.messages.at(-1)?.id).toBe('message-79');
  expect(result.prompt.context).toHaveLength(10);
  expect(result.prompt.context[0]).toEqual(quoted);
});
