import { expect } from '@playwright/test';

import { test } from './extension-fixture';

test('keeps the toolbar popup readable when its initial viewport is narrow', async ({
  extension,
}, info) => {
  const popup = await extension.context.newPage();
  await popup.setViewportSize({ width: 126, height: 420 });
  await popup.goto(extension.origin + '/popup.html');
  await expect(popup.getByRole('heading', { name: 'ChatDraft Translator' })).toBeVisible();

  const initialWidth = await popup
    .locator('body')
    .evaluate((body) => body.getBoundingClientRect().width);
  expect(initialWidth).toBe(320);

  await popup.setViewportSize({ width: 320, height: 420 });
  const layout = await popup.evaluate(() => {
    const title = document.querySelector('h1');
    const button = document.querySelector('button');
    if (!title || !button) throw new Error('Expected the popup title and settings button.');

    const titleRange = document.createRange();
    titleRange.selectNodeContents(title);
    return {
      bodyWidth: document.body.getBoundingClientRect().width,
      documentWidth: document.documentElement.scrollWidth,
      titleLines: titleRange.getClientRects().length,
      buttonOverflows: button.scrollWidth > button.clientWidth,
    };
  });

  expect(layout.bodyWidth).toBe(320);
  expect(layout.documentWidth).toBe(320);
  expect(layout.titleLines).toBe(1);
  expect(layout.buttonOverflows).toBe(false);
  await popup.screenshot({ path: info.outputPath('popup-320.png') });
});
