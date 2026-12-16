import { expect, type CDPSession, type Page } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';

async function node(session: CDPSession, label: string, role?: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(
    ({ name, role: type }) => name?.value === label && (!role || type?.value === role),
  );
}

async function visible(session: CDPSession, label: string) {
  await expect.poll(async () => Boolean(await node(session, label))).toBe(true);
}

async function editorAndPanel(page: Page, session: CDPSession, title: string) {
  const region = await node(session, title, 'region');
  const editor = await page.locator('#first').boundingBox();
  if (!region?.backendDOMNodeId || !editor) throw new Error('Missing Preview or editor geometry.');
  const { model } = await session.send('DOM.getBoxModel', {
    backendNodeId: region.backendDOMNodeId,
  });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || top === undefined || right === undefined || bottom === undefined) {
    throw new Error('Incomplete Preview geometry.');
  }
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('Missing test viewport.');
  return {
    contained: left >= 0 && top >= 0 && right <= viewport.width && bottom <= viewport.height,
    above: bottom <= editor.y - 4,
    below: top >= editor.y + editor.height + 4,
  };
}

async function focusConfirmation(page: Page, session: CDPSession, label: string) {
  const button = await node(session, label, 'button');
  if (!button?.backendDOMNodeId) throw new Error('Missing Preview confirmation.');
  const { object } = await session.send('DOM.resolveNode', {
    backendNodeId: button.backendDOMNodeId,
  });
  if (!object.objectId) throw new Error('Missing Preview confirmation object.');
  for (let press = 0; press < 10; press += 1) {
    await page.keyboard.press('Tab');
    const { result } = await session.send('Runtime.callFunctionOn', {
      objectId: object.objectId,
      functionDeclaration: 'function () { return this.getRootNode().activeElement === this; }',
      returnByValue: true,
    });
    if (result.value === true) return;
  }
  throw new Error('Keyboard could not reach Preview confirmation.');
}

for (const sample of [
  {
    locale: 'en',
    width: 360,
    title: 'Review translation',
    confirm: 'Replace draft',
    cancelled: 'Translation cancelled.',
    applied: 'Draft translated.',
    restored: 'Original draft restored.',
  },
  {
    locale: 'zh-CN',
    width: 320,
    title: '核对译文',
    confirm: '替换草稿',
    cancelled: '已取消翻译。',
    applied: '草稿已翻译。',
    restored: '已恢复原稿。',
  },
] as const) {
  test(`places the long ${sample.locale} Preview outside a docked or moving editor`, async ({
    packaged,
  }, info) => {
    await packaged.configure({ locale: sample.locale, mode: 'preview-before-replace' });
    const page = await packaged.context.newPage();
    await page.setViewportSize({ width: sample.width, height: 600 });
    await page.emulateMedia({
      reducedMotion: sample.locale === 'zh-CN' ? 'reduce' : 'no-preference',
    });
    await page.goto(packaged.source);
    await page.addStyleTag({
      content:
        '#first { position: fixed; right: 12px; inset-block-end: 12px; width: 72%; height: 70px; }',
    });
    const field = page.locator('#first');
    const original = 'First draft with a long line and 明天 🙂 '.repeat(24);
    const translated = 'おはようございます。🙂 '.repeat(72);
    await field.fill(original);
    await packaged.grant(page);
    await field.focus();
    const session = await packaged.context.newCDPSession(page);
    await packaged.command();
    await expect.poll(() => packaged.requests.length).toBe(1);
    packaged.requests[0]?.finish(translated);
    await visible(session, sample.title);
    await expect
      .poll(() => editorAndPanel(page, session, sample.title))
      .toEqual({ contained: true, above: true, below: false });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(original);
    await page.screenshot({ path: info.outputPath('preview-docked.png'), caret: 'initial' });

    await field.evaluate((editor) => {
      editor.style.insetBlock = '20px auto';
    });
    await expect
      .poll(() => editorAndPanel(page, session, sample.title))
      .toEqual({ contained: true, above: false, below: true });
    await page.setViewportSize({ width: sample.width, height: 470 });
    await expect
      .poll(() => editorAndPanel(page, session, sample.title))
      .toEqual({ contained: true, above: false, below: true });
    await expect(field).toBeFocused();
    await focusConfirmation(page, session, sample.confirm);
    await page.keyboard.press('Escape');
    await visible(session, sample.cancelled);
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(original);

    await packaged.command();
    await expect.poll(() => packaged.requests.length).toBe(2);
    packaged.requests[1]?.finish(translated);
    await visible(session, sample.title);
    await focusConfirmation(page, session, sample.confirm);
    await page.keyboard.press('Enter');
    await visible(session, sample.applied);
    await expect(field).toHaveValue(translated);
    await packaged.command('undo-translation');
    await visible(session, sample.restored);
    await expect(field).toHaveValue(original);
    await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
  });
}

test('keeps the draft and requires a retry when a preview has no usable space', async ({
  packaged,
}) => {
  await packaged.configure({ mode: 'preview-before-replace' });
  const page = await packaged.context.newPage();
  await page.setViewportSize({ width: 320, height: 250 });
  await page.goto(packaged.source);
  await page.addStyleTag({
    content: '#first { position: fixed; inset: 10px 12px auto; width: 91%; height: 180px; }',
  });
  const field = page.locator('#first');
  await packaged.grant(page);
  await field.focus();
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  packaged.requests[0]?.finish('Complete translation');
  const hint = 'Make more room around the text field, then use Translate again.';
  await visible(session, hint);
  await page.setViewportSize({ width: 400, height: 600 });
  await visible(session, hint);
  expect(await node(session, 'Replace draft', 'button')).toBeUndefined();
  await expect(field).toHaveValue('Draft A 🙂');
  await expect(field).toBeFocused();
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(2);
  packaged.requests[1]?.finish('Retried translation');
  await visible(session, 'Review translation');
  await expect(field).toHaveValue('Draft A 🙂');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('keeps the panel visible and clickable inside clipped, faded and transformed hosts', async ({
  packaged,
}, info) => {
  await packaged.configure({ mode: 'preview-before-replace' });
  const page = await packaged.context.newPage();
  await page.setViewportSize({ width: 420, height: 600 });
  await page.goto(packaged.source);
  await page.evaluate(() => {
    const editor = document.querySelector('#first');
    if (!editor?.parentNode) throw new Error('Missing fixture editor.');
    const clipped = document.createElement('div');
    clipped.id = 'instagram-like-clip';
    clipped.style.cssText = 'overflow:hidden; transform: translateY(0); height: 44px;';
    const faded = document.createElement('div');
    faded.style.cssText = 'opacity:0.35; transform: scale(0.97); filter: blur(0px);';
    const transformed = document.createElement('div');
    transformed.style.cssText = 'transform: translate3d(0, 0, 0); contain: paint;';
    editor.parentNode.insertBefore(faded, editor);
    faded.append(transformed);
    transformed.append(clipped);
    clipped.append(editor);
  });
  const field = page.locator('#first');
  await field.fill('Synthetic draft');
  await packaged.grant(page);
  await field.focus();
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  packaged.requests[0]?.finish('合成译文');
  await visible(session, 'Review translation');
  await expect
    .poll(() => editorAndPanel(page, session, 'Review translation'))
    .toMatchObject({ contained: true });
  const hostState = await page.evaluate(() => {
    const host = document.querySelector('[data-chatdraft-universal-host]');
    if (!(host instanceof HTMLElement)) return undefined;
    const style = getComputedStyle(host);
    return {
      parentIsRoot: host.parentElement === document.documentElement,
      position: style.position,
      opacity: style.opacity,
      transform: style.transform,
      filter: style.filter,
      pointerEvents: style.pointerEvents,
    };
  });
  expect(hostState).toEqual({
    parentIsRoot: true,
    position: 'fixed',
    opacity: '1',
    transform: 'none',
    filter: 'none',
    pointerEvents: 'none',
  });
  const region = await node(session, 'Review translation', 'region');
  if (!region?.backendDOMNodeId) throw new Error('Missing Preview region.');
  const { model } = await session.send('DOM.getBoxModel', {
    backendNodeId: region.backendDOMNodeId,
  });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || top === undefined || right === undefined || bottom === undefined) {
    throw new Error('Incomplete Preview geometry.');
  }
  const hit = await page.evaluate(
    ([x, y]) => {
      const element = document.elementFromPoint(x ?? 0, y ?? 0);
      return element?.hasAttribute('data-chatdraft-universal-host') === true;
    },
    [(left + right) / 2, (top + bottom) / 2],
  );
  expect(hit).toBe(true);
  await page.screenshot({
    path: info.outputPath('preview-clipped-ancestor.png'),
    caret: 'initial',
  });
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
  await expect(field).toHaveValue('Synthetic draft');
});

test('auto-dismisses a finished translation notice while preserving shortcut Undo', async ({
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
  packaged.requests[0]?.finish('Finished translation');
  await expect(field).toHaveValue('Finished translation');
  await visible(session, 'Draft translated.');
  await expect
    .poll(async () => Boolean(await node(session, 'Draft translated.')), { timeout: 10000 })
    .toBe(false);
  expect(await node(session, 'Undo', 'button')).toBeUndefined();
  await expect(field).toBeFocused();
  await packaged.command('undo-translation');
  await expect(field).toHaveValue('Draft A 🙂');
  await visible(session, 'Original draft restored.');
});
