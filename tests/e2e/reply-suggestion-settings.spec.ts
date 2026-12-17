import { expect } from '@playwright/test';

import { test as packagedTest } from '../fixtures/translation-runtime/packaged';
import { test } from './extension-fixture';
import { openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

test('keeps reply suggestions off and disabled until conversation context is available', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 360, height: 900 });
  await options.goto(extension.origin + '/options.html');
  await openSettingsCategory(options, 'experiments');

  const section = options.getByRole('region', { name: 'Reply suggestions' });
  await expect(section).toBeVisible();
  await expect(section.getByText('Experimental', { exact: true })).toBeVisible();
  const description = section.locator('#reply-suggestions-description');
  expect(await description.textContent()).not.toContain('Discord');
  expect(await description.textContent()).not.toContain('Instagram');
  const support = section.getByRole('img', {
    name: 'Supported sites: Discord, Instagram, Telegram, X, Reddit, TikTok, Facebook, WhatsApp, YouTube, Threads',
  });
  await expect(support).toBeVisible();
  await expect(support.locator('.site-mark[data-site="discord"]')).toHaveAttribute(
    'title',
    'Discord · Server channels',
  );
  await expect(support.locator('.site-mark[data-site="instagram"]')).toHaveAttribute(
    'title',
    'Instagram · Direct messages',
  );
  const toggle = section.getByRole('switch', { name: 'Enable reply suggestions' });
  const mode = section.getByLabel('Presentation', { exact: true });
  const unavailable = section.locator('#reply-suggestions-unavailable');
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeDisabled();
  await expect(mode).toHaveValue('choose-candidates');
  await expect(mode).toBeDisabled();
  await expect(unavailable).toHaveText(
    'Turn on conversation context first, with an enabled, authorized Discord or Instagram site and non-zero message and token limits.',
  );
  await expect(section.locator('#reply-suggestion-mode-description')).toHaveText(
    'Lists three suggestions; click one to replace the request. Press the shortcut again for a fresh set.',
  );
  await expect(section.locator('.note.divide')).toHaveText(
    'Works only on enabled, authorized Discord and Instagram pages with conversation context on. Nothing is ever sent.',
  );
  await section.screenshot({ path: info.outputPath('reply-suggestions-blocked-en.png') });
  expect(await options.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );

  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'experiments');
  const zh = options.getByRole('region', { name: '回复建议' });
  await expect(zh.getByText('实验性', { exact: true })).toBeVisible();
  const zhDescription = zh.locator('#reply-suggestions-description');
  await expect(zhDescription).not.toContainText('Discord');
  await expect(zhDescription).not.toContainText('Instagram');
  const zhSupport = zh.getByRole('img', {
    name: '支持的站点：Discord、Instagram、Telegram、X、Reddit、TikTok、Facebook、WhatsApp、YouTube、Threads',
  });
  await expect(zhSupport).toBeVisible();
  await expect(zhSupport.locator('.site-mark[data-site="discord"]')).toHaveAttribute(
    'title',
    'Discord · 服务器频道',
  );
  await expect(zhSupport.locator('.site-mark[data-site="instagram"]')).toHaveAttribute(
    'title',
    'Instagram · 私信',
  );
  await expect(zh.getByRole('switch', { name: '启用回复建议' })).toBeDisabled();
  await expect(zh.locator('#reply-suggestions-unavailable')).toHaveText(
    '请先在“对话上下文”中开启参考，并启用、授权 Discord 或 Instagram，且消息数和 Token 上限大于 0。',
  );
  await expect(zh.getByLabel('呈现方式', { exact: true })).toHaveValue('choose-candidates');
  await zh.screenshot({ path: info.outputPath('reply-suggestions-blocked-zh-CN.png') });
  expect(await options.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );
});

packagedTest(
  'enables, switches presentation, persists and localizes reply suggestions once context is active',
  async ({ packaged }, info) => {
    await packaged.configure({
      enabled: false,
      discordEnabled: true,
      experimentalContextEnabled: true,
      contextMessageCount: 3,
    });
    await packaged.setDiscordGrant(true);
    const worker = packaged.context
      .serviceWorkers()
      .find((entry) => entry.url().startsWith('chrome-extension://'));
    if (!worker) throw new Error('Expected the installed settings worker.');
    const options = await packaged.context.newPage();
    await options.setViewportSize({ width: 360, height: 900 });
    await options.goto(new URL('options.html', worker.url()).href);
    await openSettingsCategory(options, 'experiments');

    const section = options.getByRole('region', { name: 'Reply suggestions' });
    const toggle = section.getByRole('switch', { name: 'Enable reply suggestions' });
    const mode = section.getByLabel('Presentation', { exact: true });
    await expect(toggle).toBeEnabled();
    await expect(toggle).not.toBeChecked();
    await expect(mode).toBeDisabled();
    await expect(section.locator('#reply-suggestions-unavailable')).toHaveCount(0);

    await toggle.click();
    await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
    await expect(toggle).toBeChecked();
    await expect(mode).toBeEnabled();
    await expect(mode).toHaveValue('choose-candidates');
    await mode.selectOption('direct-replace');
    await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
    await expect(mode).toHaveValue('direct-replace');
    await expect(section.locator('#reply-suggestion-mode-description')).toHaveText(
      'Replaces the request immediately; press the shortcut again without editing to rephrase it.',
    );
    const saved = await options.evaluate(async () => {
      const browser = (
        globalThis as unknown as {
          chrome: { storage: { local: { get(key: string): Promise<Record<string, unknown>> } } };
        }
      ).chrome;
      const stored = await browser.storage.local.get('chatdraft.settings');
      const record = stored['chatdraft.settings'] as {
        schemaVersion: number;
        preferences: { replySuggestionsEnabled: boolean; replySuggestionMode: string };
      };
      return {
        schemaVersion: record.schemaVersion,
        enabled: record.preferences.replySuggestionsEnabled,
        mode: record.preferences.replySuggestionMode,
      };
    });
    expect(saved).toEqual({
      schemaVersion: 12,
      enabled: true,
      mode: 'direct-replace',
    });
    await section.screenshot({ path: info.outputPath('reply-suggestions-enabled-en.png') });

    await options.reload();
    await openSettingsCategory(options, 'experiments');
    const reloaded = options.getByRole('region', { name: 'Reply suggestions' });
    await expect(reloaded.getByRole('switch', { name: 'Enable reply suggestions' })).toBeChecked();
    await expect(reloaded.getByLabel('Presentation', { exact: true })).toHaveValue(
      'direct-replace',
    );

    await selectDisplayLanguage(options, 'zh-CN');
    await openSettingsCategory(options, 'experiments');
    const zh = options.getByRole('region', { name: '回复建议' });
    await expect(zh.getByText('实验性', { exact: true })).toBeVisible();
    await expect(zh.getByRole('switch', { name: '启用回复建议' })).toBeChecked();
    const zhMode = zh.getByLabel('呈现方式', { exact: true });
    await expect(zhMode).toHaveValue('direct-replace');
    await expect(zh.locator('#reply-suggestion-mode-description')).toHaveText(
      '生成后直接替换当前内容；未改动输入框时再次按快捷键可换种说法。',
    );
    await zhMode.selectOption('choose-candidates');
    await expect(options.locator('#settings-toast')).toHaveText('更改已保存。');
    await expect(zhMode).toHaveValue('choose-candidates');
    await zh.screenshot({ path: info.outputPath('reply-suggestions-zh-CN.png') });
    expect(await options.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  },
);
