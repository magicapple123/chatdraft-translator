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

test('refuses stale tasks, other scopes, cancellation and incomplete results', async ({ page }) => {
  await page.locator('#native').focus();
  const results = await page.evaluate(async () => {
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    if (!task) throw new Error('Expected a focused draft');
    const identity = { scope: task.snapshot.scope, taskId: task.taskId };
    const complete: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text: 'Finished',
      identity,
    };
    const outcomes: (TaskOutcome | undefined)[] = [
      undefined,
      { kind: 'failed', code: 'PROVIDER_STREAM_INTERRUPTED', identity },
      { kind: 'cancelled', reason: 'user', identity },
      { ...complete, text: '\u200b \n' },
      { ...complete, identity: { ...identity, scope: { ...identity.scope, frameId: 2 } } },
      { ...complete, identity: { ...identity, taskId: 'unrelated' } },
    ];
    const refused = [];
    for (const outcome of outcomes)
      refused.push((await editor.transaction.commit(task, outcome, 'instant')).kind);
    editor.controls.currentTask = 'newer';
    refused.push((await editor.transaction.commit(task, complete, 'instant')).kind);
    return refused;
  });
  expect(results).toEqual(Array<string>(7).fill('refused'));
  await expect(page.locator('#native')).toHaveValue('Original draft');
  await expect(page.locator('#second')).toHaveValue('Other draft');
});

for (const disturbance of [
  'value',
  'equal-input',
  'readonly',
  'disabled',
  'focus',
  'reinsert',
  'conversation',
  'permission',
  'pagehide',
] as const) {
  test('refuses a task after ' + disturbance, async ({ page }) => {
    await page.locator('#native').focus();
    const result = await page.evaluate(async (disturbance) => {
      const editor = window.draftFixture.prepare('native');
      const task = editor.task();
      const element = editor.access.element;
      if (!task || !(element instanceof HTMLTextAreaElement))
        throw new Error('Expected a native draft');
      switch (disturbance) {
        case 'value':
          element.value = 'Host-side edit';
          break;
        case 'equal-input':
          element.value = 'Typed';
          element.dispatchEvent(new InputEvent('input', { bubbles: true }));
          element.value = task.snapshot.text;
          element.dispatchEvent(new InputEvent('input', { bubbles: true }));
          break;
        case 'readonly':
          element.readOnly = true;
          break;
        case 'disabled':
          element.disabled = true;
          break;
        case 'focus':
          document.getElementById('second')?.focus();
          break;
        case 'reinsert': {
          const parent = element.parentElement;
          if (!parent) throw new Error('Missing editor parent');
          element.remove();
          parent.prepend(element);
          element.focus();
          break;
        }
        case 'conversation':
          editor.controls.conversation = 'conversation-2/visit-2';
          break;
        case 'permission':
          editor.controls.canAccess = false;
          break;
        case 'pagehide':
          window.dispatchEvent(new Event('pagehide'));
          break;
      }
      const outcome: TaskOutcome = {
        kind: 'complete',
        mode: 'instant-replace',
        contextCount: 0,
        text: 'Stale translation',
        identity: { scope: task.snapshot.scope, taskId: task.taskId },
      };
      return {
        result: (await editor.transaction.commit(task, outcome, 'instant')).kind,
        value: element.value,
      };
    }, disturbance);
    expect(result).toEqual({
      result: 'refused',
      value: disturbance === 'value' ? 'Host-side edit' : 'Original draft',
    });
  });
}

test('refuses a previous snapshot during and after an IME composition', async ({
  page,
  context,
}) => {
  await page.locator('#native').focus();
  await page.evaluate(() => {
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    if (!task) throw new Error('Expected a draft before composition');
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text: 'Overwritten IME',
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    Object.assign(window, {
      probeIme: () =>
        editor.transaction.commit(task, outcome, 'instant').then((result) => result.kind),
    });
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'ni', selectionStart: 2, selectionEnd: 2 });
  const probe = () => page.evaluate('window.probeIme()');
  expect(await probe()).toBe('refused');
  await cdp.send('Input.insertText', { text: '你' });
  expect(await probe()).toBe('refused');
  await expect(page.locator('#native')).toHaveValue(/你/u);
  await cdp.detach();
});

test('invalidates Undo when user input restores the exact translated text', async ({ page }) => {
  const result = await page.evaluate(async () => {
    document.getElementById('native')?.focus();
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    const element = editor.access.element;
    if (!task || !(element instanceof HTMLTextAreaElement))
      throw new Error('Expected a native draft');
    const text = 'Verified result';
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text,
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    const applied = await editor.transaction.commit(task, outcome, 'instant');
    if (applied.kind !== 'applied') throw new Error('Expected verified native edit');
    editor.undo.remember(applied.write);
    for (const replacement of ['User edit', text]) {
      element.value = replacement;
      element.dispatchEvent(new InputEvent('input', { bubbles: true }));
    }
    return (await editor.undo.run()).kind;
  });
  expect(result).toBe('refused');
  await expect(page.locator('#native')).toHaveValue('Verified result');
});

test('keeps a user edit made while host verification is pending', async ({ page }) => {
  await page.locator('#native').focus();
  const result = await page.evaluate(async () => {
    const editor = window.draftFixture.prepare('native');
    const task = editor.task();
    if (!task) throw new Error('Expected a draft before verification');
    const pending = Promise.withResolvers<boolean>();
    const outcome: TaskOutcome = {
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text: 'Unconfirmed',
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    };
    editor.controls.verifyHostText = () => pending.promise;
    editor.controls.canRestore = () => true;
    const commit = editor.transaction.commit(task, outcome, 'instant');
    const element = editor.access.element;
    if (!(element instanceof HTMLTextAreaElement)) throw new Error('Missing native textarea');
    element.value = 'New user draft';
    element.dispatchEvent(new InputEvent('input', { bubbles: true }));
    pending.resolve(false);
    return (await commit).kind;
  });
  expect(result).toBe('unconfirmed');
  await expect(page.locator('#native')).toHaveValue('New user draft');
});

test('rejects a second write while a host verification stalls and releases the transaction', async ({
  page,
}) => {
  await page.locator('#native').focus();
  const result = await page.evaluate(async () => {
    const editor = window.draftFixture.prepare('native');
    const first = editor.task();
    if (!first) throw new Error('Expected a draft before verification');
    const complete = (task: typeof first, text: string): TaskOutcome => ({
      kind: 'complete',
      mode: 'instant-replace',
      contextCount: 0,
      text,
      identity: { scope: task.snapshot.scope, taskId: task.taskId },
    });
    const pending = Promise.withResolvers<boolean>();
    editor.controls.verifyHostText = () => pending.promise;
    const stalled = editor.transaction.commit(first, complete(first, 'Pending text'), 'instant');
    editor.controls.currentTask = 'task-2';
    const second = editor.task();
    if (!second) throw new Error('Expected a second draft snapshot');
    const blocked = await editor.transaction.commit(
      second,
      complete(second, 'Second text'),
      'instant',
    );
    const initial = await stalled;
    editor.controls.verifyHostText = async (text) => text === editor.access.read();
    pending.resolve(true);
    const retry = await editor.transaction.commit(
      second,
      complete(second, 'Second text'),
      'instant',
    );
    return { blocked: blocked.kind, initial: initial.kind, retry: retry.kind };
  });
  expect(result).toEqual({ blocked: 'refused', initial: 'unconfirmed', retry: 'applied' });
  await expect(page.locator('#native')).toHaveValue('Second text');
});
