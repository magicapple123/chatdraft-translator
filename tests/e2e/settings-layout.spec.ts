import { expect } from '@playwright/test';

import { test } from './extension-fixture';
import { openSettingsCategory } from './settings-helpers';

const sizes = [
  { width: 2560, height: 1440, heading: 760 },
  { width: 1920, height: 1080, heading: 760 },
  { width: 1440, height: 900, heading: 760 },
  { width: 1280, height: 720, heading: 760 },
  { width: 1024, height: 768, heading: 742.765625 },
  { width: 390, height: 844, heading: 343 },
] as const;

test('matches the six prototype viewport sizes without overflow', async ({ extension }, info) => {
  const options = await extension.context.newPage();
  await options.goto(extension.origin + '/options.html');
  for (const size of sizes) {
    await options.setViewportSize({ width: size.width, height: size.height });
    const metrics = await options.evaluate(() => {
      const heading = document.querySelector('h1')?.getBoundingClientRect();
      const header = document.querySelector('header')?.getBoundingClientRect();
      const aside = document.querySelector('aside')?.getBoundingClientRect();
      const nav = document.querySelector('nav');
      const footer = document.querySelector('footer');
      return {
        docWidth: document.documentElement.scrollWidth,
        headingWidth: heading?.width ?? -1,
        headerHeight: header?.height ?? -1,
        asideTop: aside?.top ?? -1,
        asideWidth: aside?.width ?? -1,
        navDisplay: nav ? getComputedStyle(nav).display : '',
        navJustify: nav?.querySelector('button')
          ? getComputedStyle(nav.querySelector('button') as Element).justifyContent
          : '',
        navScrollWidth: nav?.scrollWidth ?? 0,
        navClientWidth: nav?.clientWidth ?? 0,
        footerDisplay: footer ? getComputedStyle(footer).display : '',
      };
    });
    expect(metrics.docWidth).toBeLessThanOrEqual(size.width);
    expect(['flex-start', 'flow-start', 'start']).toContain(metrics.navJustify);
    expect(Math.abs(metrics.headingWidth - size.heading)).toBeLessThan(1.1);
    if (size.width <= 840) {
      expect(metrics.headerHeight).toBe(52);
      expect(metrics.asideTop).toBe(52);
      expect(metrics.navDisplay).toBe('flex');
      expect(metrics.navScrollWidth).toBeGreaterThan(metrics.navClientWidth);
      expect(metrics.footerDisplay).toBe('none');
    } else {
      expect(metrics.headerHeight).toBe(60);
      expect(metrics.asideTop).toBe(60);
      expect(metrics.navDisplay).toBe('grid');
      expect(metrics.footerDisplay).not.toBe('none');
    }
    await options.screenshot({
      path: info.outputPath(`settings-${size.width}x${size.height}.png`),
    });
  }

  await options.setViewportSize({ width: 390, height: 844 });
  for (const category of ['language', 'sites', 'providers', 'shortcuts', 'experiments'] as const) {
    await openSettingsCategory(options, category);
    const fits = await options.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(fits).toBe(true);
  }

  await options.setViewportSize({ width: 1024, height: 500 });
  await options.evaluate(() => window.scrollTo(0, 400));
  const sticky = await options.evaluate(() => ({
    scrollY: window.scrollY,
    headerTop: document.querySelector('header')?.getBoundingClientRect().top,
    asideTop: document.querySelector('aside')?.getBoundingClientRect().top,
  }));
  expect(sticky.scrollY).toBeGreaterThan(0);
  expect(sticky.headerTop).toBe(0);
  expect(sticky.asideTop).toBe(60);
});

test('supports keyboard navigation and a scrollable mobile dialog with focus return', async ({
  extension,
}) => {
  const options = await extension.context.newPage();
  await options.setViewportSize({ width: 390, height: 480 });
  await options.goto(extension.origin + '/options.html');

  await options.getByRole('link', { name: 'Open GitHub repository in a new tab' }).focus();
  await options.keyboard.press('Tab');
  await expect(options.locator('nav [data-settings-category="language"]')).toBeFocused();
  for (const category of ['sites', 'providers', 'shortcuts', 'experiments'] as const) {
    await options.keyboard.press('Tab');
    await expect(options.locator(`nav [data-settings-category="${category}"]`)).toBeFocused();
  }
  await options.locator('nav [data-settings-category="sites"]').focus();
  await options.keyboard.press('Enter');
  await expect(options.locator('#settings-page-title')).toHaveText('Sites & permissions');
  await expect(options.locator('#settings-panel-sites')).toBeVisible();

  await openSettingsCategory(options, 'providers');
  await options.locator('#add-provider').click();
  const dialog = options.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(options.getByLabel('Name', { exact: true })).toBeFocused();
  const dialogMetrics = await dialog.evaluate((element) => {
    const content = element.querySelector<HTMLElement>('.settings-dialog-content');
    const rect = element.getBoundingClientRect();
    return {
      width: rect.width,
      height: rect.height,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
      contentScrollHeight: content?.scrollHeight ?? 0,
      contentClientHeight: content?.clientHeight ?? 0,
    };
  });
  expect(dialogMetrics.width).toBeLessThanOrEqual(390);
  expect(dialogMetrics.height).toBeLessThanOrEqual(480);
  expect(dialogMetrics.viewportHeight - dialogMetrics.height).toBeGreaterThanOrEqual(24);
  expect(dialogMetrics.contentScrollHeight).toBeGreaterThan(dialogMetrics.contentClientHeight);
  await dialog.evaluate((element) => {
    const content = element.querySelector<HTMLElement>('.settings-dialog-content');
    if (content) content.scrollTop = content.scrollHeight;
  });
  expect(
    await dialog.locator('.settings-dialog-content').evaluate((element) => element.scrollTop > 0),
  ).toBe(true);
  await options.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(options.locator('#add-provider')).toBeFocused();
});
