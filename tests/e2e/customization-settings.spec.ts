import type { browser } from 'wxt/browser';

import { expect } from '@playwright/test';

import { test as packagedTest } from '../fixtures/translation-runtime/packaged';
import { test } from './extension-fixture';
import { selectDisplayLanguage } from './settings-helpers';

declare const chrome: Pick<typeof browser, 'storage'>;

test('manages named custom styles and saves style selection in both locales', async ({
  extension,
}, info) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 320, height: 900 });
  await options.goto(extension.origin + '/options.html');
  const styleGroup = options.getByRole('group', { name: 'Translation style' });
  const save = options.getByRole('button', { name: 'Save style' });
  await expect(options.locator('#style-option-natural')).toHaveAttribute('aria-pressed', 'true');
  await expect(save).toBeDisabled();
  await expect(styleGroup.getByRole('button')).toHaveText([
    'Natural',
    'Casual',
    'Friendly',
    'Playful',
    'Professional',
    'Literal',
    'Custom',
  ]);

  await options.locator('#style-option-custom').click();
  await expect(options.getByText('No saved custom styles yet.')).toBeVisible();
  await options.locator('#custom-style-create').click();
  const dialog = options.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#custom-style-name').fill('Polite');
  await dialog.locator('#custom-style-guidance').fill('Use a short greeting.');
  await expect(dialog.getByText('21 / 1,024 bytes')).toBeVisible();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
  const polite = options.locator('.custom-style-item').filter({ hasText: 'Polite' });
  await expect(polite.locator('input[type="radio"]')).toBeChecked();
  await expect(options.locator('#style-note')).toHaveText(
    'Custom instructions apply during translation.',
  );
  await expect(save).toBeDisabled();

  await options.locator('#custom-style-create').click();
  await dialog.locator('#custom-style-name').fill('Work');
  await dialog.locator('#custom-style-guidance').fill('Be concise at work.');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
  const work = options.locator('.custom-style-item').filter({ hasText: 'Work' });
  await expect(work.locator('input[type="radio"]')).toBeChecked();

  await polite.getByRole('button', { name: 'Edit' }).click();
  await expect(dialog.locator('#custom-style-name')).toHaveValue('Polite');
  await dialog.locator('#custom-style-name').fill('kind');
  await dialog.locator('#custom-style-guidance').fill('Use a kind greeting.');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
  const kind = options.locator('.custom-style-item').filter({ hasText: 'kind' });
  await expect(kind).toBeVisible();

  await kind.locator('input[type="radio"]').check();
  await save.click();
  await expect(options.locator('#settings-toast')).toHaveText('Style saved.');
  await kind.getByRole('button', { name: 'Delete' }).click();
  await expect(dialog).toContainText(
    'Delete this custom style? It is selected, so your style will switch back to Natural.',
  );
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(options.locator('#style-option-natural')).toHaveAttribute('aria-pressed', 'true');
  await expect(kind).toHaveCount(0);
  await options.locator('#style-option-custom').click();
  await expect(work).toBeVisible();
  const stored = await options.evaluate(async () => {
    const result = await chrome.storage.local.get('chatdraft.settings');
    return (
      result['chatdraft.settings'] as {
        preferences: { styleId: string; customStyles: { name: string }[] };
      }
    ).preferences;
  });
  expect(stored.styleId).toBe('natural');
  expect(stored.customStyles.map(({ name }) => name)).toEqual(['Work']);
  const section = options.getByRole('region', { name: 'Translation style' });
  await section.screenshot({ path: info.outputPath('custom-styles-en.png') });

  await selectDisplayLanguage(options, 'zh-CN');
  await options.reload();
  await options.locator('#style-option-custom').click();
  await expect(options.locator('#custom-style-create')).toHaveText('新建自定义风格');
  await expect(options.locator('.custom-style-item')).toContainText('Work');
  expect(await options.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    320,
  );
});

test('selects saved custom styles from the popup without exposing guidance', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  await options.locator('#style-option-custom').click();
  await options.locator('#custom-style-create').click();
  const dialog = options.getByRole('dialog');
  await dialog.locator('#custom-style-name').fill('Gentle');
  await dialog.locator('#custom-style-guidance').fill('Keep a gentle tone.');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();

  const popup = await extension.context.newPage();
  await popup.goto(extension.origin + '/popup.html');
  await popup.locator('#popup-style-option-custom').click();
  await expect(popup.locator('#popup-custom-style option')).toHaveText(['Gentle']);
  const popupText = await popup.locator('main').textContent();
  expect(popupText).not.toContain('Keep a gentle tone.');
  await popup.reload();
  await expect(popup.locator('#popup-style-option-custom')).toHaveAttribute('aria-pressed', 'true');
  await expect(popup.locator('#popup-custom-style')).toHaveValue(/./u);
});

packagedTest(
  'uses the saved style for the next task with draft-only egress',
  async ({ packaged }) => {
    await packaged.configure();
    const worker = packaged.context
      .serviceWorkers()
      .find((entry) => entry.url().endsWith('/background.js'));
    if (!worker) throw new Error('Expected a packaged extension worker.');
    const options = await packaged.context.newPage();
    await options.goto(new URL('options.html', worker.url()).href);
    const save = options.getByRole('button', { name: 'Save style' });
    await options.locator('#style-option-custom').click();
    await options.locator('#custom-style-create').click();
    const dialog = options.getByRole('dialog');
    await dialog.locator('#custom-style-name').fill('Meticulous');
    await dialog.locator('#custom-style-guidance').fill('Use meticulous wording.');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(save).toBeDisabled();

    const source = await packaged.context.newPage();
    await source.goto(packaged.source);
    const field = source.locator('#first');
    await field.focus();
    await packaged.grant(source);
    await packaged.command();
    await expect.poll(() => packaged.requests.length).toBe(1);

    const first = packaged.requests[0];
    if (!first) throw new Error('The fixture did not receive the first request.');
    expect(first.authorized).toBe(true);
    expect(first.customGuidance).toBe('Use meticulous wording.');
    expect(first.draft).toBe('Draft A 🙂');
    expect(first.context).toEqual([]);
    first.chunk('Initial ');
    await expect(field).toHaveValue('Draft A 🙂');

    await options.locator('#style-option-friendly').click();
    await save.click();
    await expect(save).toBeDisabled();
    expect(first.aborted).toBe(false);
    first.finish('translation');
    await expect(field).toHaveValue('Initial translation');
    await source.bringToFront();
    await field.focus();
    await packaged.command();
    await expect.poll(() => packaged.requests.length).toBe(2);
    const next = packaged.requests[1];
    if (!next) throw new Error('The fixture did not receive the next request.');
    expect(next.authorized).toBe(true);
    expect(next.system).toContain('warm, encouraging voice');
    expect(next.customGuidance).toBeNull();
    expect(next.context).toEqual([]);
    next.finish('Next translation');
    await expect(field).toHaveValue('Next translation');
    await expect(source.locator('body')).toHaveAttribute('data-submissions', '0');
  },
);
