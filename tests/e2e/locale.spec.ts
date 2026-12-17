import { expect } from '@playwright/test';
import type { Browser, browser } from 'wxt/browser';

import { test } from './extension-fixture';

declare const chrome: Pick<typeof browser, 'runtime' | 'storage'>;

const settingsKey = 'chatdraft.settings';

test('recovers saved settings automatically after the worker disconnects', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.addInitScript(() => {
    const connect = chrome.runtime.connect.bind(chrome.runtime);
    const state = window as Window & { __settingsConnectionCount?: number };
    state.__settingsConnectionCount = 0;
    chrome.runtime.connect = (
      destination?: string | Browser.runtime.ConnectInfo,
      info?: Browser.runtime.ConnectInfo,
    ) => {
      const port =
        typeof destination === 'string' ? connect(destination, info) : connect(destination);
      state.__settingsConnectionCount = (state.__settingsConnectionCount ?? 0) + 1;
      window.addEventListener('test-disconnect-settings', () => port.postMessage({ version: 0 }), {
        once: true,
      });
      return port;
    };
  });
  await options.goto(extension.origin + '/options.html');
  const choice = options.getByRole('combobox', { name: 'Display language' });
  await expect(choice).toBeEnabled();
  await choice.selectOption('zh-CN');
  await expect(options.locator('#settings-toast')).toHaveText('语言设置已保存。');

  await options.evaluate(() => window.dispatchEvent(new Event('test-disconnect-settings')));
  const localizedChoice = options.getByRole('combobox', { name: '显示语言' });
  await expect
    .poll(() =>
      options.evaluate(
        () =>
          (window as Window & { __settingsConnectionCount?: number }).__settingsConnectionCount ??
          0,
      ),
    )
    .toBeGreaterThan(1);
  await expect(localizedChoice).toBeEnabled();
  await expect(localizedChoice).toHaveValue('zh-CN');
  await expect(options.locator('#settings-toast')).toHaveText('语言设置已保存。');
});

test('uses English on first open, switches both pages and persists after restart', async ({
  extension,
}, testInfo) => {
  const options = await extension.context.newPage();
  const popup = await extension.context.newPage();
  await Promise.all([
    options.goto(extension.origin + '/options.html'),
    popup.goto(extension.origin + '/popup.html'),
  ]);
  await options.bringToFront();
  expect(await options.evaluate(() => navigator.language)).toBe('zh-CN');
  await expect(options.locator('html')).toHaveAttribute('lang', 'en');
  await expect(popup.locator('html')).toHaveAttribute('lang', 'en');

  const englishChoice = options.getByRole('combobox', { name: 'Display language' });
  await expect(englishChoice).toBeEnabled();
  await expect(englishChoice).toHaveValue('en');
  await expect(popup.getByRole('button', { name: 'Open settings' })).toBeVisible();

  await options.setViewportSize({ width: 320, height: 420 });
  await popup.setViewportSize({ width: 320, height: 220 });
  await options.keyboard.press('Tab');
  await expect(
    options.getByRole('link', { name: 'Open GitHub repository in a new tab' }),
  ).toBeFocused();
  await englishChoice.focus();
  await expect(englishChoice).toBeFocused();
  await options.screenshot({ path: testInfo.outputPath('options-en.png') });
  await popup.screenshot({ path: testInfo.outputPath('popup-en.png') });

  await englishChoice.selectOption('zh-CN');
  const chineseChoice = options.getByRole('combobox', { name: '显示语言' });
  await expect(chineseChoice).toHaveValue('zh-CN');
  await expect(chineseChoice).toBeFocused();
  await expect(options.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(options).toHaveTitle('ChatDraft Translator · 设置');
  await expect(popup.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(popup.getByRole('button', { name: '打开设置' })).toBeVisible();
  await expect(options.locator('#settings-toast')).toHaveText('语言设置已保存。');
  await options.screenshot({ path: testInfo.outputPath('options-zh-CN.png') });
  await popup.screenshot({ path: testInfo.outputPath('popup-zh-CN.png') });

  const restarted = await extension.restart();
  const reopened = await restarted.newPage();
  await reopened.goto(extension.origin + '/options.html');
  await expect(reopened.getByRole('combobox', { name: '显示语言' })).toHaveValue('zh-CN');
  await expect(reopened.locator('html')).toHaveAttribute('lang', 'zh-CN');
});

test('normalizes a missing Universal Mode preference on the next verified write', async ({
  extension,
}) => {
  const worker = extension.context.serviceWorkers()[0];
  if (!worker) throw new Error('Expected the installed settings worker.');
  const prior = { schemaVersion: 1, revision: 7, preferences: { uiLocale: 'zh-CN' } };
  await worker.evaluate(({ key, record }) => chrome.storage.local.set({ [key]: record }), {
    key: settingsKey,
    record: prior,
  });

  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  const choice = options.getByRole('combobox', { name: '显示语言' });
  await expect(choice).toHaveValue('zh-CN');
  const readStorage = () =>
    worker.evaluate(async (key) => (await chrome.storage.local.get(key))[key], settingsKey);
  await expect(readStorage()).resolves.toEqual(prior);

  await choice.selectOption('en');
  await expect(options.locator('#settings-toast')).toHaveText('Language saved.');
  await expect(readStorage()).resolves.toEqual({
    schemaVersion: 12,
    revision: 8,
    preferences: {
      uiLocale: 'en',
      universalMode: false,
      targetLanguage: null,
      mode: 'instant-replace',
      styleId: 'natural',
      customStyles: [],
      contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
      discordEnabled: false,
      instagramEnabled: false,
      selectionTranslation: false,
      experimentalContextEnabled: false,
      replySuggestionsEnabled: false,
      replySuggestionMode: 'choose-candidates',
      telegramEnabled: false,
      xEnabled: false,
      redditEnabled: false,
      tiktokEnabled: false,
      facebookEnabled: false,
      whatsappEnabled: false,
      youtubeEnabled: false,
      threadsEnabled: false,
      emojiFinderEnabled: false,
    },
    providers: [],
    defaultProviderId: null,
    providerDisclosures: {},
  });
});

test('keeps an unsupported stored record and offers localized recovery guidance', async ({
  extension,
}, testInfo) => {
  const worker = extension.context.serviceWorkers()[0];
  if (!worker) throw new Error('Expected the installed settings worker.');
  const record = { schemaVersion: 77, revision: 9, syntheticMarker: 'preserve' };
  await worker.evaluate(
    async (value) => chrome.storage.local.set({ 'chatdraft.settings': value }),
    record,
  );

  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 320, height: 420 });
  await options.goto(extension.origin + '/options.html');
  await expect(options.locator('#settings-error')).toHaveText(
    'Saved settings could not be read. Your settings were kept.',
  );
  await expect(options.getByRole('combobox', { name: 'Display language' })).toBeDisabled();
  await options.getByRole('button', { name: 'Reload settings' }).click();
  await expect(options.locator('#settings-error')).toHaveText(
    'Saved settings could not be read. Your settings were kept.',
  );
  await expect(
    worker.evaluate(
      async () => (await chrome.storage.local.get('chatdraft.settings'))['chatdraft.settings'],
    ),
  ).resolves.toEqual(record);
  await options.screenshot({ path: testInfo.outputPath('options-recovery-en.png') });
});

test('persists the selection translation switch in Settings', async ({ extension }) => {
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  const toggle = options.getByRole('switch', { name: 'Translate selection' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await expect(toggle).toBeChecked();
  await options.reload();
  await expect(options.getByRole('switch', { name: 'Translate selection' })).toBeChecked();

  const worker = extension.context.serviceWorkers()[0];
  if (!worker) throw new Error('Expected the installed settings worker.');
  await expect(
    worker.evaluate(
      async () => (await chrome.storage.local.get('chatdraft.settings'))['chatdraft.settings'],
    ),
  ).resolves.toMatchObject({ preferences: { selectionTranslation: true } });
});
