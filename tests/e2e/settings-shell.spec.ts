import { expect } from '@playwright/test';
import type { Browser, browser } from 'wxt/browser';

import { test } from './extension-fixture';
import { openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

declare const chrome: Pick<typeof browser, 'permissions' | 'runtime' | 'storage'>;

test('switches the five categories, links the style preview, and preserves an unsaved draft', async ({
  extension,
}) => {
  const externalRequests: string[] = [];
  extension.context.on('request', (request) => {
    if (/^https?:/u.test(request.url())) externalRequests.push(request.url());
  });
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  const languageNav = options.locator('nav [data-settings-category="language"]');
  await expect(options.locator('nav button')).toHaveText([
    'Language & translation',
    'Sites & permissions',
    'Model service',
    'Shortcuts',
    'Experiments',
  ]);
  await expect(languageNav).toHaveAttribute('aria-pressed', 'true');
  await expect(options.locator('#settings-page-title')).toHaveText('Language & translation');
  await expect(options.locator('[id^="settings-panel-"]:not([hidden])')).toHaveCount(1);
  await expect(options.locator('#style-preview-output')).toBeHidden();

  await expect(options.locator('#selection-description')).toHaveText(
    'The entire draft is translated even when text is selected.',
  );
  await options.getByRole('switch', { name: 'Translate selection' }).click();
  await expect(options.locator('#selection-description')).toHaveText(
    'Selections are translated without context. Otherwise the entire draft is translated.',
  );
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await expect(options.locator('#translation-mode-description')).toHaveText(
    'Replace the text when ready. Never send automatically.',
  );
  await options.getByLabel('Translation mode').selectOption('preview-before-replace');
  await expect(options.locator('#translation-mode-description')).toHaveText(
    'Review the translation before replacing the text.',
  );
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');

  await options.getByLabel('Target language').selectOption('ja');
  await expect(options.locator('#style-preview-output')).toHaveText('また明日話そう！');
  await options.locator('#style-option-playful').click();
  await expect(options.locator('#style-preview-output')).toHaveText('続きは明日のお楽しみ！');
  await expect(languageNav).toHaveClass(/pending/u);
  await expect(options.getByRole('button', { name: 'Discard changes' })).toBeVisible();
  await expect(options.getByRole('button', { name: 'Save style' })).toBeEnabled();

  await options.locator('nav [data-settings-category="sites"]').click();
  await expect(options.locator('#settings-page-title')).toHaveText('Sites & permissions');
  await expect(options.locator('#settings-panel-language')).toBeHidden();
  await languageNav.click();
  await expect(options.locator('#style-preview-output')).toHaveText('続きは明日のお楽しみ！');
  await expect(languageNav).toHaveClass(/pending/u);

  await selectDisplayLanguage(options, 'zh-CN');
  await expect(options.locator('#settings-page-title')).toHaveText('语言与翻译');
  await expect(options.locator('#style-preview-output')).toHaveText('続きは明日のお楽しみ！');
  await expect(languageNav).toHaveAccessibleName(/有未保存的更改/u);
  await expect(options.getByRole('button', { name: '撤销更改' })).toBeVisible();
  await expect(options.getByRole('button', { name: '保存风格' })).toBeEnabled();

  await options.getByLabel('目标语言').selectOption('fr');
  await expect(options.locator('#style-preview-output')).toHaveText('La suite demain !');
  await expect(languageNav).toHaveClass(/pending/u);
  await options.getByRole('button', { name: '撤销更改' }).click();
  await expect(options.locator('#style-option-natural')).toHaveAttribute('aria-pressed', 'true');
  await expect(languageNav).not.toHaveClass(/pending/u);
  await expect(options.getByRole('button', { name: '保存风格' })).toBeDisabled();
  expect(externalRequests).toEqual([]);

  await options.locator('#style-option-playful').click();
  await options.getByRole('button', { name: '保存风格' }).click();
  await expect(options.locator('#settings-toast')).toHaveText('风格已保存。');
  await expect(languageNav).not.toHaveClass(/pending/u);
  await options.reload();
  await expect(options.locator('#style-option-playful')).toHaveAttribute('aria-pressed', 'true');
  await expect(options.locator('#style-preview-output')).toHaveText('La suite demain !');
});

test('keeps the style draft when a save conflicts and succeeds on retry', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 1440, height: 900 });
  await options.addInitScript(() => {
    const connect = chrome.runtime.connect.bind(chrome.runtime);
    chrome.runtime.connect = (
      destination?: string | Browser.runtime.ConnectInfo,
      info?: Browser.runtime.ConnectInfo,
    ) => {
      const port =
        typeof destination === 'string' ? connect(destination, info) : connect(destination);
      const name = typeof destination === 'string' ? destination : destination?.name;
      if (name === 'chatdraft.settings') {
        const send = port.postMessage.bind(port);
        port.postMessage = (message: unknown) => {
          const force = (window as Window & { __forceSettingsConflict?: boolean })
            .__forceSettingsConflict;
          const candidate = message as { kind?: string } | null;
          if (force && candidate?.kind === 'settings.update') {
            send({ ...candidate, expectedRevision: 0 });
          } else {
            send(message);
          }
        };
      }
      return port;
    };
  });
  await options.goto(extension.origin + '/options.html');
  await options.getByLabel('Target language').selectOption('en');
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await options.locator('#style-option-playful').click();
  await options.evaluate(() => {
    (window as Window & { __forceSettingsConflict?: boolean }).__forceSettingsConflict = true;
  });
  await options.getByRole('button', { name: 'Save style' }).click();
  await expect(options.locator('#settings-error')).toHaveText(
    'Settings changed. Review the current values and try again.',
  );
  await expect(options.locator('#style-option-playful')).toHaveAttribute('aria-pressed', 'true');
  await expect(options.locator('nav [data-settings-category="language"]')).toHaveClass(/pending/u);
  await options.evaluate(() => window.scrollTo(0, 0));
  await options.screenshot({ path: info.outputPath('settings-conflict.png') });
  await expect(options.getByRole('button', { name: 'Save style' })).toBeEnabled();
  await expect(options.getByRole('button', { name: 'Discard changes' })).toBeVisible();

  const worker = extension.context.serviceWorkers()[0];
  if (!worker) throw new Error('Expected the installed settings worker.');
  const beforeRetry = await worker.evaluate(async () => {
    const record = (await chrome.storage.local.get('chatdraft.settings'))['chatdraft.settings'];
    return record && typeof record === 'object'
      ? (record as { preferences?: { styleId?: string } })
      : undefined;
  });
  expect(beforeRetry?.preferences?.styleId).toBe('natural');

  await options.evaluate(() => {
    (window as Window & { __forceSettingsConflict?: boolean }).__forceSettingsConflict = false;
  });
  await options.getByRole('button', { name: 'Save style' }).click();
  await expect(options.locator('#settings-toast')).toHaveText('Style saved.');
  await expect(options.locator('#settings-error')).toHaveCount(0);
  await expect(options.locator('nav [data-settings-category="language"]')).not.toHaveClass(
    /pending/u,
  );
  const afterRetry = await worker.evaluate(async () => {
    const record = (await chrome.storage.local.get('chatdraft.settings'))['chatdraft.settings'];
    return record && typeof record === 'object'
      ? (record as { preferences?: { styleId?: string } })
      : undefined;
  });
  expect(afterRetry?.preferences?.styleId).toBe('playful');
});

test('requests Discord permission from the switch and reports denial without saving access', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 1440, height: 900 });
  await options.goto(extension.origin + '/options.html');
  await options.evaluate(() => {
    Object.defineProperty(chrome.permissions, 'request', {
      value({ origins }: { origins: string[] }) {
        document.documentElement.dataset['discordRequested'] = origins.join(',');
        return Promise.resolve(false);
      },
    });
  });
  await openSettingsCategory(options, 'sites');
  const toggle = options.getByRole('switch', { name: 'Discord' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(options.locator('html')).toHaveAttribute(
    'data-discord-requested',
    'https://discord.com/*',
  );
  await expect(toggle).not.toBeChecked();
  await expect(
    options.getByText('Browser access was not granted. You can try again.'),
  ).toBeVisible();
  await expect(options.locator('#settings-toast')).toHaveText('');
  await options.screenshot({ path: info.outputPath('discord-access-denied.png') });
  await options.reload();
  await expect(options.getByLabel('Target language')).toHaveValue('');
  await openSettingsCategory(options, 'sites');
  await expect(options.getByRole('switch', { name: 'Discord' })).not.toBeChecked();
});

test('requests Instagram permission from its switch and reports denial without saving access', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 1440, height: 900 });
  await options.goto(extension.origin + '/options.html');
  await options.evaluate(() => {
    Object.defineProperty(chrome.permissions, 'request', {
      value({ origins }: { origins: string[] }) {
        document.documentElement.dataset['instagramRequested'] = origins.join(',');
        return Promise.resolve(false);
      },
    });
  });
  await openSettingsCategory(options, 'sites');
  const toggle = options.getByRole('switch', { name: 'Instagram' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(options.locator('html')).toHaveAttribute(
    'data-instagram-requested',
    'https://www.instagram.com/*',
  );
  await expect(toggle).not.toBeChecked();
  await expect(options.locator('#instagram-access-feedback')).toHaveText(
    'Browser access was not granted. You can try again.',
  );
  await expect(options.locator('#settings-toast')).toHaveText('');
  await options.reload();
  await openSettingsCategory(options, 'sites');
  await expect(options.getByRole('switch', { name: 'Instagram' })).not.toBeChecked();
  await expect(options.locator('#instagram-description')).toHaveText(
    'Translate drafts in Instagram direct messages.',
  );
});
