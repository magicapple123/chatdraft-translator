import { expect } from '@playwright/test';

import { test as packagedTest } from '../fixtures/translation-runtime/packaged';
import { test } from './extension-fixture';
import { openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

test('shows site access and keeps conversation context off by default', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 360, height: 900 });
  await options.goto(extension.origin + '/options.html');

  await openSettingsCategory(options, 'sites');
  const sites = options.locator('#settings-panel-sites');
  await expect(options.getByRole('switch', { name: 'Universal Mode' })).toBeChecked();
  await expect(options.locator('#site-note')).toHaveText(
    'Universal Mode excludes context and sensitive fields.',
  );
  await options.getByRole('switch', { name: 'Universal Mode' }).click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await expect(sites.getByRole('switch', { name: 'Discord' })).not.toBeChecked();
  await expect(sites.getByText('Discord', { exact: true })).toBeVisible();
  await expect(sites.getByRole('switch', { name: 'Instagram' })).not.toBeChecked();
  await expect(sites.getByText('Instagram', { exact: true })).toBeVisible();
  await expect(sites.getByText('Translate drafts in Instagram direct messages.')).toBeVisible();
  await expect(sites.locator('.sites-settings .row').nth(0).locator('svg')).toBeVisible();
  await expect(sites.locator('.sites-settings .row').nth(1).locator('svg')).toBeVisible();
  await expect(sites.locator('.site-mark[data-site="discord"]')).toBeVisible();
  await expect(sites.locator('.site-mark[data-site="instagram"]')).toBeVisible();
  await expect(options.locator('#site-note')).toHaveText(
    'Enable at least one site option to use translation.',
  );
  await sites.screenshot({ path: info.outputPath('supported-sites-en.png') });

  await openSettingsCategory(options, 'experiments');
  const context = options.getByRole('region', { name: 'Conversation context' });
  await expect(context.getByText('Experimental', { exact: true })).toBeVisible();
  const description = context.locator('#context-description');
  expect(await description.textContent()).not.toContain('Discord');
  expect(await description.textContent()).not.toContain('Instagram');
  const support = context.getByRole('img', {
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
  const toggle = context.getByRole('switch', { name: 'Include recent messages' });
  const count = context.getByLabel('Recent messages', { exact: true });
  const tokens = context.getByLabel('Token limit', { exact: true });
  const save = context.getByRole('button', { name: 'Save limits' });
  await expect(toggle).not.toBeChecked();
  await expect(count).toBeDisabled();
  await expect(tokens).toBeDisabled();
  await expect(save).toBeDisabled();

  await toggle.click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await expect(toggle).toBeChecked();
  await expect(count).toBeEnabled();
  await expect(tokens).toBeEnabled();
  await expect(options.locator('#context-status')).toHaveText(
    'Site access is off. Your context preferences are retained.',
  );
  await options.locator('#context-site-link').click();
  await expect(options.getByRole('heading', { name: 'Sites & permissions' })).toBeVisible();
  await expect(options.getByRole('switch', { name: 'Discord' })).toBeFocused();
  await openSettingsCategory(options, 'experiments');
  await expect(count).toBeEnabled();
  await expect(toggle).toBeChecked();
  const experimentsNav = options.locator('nav [data-settings-category="experiments"]');
  await expect(experimentsNav).not.toHaveClass(/pending/u);
  await count.fill('51');
  await tokens.fill('4001');
  await expect(count).toHaveAttribute('aria-invalid', 'true');
  await expect(tokens).toHaveAttribute('aria-invalid', 'true');
  await expect(save).toBeDisabled();
  await expect(experimentsNav).toHaveClass(/pending/u);
  await count.fill('4');
  await tokens.fill('700');
  await save.click();
  await expect(options.locator('#settings-toast')).toHaveText('Limits saved.');
  await expect(save).toBeDisabled();
  await expect(experimentsNav).not.toHaveClass(/pending/u);
  await context.screenshot({ path: info.outputPath('experimental-context-en.png') });

  await options.reload();
  await openSettingsCategory(options, 'experiments');
  await expect(options.getByRole('switch', { name: 'Include recent messages' })).toBeChecked();
  await expect(options.getByLabel('Recent messages', { exact: true })).toHaveValue('4');
  await expect(options.getByLabel('Token limit', { exact: true })).toHaveValue('700');

  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'sites');
  const localizedSites = options.locator('#settings-panel-sites');
  await expect(localizedSites.getByRole('switch', { name: 'Discord' })).toBeVisible();
  await expect(localizedSites.getByText('Discord', { exact: true })).toBeVisible();
  await expect(options.locator('#site-note')).toHaveText(
    '请至少开启一个站点或通用模式以使用翻译。',
  );
  await openSettingsCategory(options, 'experiments');
  const localizedContext = options.getByRole('region', { name: '对话上下文' });
  await expect(localizedContext.getByText('实验性', { exact: true })).toBeVisible();
  await expect(localizedContext.locator('#context-description')).not.toContainText('Discord');
  await expect(localizedContext.locator('#context-description')).not.toContainText('Instagram');
  await expect(
    localizedContext.getByRole('img', {
      name: '支持的站点：Discord、Instagram、Telegram、X、Reddit、TikTok、Facebook、WhatsApp、YouTube、Threads',
    }),
  ).toBeVisible();
  await expect(localizedContext.locator('.site-mark[data-site="discord"]')).toHaveAttribute(
    'title',
    'Discord · 服务器频道',
  );
  await expect(localizedContext.getByRole('switch', { name: '参考最近消息' })).toBeChecked();
  await expect(options.getByLabel('最近消息数', { exact: true })).toHaveValue('4');
  await expect(options.getByLabel('Token 上限', { exact: true })).toHaveValue('700');
  await localizedContext.screenshot({ path: info.outputPath('experimental-context-zh-CN.png') });
  expect(await options.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    360,
  );
});

packagedTest(
  'links Discord access, conversation status, and site permissions across grants and revocations',
  async ({ packaged }) => {
    await packaged.configure({
      enabled: false,
      discordEnabled: false,
      experimentalContextEnabled: true,
      contextMessageCount: 5,
      target: 'ja',
    });
    await packaged.setDiscordGrant(true);
    const worker = packaged.context
      .serviceWorkers()
      .find((entry) => entry.url().startsWith('chrome-extension://'));
    if (!worker) throw new Error('Expected the installed settings worker.');
    const options = await packaged.context.newPage();
    await options.goto(new URL('options.html', worker.url()).href);
    await openSettingsCategory(options, 'sites');
    const discordSwitch = options.getByRole('switch', { name: 'Discord' });
    await expect(discordSwitch).not.toBeChecked();
    await expect(options.locator('#discord-description')).toHaveText(
      'Translate drafts in Discord server channels.',
    );
    await expect(options.locator('#site-note')).toHaveText(
      'Enable at least one site option to use translation.',
    );
    await discordSwitch.click();
    await expect(discordSwitch).toBeChecked();
    await expect(options.locator('#discord-description')).toContainText(
      'Server channels, DMs and threads. Full drafts include up to 5 messages within about 2000 tokens.',
    );
    await expect(options.locator('#site-note')).toHaveText(
      'Available only in Discord server channels.',
    );

    await openSettingsCategory(options, 'experiments');
    await expect(options.locator('#context-status')).toHaveText(
      'Full drafts include up to 5 messages within about 2000 tokens.',
    );
    await expect(options.locator('#context-site-link')).toBeHidden();
    await packaged.setDiscordGrant(false);
    await expect(options.locator('#context-status')).toHaveText(
      'Restore browser access to translate in Discord.',
    );
    await expect(options.locator('#context-site-link')).toBeVisible();
    await options.locator('#context-site-link').click();
    await expect(options.getByRole('switch', { name: 'Discord' })).toBeFocused();
    await expect(options.locator('#discord-description')).toHaveText(
      'Restore browser access to translate in Discord.',
    );
    await expect(options.locator('#discord-restore')).toBeVisible();
    await expect(options.locator('#site-note')).toHaveText(
      'Restore browser access to translate in Discord.',
    );
  },
);

packagedTest(
  'toggles Instagram access with its own grant and keeps its draft-only site copy',
  async ({ packaged }) => {
    await packaged.configure({ enabled: false, instagramEnabled: false, target: 'ja' });
    await packaged.setInstagramGrant(true);
    const worker = packaged.context
      .serviceWorkers()
      .find((entry) => entry.url().startsWith('chrome-extension://'));
    if (!worker) throw new Error('Expected the installed settings worker.');
    const options = await packaged.context.newPage();
    await options.goto(new URL('options.html', worker.url()).href);
    await openSettingsCategory(options, 'sites');
    const instagramSwitch = options.getByRole('switch', { name: 'Instagram' });
    await expect(instagramSwitch).not.toBeChecked();
    await expect(options.locator('#instagram-description')).toHaveText(
      'Translate drafts in Instagram direct messages.',
    );
    await instagramSwitch.click();
    await expect(instagramSwitch).toBeChecked();
    await expect(options.locator('#instagram-description')).toHaveText(
      'Direct messages only. Only the draft is sent, without recent messages.',
    );
    await expect(options.locator('#site-note')).toHaveText(
      'Available only in Instagram direct messages.',
    );
    await packaged.setInstagramGrant(false);
    await expect(options.locator('#instagram-description')).toHaveText(
      'Restore browser access to translate in Instagram.',
    );
    await expect(options.locator('#instagram-restore')).toBeVisible();
    await expect(options.locator('#site-note')).toHaveText(
      'Restore browser access to translate in Instagram.',
    );
    await expect(instagramSwitch).toBeChecked();
  },
);

packagedTest(
  'activates conversation context for Instagram access and targets its permission row',
  async ({ packaged }) => {
    await packaged.configure({
      enabled: false,
      instagramEnabled: true,
      experimentalContextEnabled: true,
      contextMessageCount: 4,
      target: 'ja',
    });
    await packaged.setInstagramGrant(true);
    const worker = packaged.context
      .serviceWorkers()
      .find((entry) => entry.url().startsWith('chrome-extension://'));
    if (!worker) throw new Error('Expected the installed settings worker.');
    const options = await packaged.context.newPage();
    await options.goto(new URL('options.html', worker.url()).href);
    await openSettingsCategory(options, 'sites');
    await expect(options.locator('#instagram-description')).toHaveText(
      'Direct messages only. Full drafts include up to 4 messages within about 2000 tokens.',
    );
    await expect(options.locator('#discord-description')).toHaveText(
      'Translate drafts in Discord server channels.',
    );
    await openSettingsCategory(options, 'experiments');
    await expect(options.locator('#context-status')).toHaveText(
      'Full drafts include up to 4 messages within about 2000 tokens.',
    );
    await expect(options.locator('#context-site-link')).toBeHidden();
    await packaged.setInstagramGrant(false);
    await expect(options.locator('#context-status')).toHaveText(
      'Restore browser access to translate in Instagram.',
    );
    await expect(options.locator('#context-site-link')).toBeVisible();
    await options.locator('#context-site-link').click();
    await expect(options.getByRole('switch', { name: 'Instagram' })).toBeFocused();
    await expect(options.locator('#instagram-description')).toHaveText(
      'Restore browser access to translate in Instagram.',
    );
    await expect(options.locator('#instagram-restore')).toBeVisible();
  },
);
