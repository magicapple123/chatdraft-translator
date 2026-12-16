import { expect, type BrowserContext } from '@playwright/test';

import { test } from './extension-fixture';

async function pageWithLanguages(context: BrowserContext, languages: string[]) {
  const page = await context.newPage();
  await page.addInitScript((values: string[]) => {
    Object.defineProperty(navigator, 'languages', { get: () => values });
    Object.defineProperty(navigator, 'language', { get: () => values[0] ?? 'en-US' });
  }, languages);
  return page;
}

test('shows device-language source samples with lang and direction attributes', async ({
  extension,
}) => {
  const cases = [
    {
      languages: ['zh-CN', 'en-US'],
      target: 'en',
      sourceLang: 'zh-CN',
      sourceText: '我们明天再聊吧！',
      outputLang: 'en',
      outputText: "Let's catch up tomorrow!",
    },
    {
      languages: ['de-DE'],
      target: 'en',
      sourceLang: 'de',
      sourceText: 'Sprechen wir morgen wieder!',
      outputLang: 'en',
      outputText: "Let's catch up tomorrow!",
    },
    {
      languages: ['ja-JP'],
      target: 'ja',
      sourceLang: 'ja',
      sourceText: 'また明日話そう！',
      outputLang: 'ja',
      outputText: 'また明日話そう！',
    },
    {
      languages: ['xx-YY'],
      target: 'en',
      sourceLang: 'zh-CN',
      sourceText: '我们明天再聊吧！',
      outputLang: 'en',
      outputText: "Let's catch up tomorrow!",
    },
  ] as const;
  for (const sample of cases) {
    const page = await pageWithLanguages(extension.context, [...sample.languages]);
    await page.goto(extension.origin + '/options.html');
    const target = page.getByLabel('Target language', { exact: true });
    await target.selectOption(sample.target);
    await expect(page.locator('#settings-toast')).toHaveText('Changes saved.');
    const preview = page.locator('.preview');
    const source = preview.locator('.bubble').first();
    await expect(preview).toBeVisible();
    await expect(source).toHaveAttribute('lang', sample.sourceLang);
    await expect(source).toHaveAttribute('dir', 'auto');
    await expect(source).toHaveText(sample.sourceText);
    const output = preview.locator('.preview-output');
    await expect(output).toHaveAttribute('lang', sample.outputLang);
    await expect(output).toHaveAttribute('dir', 'auto');
    await expect(output).toHaveText(sample.outputText);
    if (sample.target === sample.sourceLang) {
      await expect(page.locator('#style-note')).toHaveText(
        'Source and target languages match; this only shows a same-language tone rewrite and makes no model request.',
      );
    } else {
      await expect(page.locator('#style-note')).toHaveText('Sample only. No model request.');
    }
    await page.close();
  }

  const rtl = await pageWithLanguages(extension.context, ['ar']);
  await rtl.goto(extension.origin + '/options.html');
  await rtl.getByLabel('Target language', { exact: true }).selectOption('en');
  await expect(rtl.locator('#settings-toast')).toHaveText('Changes saved.');
  const bubble = rtl.locator('.preview .bubble').first();
  await expect(bubble).toHaveAttribute('lang', 'ar');
  await expect(bubble).toHaveAttribute('dir', 'auto');
  await expect(bubble).toHaveText('لنتحدث مجددًا غدًا!');
  expect(await bubble.evaluate((element) => getComputedStyle(element).direction)).toBe('rtl');
  await rtl.close();
});

test('uses the device language for the popup preview and same-language note', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  await options.getByLabel('Target language', { exact: true }).selectOption('en');
  await expect(options.locator('#settings-toast')).toHaveText('Changes saved.');
  await options.close();

  const popup = await pageWithLanguages(extension.context, ['de-DE']);
  await popup.setViewportSize({ width: 360, height: 760 });
  await popup.goto(extension.origin + '/popup.html');
  const source = popup.locator('.popup-preview .bubble').first();
  await expect(source).toHaveAttribute('lang', 'de');
  await expect(source).toHaveText('Sprechen wir morgen wieder!');
  await expect(popup.locator('.popup-preview .preview-output')).toHaveAttribute('lang', 'en');
  await expect(popup.locator('#popup-style-note')).toHaveText('Sample only. No model request.');
  await popup.close();

  const english = await pageWithLanguages(extension.context, ['en-US']);
  await english.setViewportSize({ width: 360, height: 760 });
  await english.goto(extension.origin + '/popup.html');
  await expect(english.locator('.popup-preview .bubble').first()).toHaveAttribute('lang', 'en');
  await expect(english.locator('#popup-style-note')).toHaveText(
    'Source and target languages match; this only shows a same-language tone rewrite and makes no model request.',
  );
  await english.close();
});
