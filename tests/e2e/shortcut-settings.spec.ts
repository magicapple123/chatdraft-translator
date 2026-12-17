import { expect } from '@playwright/test';

import { test } from './extension-fixture';
import { openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

test('shows read-only browser shortcuts with inline testing in English and Simplified Chinese', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 900, height: 900 });
  await options.goto(extension.origin + '/options.html');
  await openSettingsCategory(options, 'shortcuts');
  const edge = await options.evaluate(() => {
    const nav = navigator as Navigator & {
      readonly userAgentData?: { readonly brands?: readonly { brand: string }[] };
    };
    return (
      nav.userAgent.includes('Edg/') ||
      (nav.userAgentData?.brands ?? []).some((brand) => brand.brand === 'Microsoft Edge')
    );
  });
  const browserName = edge ? 'Microsoft Edge' : 'Google Chrome';
  const scheme = edge ? 'edge' : 'chrome';
  await expect(options.getByRole('heading', { name: 'Browser shortcuts' })).toBeVisible();
  await expect(options.locator('#manage-page-shortcuts')).toHaveCount(0);
  await expect(options.getByText('Page shortcuts', { exact: true })).toHaveCount(0);
  await expect(options.getByText(`Browser shortcuts are managed by ${browserName}.`)).toBeVisible();
  await expect(options.locator('#open-browser-shortcuts')).toHaveText(
    `Open ${edge ? 'Edge' : 'Chrome'} shortcut settings`,
  );
  await expect(options.locator('.shortcut-address-row code')).toHaveText(
    `${scheme}://extensions/shortcuts`,
  );

  const translate = options.getByRole('group', { name: 'Translate draft' });
  const replySuggestion = options.getByRole('group', { name: 'Suggest a reply' });
  const emoji = options.getByRole('group', { name: 'Find emoji' });
  const undo = options.getByRole('group', { name: 'Undo translation' });
  await expect(translate.locator('.shortcut-chord')).toHaveAttribute('aria-label', 'Ctrl+Shift+9');
  await expect(replySuggestion.locator('.shortcut-chord')).toHaveAttribute(
    'aria-label',
    'Ctrl+Shift+7',
  );
  await expect(emoji.locator('.shortcut-chord')).toHaveAttribute('aria-label', 'Ctrl+Shift+6');
  await expect(undo.locator('.shortcut-chord')).toHaveAttribute('aria-label', 'Ctrl+Shift+8');
  const rows = options.locator('.shortcut-browser-list > *');
  await expect(rows.nth(0)).toHaveAttribute('role', 'group');
  await expect(rows.nth(1)).toContainText('Suggest a reply');
  await expect(rows.nth(2)).toContainText('Find emoji');
  await expect(rows.nth(3)).toContainText('Undo translation');
  await expect(options.locator('.shortcut-note').first()).toContainText(
    'Actual translation, reply suggestions, or undo still depends on the current page and input field.',
  );

  const testButton = translate.getByRole('button', { name: 'Test', exact: true });
  await testButton.click();
  await expect(
    translate.getByText(
      'Press the displayed shortcut to test · Waiting for Ctrl+Shift+9… (3 seconds)',
    ),
  ).toBeVisible();
  await expect(translate.getByRole('button', { name: 'Cancel test' })).toBeVisible();
  await expect(undo.getByRole('button', { name: 'Test', exact: true })).toBeDisabled();
  await expect(replySuggestion.getByRole('button', { name: 'Test', exact: true })).toBeDisabled();
  await translate.getByRole('button', { name: 'Cancel test' }).click();
  await expect(translate.getByRole('button', { name: 'Test', exact: true })).toBeEnabled();
  await expect(undo.getByRole('button', { name: 'Test', exact: true })).toBeEnabled();
  await expect(replySuggestion.getByRole('button', { name: 'Test', exact: true })).toBeEnabled();

  await testButton.click();
  await expect(
    translate.getByText(
      'No shortcut event received. The combination may be used by the system, browser, or another extension, or may not take effect.',
    ),
  ).toBeVisible({ timeout: 5000 });

  await options.getByRole('button', { name: 'Copy address' }).click();
  await expect(options.locator('.shortcut-copy-status')).toHaveText('Copied');

  const openedPage = options
    .context()
    .waitForEvent('page', { timeout: 2500 })
    .catch(() => null);
  await options.locator('#open-browser-shortcuts').click();
  const opened = await openedPage;
  if (opened) {
    expect(opened.url()).toContain(`${scheme}://extensions/shortcuts`);
    await opened.close();
  } else {
    await expect(options.locator('.shortcut-open-error')).toBeVisible();
  }
  await options.screenshot({ path: info.outputPath('browser-shortcuts-en.png'), fullPage: true });

  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'shortcuts');
  await expect(options.getByRole('heading', { name: '浏览器快捷键' })).toBeVisible();
  const chineseTranslate = options.getByRole('group', { name: '翻译草稿' });
  await expect(options.getByRole('group', { name: '生成回复建议' })).toBeVisible();
  await expect(chineseTranslate.getByRole('button', { name: '测试', exact: true })).toBeVisible();
  await chineseTranslate.getByRole('button', { name: '测试', exact: true }).click();
  await expect(
    chineseTranslate.getByText('请按下显示的快捷键进行测试 · 等待 Ctrl+Shift+9…（3 秒）'),
  ).toBeVisible();
  await options.keyboard.press('Escape');
  await expect(chineseTranslate.getByRole('button', { name: '测试', exact: true })).toBeEnabled();
  expect(await options.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  );
  await options.screenshot({
    path: info.outputPath('browser-shortcuts-zh-CN.png'),
    fullPage: true,
  });
});
