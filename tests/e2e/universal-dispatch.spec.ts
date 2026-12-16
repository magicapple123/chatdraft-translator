import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find((node) => node.name?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

async function button(page: Page, session: CDPSession, name: string) {
  const node = await accessible(session, name);
  if (!node?.backendDOMNodeId || node.role?.value !== 'button') {
    throw new Error('Missing accessible control.');
  }
  const { model } = await session.send('DOM.getBoxModel', { backendNodeId: node.backendDOMNodeId });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || right === undefined || top === undefined || bottom === undefined) {
    throw new Error('Missing control bounds.');
  }
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
}

async function focusControl(page: Page, session: CDPSession, name: string) {
  const node = await accessible(session, name);
  if (!node?.backendDOMNodeId || node.role?.value !== 'button') {
    throw new Error('Missing accessible control.');
  }
  const { object } = await session.send('DOM.resolveNode', {
    backendNodeId: node.backendDOMNodeId,
  });
  if (!object.objectId) throw new Error('Missing control object.');
  for (let press = 0; press < 10; press += 1) {
    await page.keyboard.press('Tab');
    const { result } = await session.send('Runtime.callFunctionOn', {
      objectId: object.objectId,
      functionDeclaration: 'function () { return this.getRootNode().activeElement === this; }',
      returnByValue: true,
    });
    if (result.value === true) return;
  }
  throw new Error('Keyboard could not reach control: ' + name);
}

async function openSource(context: BrowserContext, source: string) {
  const page = await context.newPage();
  await page.goto(source);
  await page.locator('#first').focus();
  return page;
}

for (const [label, draft] of [
  ['empty', ''],
  ['whitespace-only', ' \n '],
] as const) {
  test(`guides users with ${label} drafts before any request`, async ({ packaged }) => {
    await packaged.configure();
    const page = await openSource(packaged.context, packaged.source);
    const field = page.locator('#first');
    await field.fill(draft);
    const session = await packaged.context.newCDPSession(page);

    await packaged.grant(page);
    await packaged.command();
    await status(session, 'Enter some text before translating.');
    expect(packaged.requestCount()).toBe(0);
    await expect(field).toHaveValue(draft);
    await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
  });
}

test('prepares a fresh editor and requires explicit confirmation, with one-use Undo', async ({
  packaged,
}, info) => {
  await packaged.configure({ mode: 'preview-before-replace' });
  const page = await openSource(packaged.context, packaged.source);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Missing loopback request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe('Draft A 🙂');
  expect(request.context).toEqual([]);
  request.chunk('Partial');
  await status(session, 'Receiving translation…');
  await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  request.finish(' complete');
  await status(session, 'Review translation');
  await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  expect(await page.locator('body').textContent()).not.toContain('Partial complete');
  await page.screenshot({ path: info.outputPath('universal-preview.png'), caret: 'initial' });
  await focusControl(page, session, 'Replace draft');
  await page.keyboard.press('Enter');
  await expect(page.locator('#first')).toHaveValue('Partial complete');
  await status(session, 'Draft translated.');
  await packaged.command('undo-translation');
  await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  await status(session, 'Original draft restored.');
  await packaged.command('undo-translation');
  await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('blocks observed composition and refuses dispatch until disclosure', async ({ packaged }) => {
  await packaged.configure({ disclosed: false });
  const page = await openSource(packaged.context, packaged.source);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await status(session, 'Confirm the receiving endpoint and allow access in settings.');
  expect(packaged.requestCount()).toBe(0);

  await packaged.configure();
  // Attach an observer without sending a request: an empty invocation ends in NO_DRAFT.
  await page.locator('#first').fill('');
  await packaged.command();
  await status(session, 'Enter some text before translating.');
  expect(packaged.requestCount()).toBe(0);

  await page.locator('#first').fill('a'.repeat(15_000));
  await packaged.command();
  await status(session, 'This draft is too long. Shorten it and try again.');
  expect(packaged.requestCount()).toBe(0);

  await page.locator('#first').fill('Draft A 🙂');
  await session.send('Input.imeSetComposition', {
    text: '测试',
    selectionStart: 2,
    selectionEnd: 2,
  });
  await packaged.command();
  await status(session, 'Finish typing or refocus this field, then use Translate again.');
  expect(packaged.requestCount()).toBe(0);
  await session.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  // Windows Pinyin reports an untrusted compositionend; its trusted non-composing
  // key release completes the commit without a focus round trip.
  await page.keyboard.press('End');
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [request] = packaged.requests;
  if (!request) throw new Error('Missing request after composition ended.');
  request.finish('Complete');
  await expect(page.locator('#first')).toHaveValue('Complete');
  await status(session, 'Draft translated.');
  await button(page, session, 'Undo');
  await expect(page.locator('#first')).toHaveValue(request.draft);
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('isolates composers, blocks stale and truncated results, and cancels on mode-off', async ({
  packaged,
}) => {
  await packaged.configure();
  const page = await openSource(packaged.context, packaged.source);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);

  await page.locator('#second').focus();
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(2);
  const [first, second] = packaged.requests;
  if (!first || !second) throw new Error('Missing independent requests.');
  expect(first.aborted).toBe(false);
  expect(first.draft).toBe('Draft A 🙂');
  expect(second.draft).toBe('Draft B');
  await page.locator('#first').fill('A newer draft');
  first.finish('Stale');
  await page.locator('#second').focus();
  second.finish('Truncated', true);
  await status(session, 'Translation could not finish. Use Translate to try again.');
  await expect(page.locator('#first')).toHaveValue('A newer draft');
  await expect(page.locator('#second')).toHaveValue('Draft B');

  await page.locator('#first').focus();
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(3);
  const running = packaged.requests[2];
  if (!running) throw new Error('Missing request to invalidate.');
  await status(session, 'Translating…');
  await packaged.configure({ locale: 'zh-CN' });
  await status(session, '正在翻译…');
  expect(running.aborted).toBe(false);
  await packaged.configure({ enabled: false, locale: 'zh-CN' });
  await expect.poll(() => running.aborted).toBe(true);
  await expect.poll(async () => !!(await accessible(session, '正在翻译…'))).toBe(false);
  await packaged.command();
  expect(packaged.requestCount()).toBe(3);
  await expect(page.locator('#first')).toHaveValue('A newer draft');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('preserves the draft through cancellation and same-origin navigation', async ({
  packaged,
}) => {
  await packaged.configure({ target: null });
  const page = await openSource(packaged.context, packaged.source);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await status(session, 'Choose a target language in ChatDraft Translator settings.');
  expect(packaged.requestCount()).toBe(0);

  await packaged.configure();
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const [cancelled] = packaged.requests;
  if (!cancelled) throw new Error('Missing cancellable request.');
  await status(session, 'Translating…');
  await focusControl(page, session, 'Cancel');
  await page.keyboard.press('Enter');
  await expect.poll(() => cancelled.aborted).toBe(true);
  await status(session, 'Translation cancelled.');
  await expect(page.locator('#first')).toBeFocused();
  await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(2);
  const inFlight = packaged.requests[1];
  if (!inFlight) throw new Error('Missing request at navigation.');
  await page.evaluate(() => history.pushState({}, '', '/new-visit'));
  await expect.poll(() => inFlight.aborted).toBe(true);
  await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('translates again after a later untrusted IME commit without refocus', async ({
  packaged,
}) => {
  await packaged.configure();
  const page = await packaged.context.newPage();
  await page.goto(packaged.source);
  const field = page.locator('#first');
  await field.focus();
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  packaged.requests[0]?.finish('First result');
  await expect(field).toHaveValue('First result');
  await status(session, 'Draft translated.');

  await field.fill('另一个草稿');
  await session.send('Input.imeSetComposition', {
    text: '测试',
    selectionStart: 2,
    selectionEnd: 2,
  });
  await packaged.command();
  await status(session, 'Finish typing or refocus this field, then use Translate again.');
  expect(packaged.requests).toHaveLength(1);
  await session.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(2);
  const second = packaged.requests[1];
  if (!second) throw new Error('Missing request after the later IME commit.');
  expect(second.draft).toBe('另一个草稿');
  expect(second.context).toEqual([]);
  second.finish('Second result');
  await expect(field).toHaveValue('Second result');
});
