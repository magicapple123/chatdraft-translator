import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test as base } from '@playwright/test';
import { build } from 'vite';

import type { TaskOutcome } from '../../src/translation/task-contract';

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
const fixture = new URL('../fixtures/draft-editor/', import.meta.url);
let markup: string;
let script: string;

test.beforeAll(async () => {
  markup = await readFile(new URL('index.html', fixture), 'utf8');
  const entry = fileURLToPath(new URL('fixture.tsx', fixture));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { write: false, lib: { entry, name: 'DraftFixture', formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing draft fixture bundle');
  script = chunk.code;
});

test.beforeEach(async ({ page }) => {
  await page.setContent(markup);
  await page.addScriptTag({ content: script });
  expect(await page.evaluate(() => typeof window.draftFixture)).toBe('object');
});

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.draftFixture.submitCount())).toBe(0);
});

test('replaces and restores a native multiline draft once and preserves the other editor', async ({
  page,
}) => {
  const original = 'First line\n第二行 🙂\n';
  const translation = '« Une citation »\n中文 / English 👩🏽‍💻\n';
  const native = page.locator('#native');
  await native.fill(original);
  const result = await page.evaluate(async (text) => {
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    if (!task) throw new Error('Expected a focused native draft');
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text,
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    const applied = await editor.transaction.commit(task, outcome, 'instant');
    if (applied.kind !== 'applied') throw new Error('Expected a verified native write');
    editor.undo.remember(applied.write);
    const element = editor.access.element;
    const caret =
      element instanceof HTMLTextAreaElement ? [element.selectionStart, element.selectionEnd] : [];
    const written = editor.access.read();
    const restored = await editor.undo.run();
    const repeated = await editor.undo.run();
    return { written, caret, restored: restored.kind, repeated: repeated.kind };
  }, translation);
  expect(result).toEqual({
    written: translation,
    caret: [translation.length, translation.length],
    restored: 'applied',
    repeated: 'refused',
  });
  await expect(native).toHaveValue(original);
  await expect(native).toBeFocused();
  await expect(page.locator('#second')).toHaveValue('Other draft');
});

test('requires explicit Preview confirmation and persists a controlled write in React', async ({
  page,
}) => {
  const controlled = page.locator('#controlled');
  const expected = 'Bonjour 👍\nSecond line';
  await controlled.focus();
  const result = await page.evaluate(async (text) => {
    const editor = window.draftFixture.prepare('controlled');
    const task = editor.task();
    if (!task) throw new Error('Expected a focused controlled draft');
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'preview-before-replace',
      text,
      context: [],
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    const early = await editor.transaction.commit(task, outcome, 'instant');
    const beforeConfirm = editor.access.read();
    const confirmed = await editor.transaction.commit(task, outcome, 'confirm');
    document.getElementById('rerender')?.click();
    return { early: early.kind, beforeConfirm, confirmed: confirmed.kind };
  }, expected);
  expect(result).toEqual({
    early: 'refused',
    beforeConfirm: 'Original controlled draft',
    confirmed: 'applied',
  });
  await expect(page.locator('#controlled-state')).toHaveText(expected);
  await expect(controlled).toBeFocused();
  await expect(controlled).toHaveValue(expected);
  await page.keyboard.insertText('!');
  await expect(controlled).toHaveValue(expected + '!');
  await expect(page.locator('#controlled-state')).toHaveText(expected + '!');
});

test('round-trips plaintext with blank lines, a trailing break and markup-like text', async ({
  page,
}) => {
  const editor = page.locator('#plaintext');
  const original = '原稿\n\nFirst draft\n';
  const translated = 'First  \n\n第二行 <b>👍</b>\n';
  await editor.evaluate((element, text) => {
    element.textContent = text;
  }, original);
  await editor.focus();
  const result = await page.evaluate(async (text) => {
    const editor = window.draftFixture.prepare('plaintext');
    const task = editor.task();
    if (!task) throw new Error('Expected a focused plaintext draft');
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text,
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    const applied = await editor.transaction.commit(task, outcome, 'instant');
    if (applied.kind !== 'applied') throw new Error('Expected a verified plaintext write');
    editor.undo.remember(applied.write);
    const shape = Array.from(editor.access.element.childNodes, (node) => node.nodeName);
    const written = editor.access.read();
    const restored = await editor.undo.run();
    return { written, shape, undo: restored.kind, source: editor.access.read() };
  }, translated);
  expect(result).toEqual({
    written: translated,
    shape: ['#text', 'BR'],
    undo: 'applied',
    source: original,
  });
  await expect(editor).toBeFocused();
  await page.keyboard.insertText('Z');
  expect(await editor.evaluate((element) => element.textContent)).toBe(original + 'Z');
  await expect(page.locator('#rich strong')).toHaveText('Rich draft');
});

test('refuses empty drafts, rich structure, ambiguous breaks and constrained values before editing', async ({
  page,
}) => {
  const empty = page.locator('#native');
  await empty.fill('');
  const result = await page.evaluate(async () => {
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    if (!task) throw new Error('Expected an empty native draft snapshot');
    const identity = { scope: task.snapshot.scope, taskId: task.taskId };
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text: 'Translation',
      identity,
    };
    const blank = await editor.transaction.commit(task, outcome, 'instant');
    const clipped = editor.access.canReplace('new\r\ntext');
    const element = editor.access.element;
    if (!(element instanceof HTMLTextAreaElement)) throw new Error('Missing native textarea');
    element.maxLength = 3;
    const fitsLimit = editor.access.canReplace('👍!');
    const exceedsLimit = editor.access.canReplace('👍!!');
    const shapes = ['ambiguous', 'rich'].map((id) => {
      const unsupported = window.draftFixture.prepare(id);
      unsupported.access.element.focus();
      return unsupported.session.capture();
    });
    return {
      blank: blank.kind,
      clipped,
      fitsLimit,
      exceedsLimit,
      blockedShapes: shapes.map((shape) => shape === undefined),
    };
  });
  expect(result).toEqual({
    blank: 'refused',
    clipped: false,
    fitsLimit: true,
    exceedsLimit: false,
    blockedShapes: [true, true],
  });
  await expect(empty).toHaveValue('');
  await expect(page.locator('#ambiguous br')).toHaveCount(1);
  await expect(page.locator('#rich strong')).toHaveText('Rich draft');
});

test('restores the original only when the rejecting host confirms it is safe', async ({ page }) => {
  await page.locator('#native').focus();
  const result = await page.evaluate(async () => {
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    if (!task) throw new Error('Expected a native draft');
    const expected = task.snapshot.text;
    const verified: string[] = [];
    editor.controls.verifyHostText = async (text) => {
      verified.push(text);
      return text === expected;
    };
    editor.controls.canRestore = (text) => text === expected;
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text: 'Rejected text',
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    const attempt = await editor.transaction.commit(task, outcome, 'instant');
    return { attempt: attempt.kind, verified, result: editor.access.read() };
  });
  expect(result).toEqual({
    attempt: 'unconfirmed',
    verified: ['Rejected text', 'Original draft'],
    result: 'Original draft',
  });
});
