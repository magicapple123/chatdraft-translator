import { expect } from '@playwright/test';
import type { browser } from 'wxt/browser';

import { test } from './extension-fixture';
import { addProvider, openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

declare const chrome: Pick<typeof browser, 'permissions' | 'runtime' | 'storage'>;

const fixtureKey = 'synthetic-fixture-key-for-redaction';
const localBase = 'http://127.0.0.1:12345';

test('saves explicit opt-in, target and mode independently of locale and restart', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  const target = options.getByLabel('Target language');
  const mode = options.getByLabel('Translation mode');
  await expect(target).toHaveValue('');
  await expect(mode).toHaveValue('instant-replace');
  await target.selectOption('ja');
  await expect(target).toHaveValue('ja');
  await mode.selectOption('preview-before-replace');
  await expect(mode).toHaveValue('preview-before-replace');
  await openSettingsCategory(options, 'sites');
  const toggle = options.getByRole('switch', { name: 'Universal Mode' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await selectDisplayLanguage(options, 'zh-CN');
  await expect(options.getByLabel('目标语言')).toHaveValue('ja');
  await expect(options.getByLabel('翻译模式')).toHaveValue('preview-before-replace');

  const context = await extension.restart();
  const reopened = await context.newPage();
  await reopened.goto(extension.origin + '/options.html');
  await expect(reopened.getByLabel('目标语言')).toHaveValue('ja');
  await expect(reopened.getByRole('combobox', { name: '显示语言' })).toHaveValue('zh-CN');
  await openSettingsCategory(reopened, 'sites');
  await expect(reopened.getByRole('switch', { name: '通用模式' })).toBeChecked();
  await reopened.getByRole('switch', { name: '通用模式' }).click();
  await expect(reopened.getByRole('switch', { name: '通用模式' })).not.toBeChecked();
  await expect(reopened.locator('#settings-toast')).toHaveText('更改已保存。');
  await reopened.reload();
  await expect(reopened.getByLabel('目标语言')).toHaveValue('ja');
  await openSettingsCategory(reopened, 'sites');
  await expect(reopened.getByRole('switch', { name: '通用模式' })).not.toBeChecked();
});

test('edits multiple Providers and redacts keys on Options and Popup', async ({ extension }) => {
  const options = await extension.context.newPage();
  const popup = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  await popup.goto(extension.origin + '/popup.html');
  await options.bringToFront();
  await addProvider(options, 'Loopback', localBase);
  await addProvider(options, 'HTTPS backup', 'https://provider.example.test/api');
  const local = options.getByRole('listitem', { name: 'Loopback' });
  const backup = options.getByRole('listitem', { name: 'HTTPS backup' });
  await expect(local.getByText(localBase + '/v1/chat/completions')).toBeVisible();
  await local.getByRole('button', { name: 'Set as default' }).click();
  await expect(local.getByText('Default service', { exact: true })).toBeVisible();
  await local.getByRole('button', { name: 'Manage services' }).click();
  const dialog = options.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(options.getByLabel('API key', { exact: true })).toHaveValue('');
  await options.getByLabel('Model', { exact: true }).fill('model-v2');
  await dialog.getByRole('button', { name: 'Save Provider' }).click();
  await expect(dialog).toBeHidden();
  await expect(local.getByText('model-v2', { exact: true })).toBeVisible();

  for (const [page, expectEndpoint] of [
    [options, true],
    [popup, false],
  ] as const) {
    const reply = await page.evaluate(
      () =>
        new Promise<unknown>((resolve) => {
          const port = chrome.runtime.connect({ name: 'chatdraft.settings' });
          port.onMessage.addListener((message: unknown) => {
            resolve(message);
            port.disconnect();
          });
          port.postMessage({ version: 1, requestId: 'verify-redacted-view', kind: 'settings.get' });
        }),
    );
    const serialized = JSON.stringify(reply);
    expect(serialized).not.toContain(fixtureKey);
    expect(serialized).not.toContain('"apiKey"');
    expect(serialized.includes(localBase)).toBe(expectEndpoint);
  }

  await local.getByRole('button', { name: 'Manage services' }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(dialog.getByText('Remove this Provider and its saved API key?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove Provider' }).click();
  await expect(dialog).toBeHidden();
  await expect(local).toHaveCount(0);
  await expect(backup.getByRole('button', { name: 'Set as default' })).toBeVisible();
  await expect(
    options.getByText('Choose a default Provider to use for translation.'),
  ).toBeVisible();
  await options.reload();
  await openSettingsCategory(options, 'providers');
  await expect(options.getByRole('listitem', { name: 'HTTPS backup' })).toBeVisible();
  await expect(options.getByRole('listitem', { name: 'Loopback' })).toHaveCount(0);
});

test('shows the exact destination and data types and fits long text in both locales', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 960, height: 850 });
  await options.goto(extension.origin + '/options.html');
  await openSettingsCategory(options, 'providers');
  await expect(options.getByText('Add a Provider using your own API key.')).toBeVisible();
  await options.screenshot({ path: info.outputPath('settings-empty-en.png') });
  await options.getByRole('button', { name: 'Add Provider' }).click();
  const dialog = options.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await options.getByLabel('Name', { exact: true }).fill('Provider ' + 'A'.repeat(85));
  await options.getByLabel('Model', { exact: true }).fill('Model-' + 'x'.repeat(120));
  await options.getByLabel('API key', { exact: true }).fill(fixtureKey);
  await options.getByLabel('API base URL').fill('http://provider.example.test');
  await options.getByRole('button', { name: 'Save Provider' }).click();
  await expect(options.getByRole('alert')).toContainText('local HTTP loopback address');
  await options.setViewportSize({ width: 320, height: 750 });
  await options.screenshot({ path: info.outputPath('settings-invalid-en.png'), fullPage: true });
  const baseUrl = 'https://provider.example.test/' + 'long-path-segment-'.repeat(12);
  await options.getByLabel('API base URL').fill(baseUrl);
  await expect(options.getByText(baseUrl + '/chat/completions')).toBeVisible();
  const disclosure = options.getByText(/your draft, selected style/);
  await expect(disclosure).toBeVisible();
  await expect(disclosure).toContainText('any selected chat context');
  await expect(disclosure).toContainText('Universal Mode omits chat context.');
  await options.getByRole('button', { name: 'Save Provider' }).click();
  await expect(dialog).toBeHidden();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await openSettingsCategory(options, 'sites');
  const placement = await options
    .getByRole('switch', { name: 'Universal Mode' })
    .evaluate((input) => {
      const control = input.getBoundingClientRect();
      const row = input.closest('.row')?.getBoundingClientRect();
      return (
        row !== undefined &&
        row.right - control.right <= 2 &&
        control.top > row.top &&
        control.bottom < row.bottom
      );
    });
  expect(placement).toBe(true);
  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'providers');
  await expect(options.getByRole('heading', { name: '模型服务', level: 1 })).toBeVisible();
  const fits = await options.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(fits).toBe(true);
  await options.screenshot({
    path: info.outputPath('settings-populated-zh-CN.png'),
    fullPage: true,
  });
});

test('discloses a specific endpoint and preserves denial on the trusted setup surface', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 360, height: 760 });
  await options.goto(extension.origin + '/options.html');
  await addProvider(options, 'Local fixture', localBase + '/compatible');
  const provider = options.getByRole('listitem', { name: 'Local fixture' });
  await provider.getByRole('button', { name: 'Set as default' }).click();
  await expect(provider.getByText(localBase + '/compatible/chat/completions')).toBeVisible();
  await expect(provider.getByText(/Universal Mode omits chat context/)).toBeVisible();
  await expect(provider.getByText(/including custom guidance/)).toBeVisible();
  const allow = provider.getByRole('button', { name: 'Allow this destination' });
  await expect(allow).toBeEnabled();

  // Simulate a refusal in headless CI. Native consent is verified in installed browsers.
  await options.evaluate(() => {
    Object.defineProperty(chrome.permissions, 'request', {
      value({ origins }: { origins: string[] }) {
        document.documentElement.dataset['requestedOrigin'] = origins.join(',');
        return Promise.resolve(false);
      },
    });
  });
  await allow.dispatchEvent('click');
  await expect(options.locator('html')).not.toHaveAttribute('data-requested-origin', /./u);
  await allow.click();
  await expect(options.locator('html')).toHaveAttribute(
    'data-requested-origin',
    'http://127.0.0.1/*',
  );
  await expect(provider.getByRole('status')).toContainText('Browser access was declined.');
  const worker = extension.context.serviceWorkers()[0];
  if (!worker) throw new Error('Expected the installed settings worker');
  const expected = await worker.evaluate(async () => {
    const settings = (await chrome.storage.local.get('chatdraft.settings'))['chatdraft.settings'];
    const disclosures =
      settings && typeof settings === 'object' && 'providerDisclosures' in settings
        ? settings.providerDisclosures
        : undefined;
    return { disclosures, grants: await chrome.permissions.getAll() };
  });
  expect(expected.disclosures).toEqual({});
  expect(expected.grants.origins ?? []).toEqual([]);
  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'providers');
  await expect(provider.getByRole('button', { name: '允许向此地址发送' })).toBeEnabled();
  await options.screenshot({
    path: info.outputPath('provider-access-denied-zh-CN.png'),
    fullPage: true,
  });
});
