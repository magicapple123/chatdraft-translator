import { expect, type CDPSession } from '@playwright/test';
import type { Browser, browser } from 'wxt/browser';

import { test } from './provider-server-fixture';
import { addProvider, openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

declare const chrome: Pick<typeof browser, 'tabs'>;
declare const fixtureCommand: (name: string, tab: Browser.tabs.Tab) => void;

async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find(({ name: value }) => value?.value === name);
}

test('sets and tests page shortcuts by keyboard in English and Simplified Chinese', async ({
  extension,
}, testInfo) => {
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  await openSettingsCategory(options, 'shortcuts');
  await options.locator('#manage-page-shortcuts').click();
  await expect(options.getByRole('dialog')).toBeVisible();
  const translate = options.getByRole('group', { name: 'Translate in a focused editor' });
  const setTranslate = translate.getByRole('button', { name: 'Set shortcut' });
  await setTranslate.focus();
  await options.keyboard.press('Enter');
  await expect(
    translate.getByText('Press Ctrl + Alt + Shift and one letter. Press Escape to cancel.'),
  ).toBeVisible();
  await expect(translate.locator('.provider-actions')).toBeFocused();
  await options.keyboard.press('Control+Alt+Shift+y');
  await expect(translate.getByText('Ctrl + Alt + Shift + Y')).toBeVisible();

  const testTranslate = translate.getByRole('button', { name: 'Test shortcut' });
  await expect(testTranslate).toBeEnabled();
  await testTranslate.focus();
  await options.keyboard.press('Enter');
  await expect(
    translate.getByText('Press the displayed chord to check that this setting recognizes it.'),
  ).toBeVisible();
  await options.keyboard.press('Control+Alt+Shift+y');
  await expect(translate.getByText('Shortcut recognized.')).toBeVisible();

  const undo = options.getByRole('group', { name: 'Undo in a focused editor' });
  const setUndo = undo.getByRole('button', { name: 'Set shortcut' });
  await expect(setUndo).toBeEnabled();
  await setUndo.focus();
  await options.keyboard.press('Enter');
  await expect(
    undo.getByText('Press Ctrl + Alt + Shift and one letter. Press Escape to cancel.'),
  ).toBeVisible();
  await expect(undo.locator('.provider-actions')).toBeFocused();
  await options.keyboard.press('Control+Alt+Shift+g');
  await expect(undo.getByText('Ctrl + Alt + Shift + G')).toBeVisible();

  await expect(setUndo).toBeEnabled();
  await setUndo.focus();
  await options.keyboard.press('Enter');
  await options.keyboard.press('Control+Alt+Shift+y');
  await expect(undo.getByText('Choose a different shortcut for Translate and Undo.')).toBeVisible();
  await expect(undo.getByText('Ctrl + Alt + Shift + G')).toBeVisible();

  await options.keyboard.press('Escape');
  await expect(options.getByRole('dialog')).toBeHidden();
  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'shortcuts');
  await options.locator('#manage-page-shortcuts').click();
  await expect(options.getByRole('dialog')).toBeVisible();
  const chineseTranslate = options.getByRole('group', { name: '在已聚焦的输入框中翻译' });
  const chineseUndo = options.getByRole('group', { name: '在已聚焦的输入框中撤销' });
  await expect(chineseTranslate.getByText('Ctrl + Alt + Shift + Y')).toBeVisible();
  await expect(chineseUndo.getByText('Ctrl + Alt + Shift + G')).toBeVisible();
  await chineseUndo.getByRole('button', { name: '测试快捷键' }).focus();
  await options.keyboard.press('Enter');
  await options.keyboard.press('Control+Alt+Shift+g');
  await expect(chineseUndo.getByText('已识别快捷键。')).toBeVisible();
  await chineseTranslate.getByRole('button', { name: '测试快捷键' }).focus();
  await options.keyboard.press('Enter');
  await expect(chineseTranslate.getByText('按下显示的组合键，检查设置是否能识别。')).toBeVisible();
  await expect(
    chineseTranslate.getByText('未收到快捷键事件。此组合键可能已被浏览器或操作系统占用。'),
  ).toBeVisible({ timeout: 4500 });
  await expect(
    options.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).resolves.toBe(true);
  await options.screenshot({
    path: testInfo.outputPath('page-shortcuts-zh-CN.png'),
    fullPage: true,
  });
});

test('routes page shortcuts on an explicitly armed synthetic editor without submitting', async ({
  loopbackExtension,
  providerServer,
}) => {
  const options = await loopbackExtension.context.newPage();
  await options.goto(loopbackExtension.origin + '/options.html');
  await options.getByLabel('Target language').selectOption('ja');
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await openSettingsCategory(options, 'sites');
  await options.getByRole('switch', { name: 'Universal Mode' }).click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');

  await addProvider(options, 'Local test service', providerServer.baseUrl, 'synthetic-e2e-key');
  const provider = options.getByRole('listitem', { name: 'Local test service' });
  await provider.getByRole('button', { name: 'Set as default' }).click();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await provider.getByRole('button', { name: 'Allow this destination' }).click();
  await expect(provider.getByRole('button', { name: 'Test connection' })).toBeVisible();
  await expect(provider.locator('.provider-access-allowed')).toHaveText('Allowed');
  await expect(provider.locator('.provider-access-allowed')).toHaveAttribute(
    'title',
    'Destination confirmed and browser access granted.',
  );

  await openSettingsCategory(options, 'shortcuts');
  await options.locator('#manage-page-shortcuts').click();
  await expect(options.getByRole('dialog')).toBeVisible();
  const translate = options.getByRole('group', { name: 'Translate in a focused editor' });
  await translate.getByRole('button', { name: 'Set shortcut' }).focus();
  await options.keyboard.press('Enter');
  await options.keyboard.press('Control+Alt+Shift+y');
  await expect(translate.getByText('Ctrl + Alt + Shift + Y')).toBeVisible();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');

  const undo = options.getByRole('group', { name: 'Undo in a focused editor' });
  await undo.getByRole('button', { name: 'Set shortcut' }).focus();
  await options.keyboard.press('Enter');
  await options.keyboard.press('Control+Alt+Shift+g');
  await expect(undo.getByText('Ctrl + Alt + Shift + G')).toBeVisible();
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await options.keyboard.press('Escape');
  await expect(options.getByRole('dialog')).toBeHidden();

  const editorPage = await loopbackExtension.context.newPage();
  await editorPage.goto(providerServer.editorUrl);
  const editor = editorPage.getByLabel('Message draft');
  const session = await editorPage.context().newCDPSession(editorPage);
  await editor.focus();
  await editor.fill('');

  const background = loopbackExtension.context
    .serviceWorkers()
    .find((worker) => worker.url() === loopbackExtension.origin + '/background.js');
  if (!background) throw new Error('Expected the extension service worker.');
  await expect.poll(() => background.evaluate(() => typeof fixtureCommand)).toBe('function');
  await background.evaluate(async (command) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) throw new Error('Expected the active synthetic editor tab.');
    fixtureCommand(command, tab);
  }, 'translate-draft');
  await expect(editorPage.locator('#message-draft + div')).toBeAttached();
  expect(providerServer.bodies).toHaveLength(0);
  await editor.fill('Original synthetic draft');
  await editor.focus();
  await editorPage.keyboard.press('Control+Alt+Shift+y');
  await expect.poll(() => providerServer.bodies.length).toBe(1);
  await expect(editor).toHaveValue('Connection confirmed.');

  await editorPage.keyboard.press('Control+Alt+Shift+g');
  await expect(editor).toHaveValue('Original synthetic draft');
  providerServer.setMode('unauthorized');
  await editorPage.keyboard.press('Control+Alt+Shift+y');
  await expect.poll(() => providerServer.bodies.length).toBe(2);
  await expect
    .poll(
      async () =>
        !!(await accessible(
          session,
          'The Provider rejected the API key. Check settings and try again.',
        )),
    )
    .toBe(true);
  await expect(editor).toHaveValue('Original synthetic draft');
  await expect(editorPage.locator('body')).toHaveAttribute('data-submissions', '0');
  providerServer.setMode('success');
  await editorPage.keyboard.press('Control+Alt+Shift+y');
  await expect.poll(() => providerServer.bodies.length).toBe(3);
  await expect(editor).toHaveValue('Connection confirmed.');
  await expect(editorPage.locator('body')).toHaveAttribute('data-submissions', '0');
  expect(JSON.parse(providerServer.bodies[0] ?? '{}')).toMatchObject({ stream: true });
  expect(JSON.parse(providerServer.bodies[1] ?? '{}')).toMatchObject({ stream: true });
});
