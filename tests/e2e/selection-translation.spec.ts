import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

async function status(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

async function focusButton(page: Page, session: CDPSession, label: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  const button = nodes.find(({ name, role }) => name?.value === label && role?.value === 'button');
  if (!button?.backendDOMNodeId) throw new Error('Missing panel button: ' + label);
  const { object } = await session.send('DOM.resolveNode', {
    backendNodeId: button.backendDOMNodeId,
  });
  if (!object.objectId) throw new Error('Missing panel button object.');
  for (let press = 0; press < 10; press += 1) {
    await page.keyboard.press('Tab');
    const { result } = await session.send('Runtime.callFunctionOn', {
      objectId: object.objectId,
      functionDeclaration: 'function () { return this.getRootNode().activeElement === this; }',
      returnByValue: true,
    });
    if (result.value === true) return;
  }
  throw new Error('Keyboard could not reach panel button.');
}

async function openSource(context: BrowserContext, source: string) {
  const page = await context.newPage();
  await page.goto(source);
  return page;
}

async function selectTextControl(page: Page, id: string, start: number, end: number) {
  await page.evaluate(
    ({ id, start, end }) => {
      const element = document.getElementById(id);
      if (!(element instanceof HTMLTextAreaElement) && !(element instanceof HTMLInputElement))
        throw new Error('Missing text control.');
      element.focus();
      element.setSelectionRange(start, end);
    },
    { id, start, end },
  );
}

async function addTextInput(page: Page) {
  await page.evaluate(() => {
    const input = document.createElement('input');
    input.id = 'sel-input';
    input.value = 'alpha beta gamma';
    document.body.append(input);
  });
}

async function addPlaintextEditor(page: Page) {
  await page.evaluate(() => {
    const editor = document.createElement('div');
    editor.id = 'sel-text';
    editor.setAttribute('contenteditable', 'plaintext-only');
    editor.style.whiteSpace = 'pre-wrap';
    editor.textContent = 'Hello beautiful world';
    document.body.append(editor);
  });
}

async function selectPlaintext(page: Page, start: number, end: number) {
  await page.evaluate(
    ({ start, end }) => {
      const editor = document.getElementById('sel-text');
      if (!(editor instanceof HTMLElement) || !editor.firstChild)
        throw new Error('Missing editor.');
      editor.focus();
      const range = document.createRange();
      range.setStart(editor.firstChild, start);
      range.setEnd(editor.firstChild, end);
      const selection = window.getSelection();
      if (!selection) throw new Error('Missing selection.');
      selection.removeAllRanges();
      selection.addRange(range);
    },
    { start, end },
  );
}

async function requestFor(packaged: {
  requests: readonly { draft: string; context: readonly unknown[]; finish(text: string): void }[];
}) {
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing translation request.');
  return request;
}

test('translates and undoes only the selected part of a textarea', async ({ packaged }) => {
  await packaged.configure({ selectionTranslation: true });
  const page = await openSource(packaged.context, packaged.source);
  const field = page.locator('#first');
  await field.fill('Hello wonderful world');
  await packaged.grant(page);
  await selectTextControl(page, 'first', 6, 15);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  const request = await requestFor(packaged);
  expect(request.draft).toBe('wonderful');
  expect(request.context).toEqual([]);
  request.finish('美好');
  await expect(field).toHaveValue('Hello 美好 world');
  expect(
    await field.evaluate((node) => {
      const control = node as HTMLInputElement | HTMLTextAreaElement;
      return [control.selectionStart, control.selectionEnd];
    }),
  ).toEqual([8, 8]);
  await status(session, 'Draft translated.');
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect(field).toHaveValue('Hello wonderful world');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('translates and undoes only the selected part of a text input', async ({ packaged }) => {
  await packaged.configure({ selectionTranslation: true });
  const page = await openSource(packaged.context, packaged.source);
  await addTextInput(page);
  await packaged.grant(page);
  await selectTextControl(page, 'sel-input', 6, 10);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  const request = await requestFor(packaged);
  expect(request.draft).toBe('beta');
  expect(request.context).toEqual([]);
  request.finish('贝塔');
  await expect(page.locator('#sel-input')).toHaveValue('alpha 贝塔 gamma');
  expect(
    await page.locator('#sel-input').evaluate((node) => {
      const control = node as HTMLInputElement;
      return [control.selectionStart, control.selectionEnd];
    }),
  ).toEqual([8, 8]);
  await status(session, 'Draft translated.');
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect(page.locator('#sel-input')).toHaveValue('alpha beta gamma');
});

test('translates and undoes only the selected part of a plaintext editor', async ({ packaged }) => {
  await packaged.configure({ selectionTranslation: true });
  const page = await openSource(packaged.context, packaged.source);
  await addPlaintextEditor(page);
  await packaged.grant(page);
  await selectPlaintext(page, 6, 15);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  const request = await requestFor(packaged);
  expect(request.draft).toBe('beautiful');
  expect(request.context).toEqual([]);
  request.finish('美丽');
  await expect(page.locator('#sel-text')).toHaveText('Hello 美丽 world');
  expect(
    await page.locator('#sel-text').evaluate((node) => {
      const selection = window.getSelection();
      return {
        collapsed: selection?.isCollapsed,
        offset: selection?.anchorOffset,
        anchorIsText: selection?.anchorNode === node.firstChild,
      };
    }),
  ).toEqual({ collapsed: true, offset: 8, anchorIsText: true });
  await status(session, 'Draft translated.');
  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect(page.locator('#sel-text')).toHaveText('Hello beautiful world');
});

test('keeps whole-field translation when selection translation is off', async ({ packaged }) => {
  await packaged.configure({ selectionTranslation: false });
  const page = await openSource(packaged.context, packaged.source);
  const field = page.locator('#first');
  await field.fill('Hello wonderful world');
  await packaged.grant(page);
  await selectTextControl(page, 'first', 6, 15);
  await packaged.command();
  const request = await requestFor(packaged);
  expect(request.draft).toBe('Hello wonderful world');
  request.finish('Bonjour le monde');
  await expect(field).toHaveValue('Bonjour le monde');
});

test('falls back to the whole field when selection translation is on but nothing is selected', async ({
  packaged,
}) => {
  await packaged.configure({ selectionTranslation: true });
  const page = await openSource(packaged.context, packaged.source);
  const field = page.locator('#first');
  await field.fill('Hello wonderful world');
  await packaged.grant(page);
  await field.focus();
  await packaged.command();
  const request = await requestFor(packaged);
  expect(request.draft).toBe('Hello wonderful world');
  request.finish('Bonjour le monde');
  await expect(field).toHaveValue('Bonjour le monde');
});

test('previews and confirms only the selected part', async ({ packaged }) => {
  await packaged.configure({ selectionTranslation: true, mode: 'preview-before-replace' });
  const page = await openSource(packaged.context, packaged.source);
  const field = page.locator('#first');
  await field.fill('Hello wonderful world');
  await packaged.grant(page);
  await selectTextControl(page, 'first', 6, 15);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  const request = await requestFor(packaged);
  expect(request.draft).toBe('wonderful');
  request.finish('美好');
  await status(session, 'Review translation');
  await expect(field).toHaveValue('Hello wonderful world');
  await focusButton(page, session, 'Replace draft');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('Hello 美好 world');
  await expect(field).toBeFocused();
});

test('invalidates a pending selection result after the selected range changes', async ({
  packaged,
}) => {
  await packaged.configure({ selectionTranslation: true });
  const page = await openSource(packaged.context, packaged.source);
  const field = page.locator('#first');
  await field.fill('Hello wonderful world');
  await packaged.grant(page);
  await selectTextControl(page, 'first', 6, 15);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  const request = await requestFor(packaged);
  await selectTextControl(page, 'first', 0, 5);
  request.finish('美好');
  await status(session, 'The field changed or is no longer available. Use Translate to try again.');
  await expect(field).toHaveValue('Hello wonderful world');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('refuses Preview confirmation after the selected range changes', async ({ packaged }) => {
  await packaged.configure({ selectionTranslation: true, mode: 'preview-before-replace' });
  const page = await openSource(packaged.context, packaged.source);
  const field = page.locator('#first');
  await field.fill('Hello wonderful world');
  await packaged.grant(page);
  await selectTextControl(page, 'first', 6, 15);
  const session = await packaged.context.newCDPSession(page);
  await packaged.command();
  const request = await requestFor(packaged);
  request.finish('美好');
  await status(session, 'Review translation');
  await selectTextControl(page, 'first', 0, 5);
  await focusButton(page, session, 'Replace draft');
  await page.keyboard.press('Enter');
  await status(session, 'The field changed or is no longer available. Use Translate to try again.');
  await expect(field).toHaveValue('Hello wonderful world');
});
