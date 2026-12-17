import { expect } from '@playwright/test';
import type { browser } from 'wxt/browser';

import { test as packagedTest } from '../fixtures/translation-runtime/packaged';
import { test } from './extension-fixture';
import { openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

declare const chrome: Pick<typeof browser, 'commands' | 'permissions'>;

test('guides the next missing setup step without granting access', async ({ extension }, info) => {
  const options = await extension.context.newPage();
  let providerRequests = 0;
  const baseUrl = 'http://127.0.0.1:12345';
  extension.context.on('request', (request) => {
    if (request.url().startsWith(baseUrl)) providerRequests += 1;
  });
  await options.setViewportSize({ width: 320, height: 700 });
  await options.goto(extension.origin + '/options.html');
  const guidance = options.getByRole('region', { name: 'Set up translation' });
  const firstStep = guidance.getByRole('button', { name: 'Go to target language' });
  await firstStep.focus();
  await options.keyboard.press('Enter');
  const target = options.getByLabel('Target language', { exact: true });
  await expect(target).toBeFocused();
  await expect(target).toHaveValue('');
  await options.screenshot({ path: info.outputPath('initial-setup-en.png') });
  await target.selectOption('ja');
  await expect(guidance.getByText('Add a Provider using your API key.')).toBeVisible();
  await guidance.getByRole('button', { name: 'Go to Providers' }).click();
  const add = options.getByRole('button', { name: 'Add Provider', exact: true });
  await expect(add).toBeFocused();
  await add.click();
  await options.getByLabel('Name', { exact: true }).fill('Local sample');
  await options.getByLabel('API base URL').fill(baseUrl);
  await options.getByLabel('Model', { exact: true }).fill('fixture-model');
  await options.getByLabel('API key', { exact: true }).fill('synthetic-local-key');
  await options.getByRole('button', { name: 'Save Provider' }).click();
  await expect(
    guidance.getByText('Select which saved Provider should handle translations.'),
  ).toBeVisible();
  await guidance.getByRole('button', { name: 'Go to Providers' }).click();
  await expect(options.getByRole('heading', { name: 'Providers', exact: true })).toBeFocused();
  const provider = options.getByRole('listitem', { name: 'Local sample' });
  await provider.getByRole('button', { name: 'Set as default' }).click();
  await guidance.getByRole('button', { name: 'Go to receiving address' }).click();
  await expect(provider).toBeFocused();
  await expect(provider.getByRole('button', { name: 'Allow this destination' })).toBeEnabled();
  expect(
    await options.evaluate(async () => (await chrome.permissions.getAll()).origins ?? []),
  ).toEqual([]);
  expect(providerRequests).toBe(0);

  await selectDisplayLanguage(options, 'zh-CN');
  await expect(options.getByRole('region', { name: '设置翻译' })).toContainText('请核对接收地址');
  await options.reload();
  await expect(options.getByRole('region', { name: '设置翻译' })).toBeVisible();
  await expect(options.getByLabel('目标语言')).toHaveValue('ja');
  await openSettingsCategory(options, 'sites');
  await expect(options.getByRole('switch', { name: '通用模式' })).toBeChecked();
  await openSettingsCategory(options, 'language');
  await options.screenshot({
    path: info.outputPath('destination-setup-zh-CN.png'),
    fullPage: true,
  });
});

test('refreshes localized shortcut assignments when the page regains focus', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.addInitScript(() => {
    const initial = chrome.commands.getAll.bind(chrome.commands);
    Object.defineProperty(chrome.commands, 'getAll', {
      value: async () => {
        switch (document.documentElement.dataset['fixtureCommands']) {
          case 'changed':
            return [
              { name: 'translate-draft', shortcut: 'Alt+Shift+7' },
              { name: 'suggest-reply', shortcut: 'Alt+Shift+8' },
              { name: 'find-emoji', shortcut: 'Alt+Shift+6' },
              { name: 'undo-translation', shortcut: '' },
            ];
          case 'unavailable':
            throw new Error('Test browser lookup failure');
          default:
            return initial();
        }
      },
    });
  });
  await options.goto(extension.origin + '/options.html');
  await openSettingsCategory(options, 'shortcuts');
  const shortcuts = options.locator('#settings-panel-shortcuts');
  const translate = shortcuts.locator('.shortcut-row').filter({ hasText: 'Translate draft' });
  const initial = await options.evaluate(
    async () =>
      (await chrome.commands.getAll()).find(({ name }) => name === 'translate-draft')?.shortcut,
  );
  await expect(translate).toContainText(initial || 'Unassigned');
  await expect(shortcuts.locator('.shortcut-address-row code')).toContainText(
    'extensions/shortcuts',
  );
  await options.evaluate(() => {
    document.documentElement.dataset['fixtureCommands'] = 'changed';
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(shortcuts.getByText('Alt+Shift+7')).toBeVisible();
  await expect(shortcuts.getByText('Alt+Shift+8')).toBeVisible();
  await expect(
    shortcuts.locator('.shortcut-browser-list').getByText('Unassigned', { exact: true }),
  ).toBeVisible();
  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'shortcuts');
  const chinese = options.locator('#settings-panel-shortcuts');
  await expect(
    chinese.locator('.shortcut-browser-list').getByText('未设置', { exact: true }),
  ).toBeVisible();
  await options.evaluate(() => {
    document.documentElement.dataset['fixtureCommands'] = 'unavailable';
    window.dispatchEvent(new Event('focus'));
  });
  await expect(chinese.getByText('暂时无法读取快捷键，请检查浏览器设置。')).toBeVisible();
});

packagedTest(
  'hides setup guidance when the selected target and destination are ready',
  async ({ packaged }) => {
    await packaged.configure({ locale: 'zh-CN' });
    const worker = packaged.context
      .serviceWorkers()
      .find((serviceWorker) => serviceWorker.url().startsWith('chrome-extension://'));
    if (!worker) throw new Error('Expected the installed settings worker.');
    const options = await packaged.context.newPage();
    await options.goto(new URL('options.html', worker.url()).href);
    await expect(options.getByRole('region', { name: '设置翻译' })).toHaveCount(0);
    await openSettingsCategory(options, 'providers');
    await expect(options.getByText('已授权', { exact: true })).toBeVisible();
    await expect(options.getByTitle('已确认接收地址，浏览器访问权限已授予。')).toBeVisible();
    expect(packaged.requestCount()).toBe(0);
  },
);
