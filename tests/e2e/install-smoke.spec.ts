import { readFile } from 'node:fs/promises';

import { expect } from '@playwright/test';

import { test } from './extension-fixture';

declare const chrome: { runtime: { getManifest(): { name: string; version: string } } };

test('installs the package, boots its worker, and serves both extension pages', async ({
  extension,
}, testInfo) => {
  const browser = extension.context.browser();
  if (!browser) throw new Error('Expected a persistent browser context.');
  const cdp = await browser.newBrowserCDPSession();
  let product: string;
  try {
    ({ product } = await cdp.send('Browser.getVersion'));
  } finally {
    await cdp.detach();
  }
  testInfo.annotations.push({ type: 'browser product', description: product });
  if (process.env.CHATDRAFT_TEST_BRANDED === '1') {
    expect(product).toMatch(testInfo.project.name === 'edge-mv3' ? /^Edg\//u : /^Chrome\//u);
  }
  const worker = extension.context
    .serviceWorkers()
    .find((candidate) => candidate.url().endsWith('/background.js'));
  if (!worker) throw new Error('Expected the installed extension worker.');
  const manifest = await worker.evaluate(() => chrome.runtime.getManifest());
  const packageJson = JSON.parse(await readFile('package.json', 'utf8')) as { version: string };
  expect(manifest.name).toBe('ChatDraft Translator');
  expect(manifest.version).toBe(packageJson.version);

  const errors: string[] = [];
  const options = await extension.context.newPage();
  options.on('pageerror', (error) => errors.push(error.message));
  await options.goto(extension.origin + '/options.html');
  await expect(options.locator('#settings-page-title')).toHaveText('Language & translation');
  await expect(options.locator('nav button')).toHaveCount(5);

  const popup = await extension.context.newPage();
  popup.on('pageerror', (error) => errors.push(error.message));
  await popup.goto(extension.origin + '/popup.html');
  await expect(popup.getByRole('heading', { name: 'ChatDraft Translator' })).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Open settings' })).toBeVisible();
  await options.close();
  const openedOptions = extension.context.waitForEvent('page');
  await popup.getByRole('button', { name: 'Open settings' }).click();
  const opened = await openedOptions;
  await expect(opened).toHaveURL(/options\.html$/u);
  await expect(opened.locator('#settings-page-title')).toHaveText('Language & translation');
  expect(errors).toEqual([]);
});
