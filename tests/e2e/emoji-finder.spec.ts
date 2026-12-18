import { expect, type CDPSession, type Page } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find((node) => node.name?.value === name);
}

async function waitForText(session: CDPSession, name: string) {
  await expect.poll(async () => !!(await accessible(session, name))).toBe(true);
}

async function waitForGone(session: CDPSession, name: string) {
  await expect.poll(async () => !(await accessible(session, name))).toBe(true);
}

async function clickControl(page: Page, session: CDPSession, name: string) {
  const node = await accessible(session, name);
  if (!node?.backendDOMNodeId || node.role?.value !== 'button') {
    throw new Error('Missing accessible button: ' + name);
  }
  const { model } = await session.send('DOM.getBoxModel', { backendNodeId: node.backendDOMNodeId });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || right === undefined || top === undefined || bottom === undefined) {
    throw new Error('Missing control bounds.');
  }
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
}

const INPUT_LABEL = 'Describe the emoji you want, e.g. “smile”';
const COMPANION = 'Find emoji from a description';

async function openSource(
  packaged: {
    context: { newPage(): Promise<Page> };
    source: string;
  },
  value: string,
  caret: number,
) {
  const page = await packaged.context.newPage();
  await page.goto(packaged.source);
  await page.evaluate(() => {
    document.body.dataset.hostileEnter = '1';
  });
  const field = page.locator('#first');
  await field.fill(value);
  await field.focus();
  await page.evaluate((offset) => {
    const element = document.querySelector('#first') as HTMLTextAreaElement | null;
    if (!element) throw new Error('Missing fixture field');
    element.setSelectionRange(offset, offset);
  }, caret);
  return { page, field };
}

test('finds emoji from the description only, inserts at the caret and undoes once', async ({
  packaged,
}, info) => {
  await packaged.configure({ emojiFinderEnabled: true });
  const { page, field } = await openSource(packaged, 'Hello world', 5);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('find-emoji');
  await waitForText(session, INPUT_LABEL);

  await page.keyboard.type('warm smile');
  await page.keyboard.press('Enter');
  // The fixture page mirrors a chat site's document-capture Enter-to-send handler.
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing provider request');
  expect(request.kind).toBe('emoji');
  expect(request.emoji?.description).toBe('warm smile');
  expect(request.draft).toBe('');
  expect(request.context).toEqual([]);
  expect(request.system).not.toContain('Hello');
  await waitForText(session, 'Matching emoji…');

  request.finish(
    JSON.stringify({
      candidates: [
        { emoji: '😊', label: 'Warm smile' },
        { emoji: '🙂', label: 'Slight smile' },
      ],
    }),
  );
  await waitForText(session, 'Insert 😊 Warm smile');
  await page.screenshot({ path: info.outputPath('emoji-finder-results.png'), caret: 'initial' });
  await clickControl(page, session, 'Insert 😊 Warm smile');

  await expect(field).toHaveValue('Hello 😊 world');
  await waitForText(session, 'Inserted 😊. Your draft is still unsent.');
  await page.screenshot({ path: info.outputPath('emoji-finder-inserted.png'), caret: 'initial' });
  await expect.poll(async () => !!(await accessible(session, INPUT_LABEL))).toBe(false);

  await clickControl(page, session, 'Undo');
  await expect(field).toHaveValue('Hello world');
  await waitForText(session, 'Original draft restored.');
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('companion button opens the panel and Escape returns focus without changing the draft', async ({
  packaged,
}) => {
  await packaged.configure({ emojiFinderEnabled: true });
  const { page, field } = await openSource(packaged, 'Draft stays', 5);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('find-emoji');
  await waitForText(session, INPUT_LABEL);
  await page.keyboard.press('Escape');
  await waitForGone(session, INPUT_LABEL);
  await expect(field).toBeFocused();
  await waitForText(session, COMPANION);

  await clickControl(page, session, COMPANION);
  await waitForText(session, INPUT_LABEL);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  const textbox = nodes.find(
    (node) => node.role?.value === 'textbox' && node.name?.value === INPUT_LABEL,
  );
  const focused = textbox?.properties?.find((item) => item.name === 'focused')?.value?.value;
  expect(focused).toBe(true);

  await page.keyboard.press('Enter');
  await waitForText(session, 'Enter what you want to express, e.g. “smile”.');
  expect(packaged.requestCount()).toBe(0);

  await page.keyboard.type('no such emoji');
  await page.keyboard.press('Enter');
  await expect.poll(() => packaged.requests.length).toBe(1);
  packaged.requests[0]?.finish('{"candidates":[]}');
  await waitForText(
    session,
    'No emoji matched “no such emoji”. Try a more specific description; your draft is unchanged.',
  );
  await expect(field).toHaveValue('Draft stays');

  await page.keyboard.press('Escape');
  await waitForGone(session, INPUT_LABEL);
  await expect(field).toBeFocused();
  await waitForText(session, COMPANION);
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});
