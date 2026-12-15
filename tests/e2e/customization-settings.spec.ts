import { expect } from '@playwright/test';

import { test as packagedTest } from '../fixtures/translation-runtime/packaged';
import { test } from './extension-fixture';
import { selectDisplayLanguage } from './settings-helpers';

test('saves bounded style and retained custom guidance in both locales', async ({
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
  const guidance = options.getByLabel(/Custom style instructions/);
  await guidance.fill('你'.repeat(342));
  await expect(guidance).toHaveAttribute('aria-invalid', 'true');
  await expect(save).toBeDisabled();
  await guidance.fill('Use a short greeting.');
  await save.click();
  await expect(options.locator('#settings-toast')).toHaveText('Style saved.');
  await expect(save).toBeDisabled();
  const section = options.getByRole('region', { name: 'Translation style' });
  await section.screenshot({ path: info.outputPath('style-settings-en.png') });

  await options.locator('#style-option-literal').click();
  await save.click();
  await expect(guidance).toBeHidden();
  await expect(save).toBeDisabled();
  await selectDisplayLanguage(options, 'zh-CN');
  await options.reload();
  await expect(options.locator('#style-option-literal')).toHaveAttribute('aria-pressed', 'true');
  await expect(options.getByLabel('目标语言')).toHaveValue('');
  await expect(options.getByLabel('翻译模式')).toHaveValue('instant-replace');
  await options.locator('#style-option-custom').click();
  await expect(options.getByLabel(/自定义风格说明/)).toHaveValue('Use a short greeting.');
  const localizedSection = options.getByRole('region', { name: '翻译风格' });
  await localizedSection.screenshot({ path: info.outputPath('style-settings-zh-CN.png') });
  expect(await options.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    320,
  );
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
    await options.getByLabel(/Custom style instructions/).fill('Use meticulous wording.');
    await save.click();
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
