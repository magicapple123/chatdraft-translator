import type { browser } from 'wxt/browser';

import { expect, type Page } from '@playwright/test';

import { test } from './provider-server-fixture';
import { addProvider, selectDisplayLanguage } from './settings-helpers';

declare const chrome: Pick<typeof browser, 'storage'>;

async function expectPopupFits(page: Page): Promise<void> {
  const layout = await page.evaluate(() => {
    const root = document.getElementById('root');
    const panel = document.querySelector('.popup-panel');
    if (!root || !panel) throw new Error('Expected the popup root and panel.');
    return {
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      rootHeight: root.getBoundingClientRect().height,
      bodyHeight: document.body.getBoundingClientRect().height,
      panelHeight: panel.getBoundingClientRect().height,
    };
  });
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight);
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
  expect(layout.rootHeight).toBeLessThanOrEqual(layout.panelHeight);
  expect(layout.bodyHeight).toBeLessThanOrEqual(layout.panelHeight);
}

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
  expect(initialWidth).toBe(360);

  await popup.setViewportSize({ width: 360, height: 700 });
  const layout = await popup.evaluate(() => {
    const title = document.querySelector('h1');
    const button = document.querySelector('.popup-open-settings');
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

  expect(layout.bodyWidth).toBe(360);
  expect(layout.documentWidth).toBeLessThanOrEqual(360);
  expect(layout.titleLines).toBe(1);
  expect(layout.buttonOverflows).toBe(false);
  await popup.screenshot({ path: info.outputPath('popup-360.png') });
});

test('reads and saves popup preferences and routes to settings destinations', async ({
  loopbackExtension,
  providerServer,
}, info) => {
  const context = loopbackExtension.context;
  const options = await context.newPage();
  await options.goto(loopbackExtension.origin + '/options.html');
  await addProvider(options, 'Local test service', providerServer.baseUrl, 'synthetic-e2e-key');
  await options
    .getByRole('listitem', { name: 'Local test service' })
    .getByRole('button', { name: 'Set as default' })
    .click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');

  const popup = await context.newPage();
  await popup.setViewportSize({ width: 360, height: 600 });
  await popup.goto(loopbackExtension.origin + '/popup.html');
  await expect(popup.locator('#popup-provider-select')).toHaveValue(/./u);
  await expect(popup.locator('#popup-provider-select option:checked')).toContainText(
    'Local test service · fixture-model',
  );
  await expect(popup.locator('.popup-access')).toContainText('Not authorized');
  const popupText = await popup.locator('main').textContent();
  expect(popupText).not.toContain('synthetic-e2e-key');
  expect(popupText).not.toContain('Style instructions');

  await popup.locator('#popup-target-language').selectOption('ja');
  await popup.locator('#popup-style-option-friendly').click();
  await expect(popup.getByRole('button', { name: 'Save style' })).toBeVisible();
  await expectPopupFits(popup);
  await popup.locator('#popup-style-option-casual').click();
  await expect(popup.locator('#popup-style-option-friendly')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await popup.getByRole('button', { name: 'Discard changes' }).click();
  await expect(popup.locator('#popup-style-option-natural')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(popup.getByRole('button', { name: 'Save style' })).toHaveCount(0);
  await popup.locator('#popup-style-option-friendly').click();
  await popup.getByRole('button', { name: 'Save style' }).click();
  await expect(popup.locator('#popup-style-option-friendly')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(popup.getByRole('button', { name: 'Save style' })).toHaveCount(0);
  await expectPopupFits(popup);
  await popup.reload();
  await expect(popup.locator('#popup-target-language')).toHaveValue('ja');
  await expect(popup.locator('#popup-style-option-friendly')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const saved = await options.evaluate(async () => {
    const stored = await chrome.storage.local.get('chatdraft.settings');
    const record = stored['chatdraft.settings'] as {
      schemaVersion: number;
      preferences: { targetLanguage: string | null; styleId: string };
    };
    return { schemaVersion: record.schemaVersion, ...record.preferences };
  });
  expect(saved.schemaVersion).toBe(11);
  expect(saved.targetLanguage).toBe('ja');
  expect(saved.styleId).toBe('friendly');
  await popup.screenshot({ path: info.outputPath('popup-settings.png') });

  const providerPage = context.waitForEvent('page');
  await popup.locator('#popup-add-provider').click();
  const openedProviders = await providerPage;
  await openedProviders.waitForLoadState();
  expect(openedProviders.url()).toContain('options.html#providers');
  await expect(openedProviders.locator('#settings-panel-providers')).toBeVisible();
  await expect(openedProviders.locator('#add-provider')).toBeFocused();
  await openedProviders.close();

  await popup.locator('#popup-style-option-custom').click();
  await expect(popup.getByText('No saved custom styles yet.')).toBeVisible();
  const customPage = context.waitForEvent('page');
  await popup.getByRole('button', { name: 'New custom style' }).click();
  const openedCustom = await customPage;
  await openedCustom.waitForLoadState();
  expect(openedCustom.url()).toContain('options.html#custom-style');
  await expect(openedCustom.locator('#settings-panel-language')).toBeVisible();
  await expect(openedCustom.locator('#custom-style-create')).toBeVisible();
  await expect(openedCustom.locator('#custom-style-create')).toBeFocused();
  await options.close();
});

test('fits the Chinese popup with provider, preview and style actions without scrolling', async ({
  loopbackExtension,
  providerServer,
}, info) => {
  const context = loopbackExtension.context;
  const options = await context.newPage();
  await options.goto(loopbackExtension.origin + '/options.html');
  await addProvider(options, 'ds', providerServer.baseUrl, 'synthetic-e2e-key');
  await options
    .getByRole('listitem', { name: 'ds' })
    .getByRole('button', { name: 'Set as default' })
    .click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await selectDisplayLanguage(options, 'zh-CN');

  const popup = await context.newPage();
  await popup.setViewportSize({ width: 360, height: 600 });
  await popup.goto(loopbackExtension.origin + '/popup.html');
  await popup.locator('#popup-target-language').selectOption('en');
  await popup.locator('#popup-style-option-friendly').click();
  await expect(popup.getByRole('button', { name: '保存风格' })).toBeVisible();
  await expect(popup.locator('.popup-preview')).toBeVisible();
  await expectPopupFits(popup);
  await popup.screenshot({ path: info.outputPath('popup-zh-actions.png') });

  await popup.getByRole('button', { name: '保存风格' }).click();
  await expect(popup.getByRole('button', { name: '保存风格' })).toHaveCount(0);
  await expectPopupFits(popup);
  await popup.screenshot({ path: info.outputPath('popup-zh-saved.png') });

  await popup.locator('#popup-style-option-custom').click();
  await expect(popup.getByText('暂无已保存的自定义风格。')).toBeVisible();
  await expectPopupFits(popup);
  await popup.screenshot({ path: info.outputPath('popup-zh-custom.png') });
  await options.close();
});
