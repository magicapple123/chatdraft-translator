import { expect, type Page } from '@playwright/test';

export type SettingsCategory = 'language' | 'sites' | 'providers' | 'shortcuts' | 'experiments';

export async function openSettingsCategory(page: Page, category: SettingsCategory): Promise<void> {
  await page.locator(`nav [data-settings-category="${category}"]`).click();
  await expect(page.locator(`#settings-panel-${category}`)).toBeVisible();
}

export async function selectDisplayLanguage(page: Page, locale: 'en' | 'zh-CN'): Promise<void> {
  await openSettingsCategory(page, 'language');
  await page.locator('#display-language').selectOption(locale);
  await expect(page.locator('#settings-toast')).toHaveText(
    locale === 'zh-CN' ? '语言设置已保存。' : 'Language saved.',
  );
}

export async function addProvider(
  page: Page,
  name: string,
  baseUrl: string,
  apiKey = 'synthetic-fixture-key-for-redaction',
): Promise<void> {
  await openSettingsCategory(page, 'providers');
  await page.locator('#add-provider').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('API base URL').fill(baseUrl);
  // baseUrl is a controlled React field: wait for its live endpoint preview to be
  // rendered from state before submitting the form. Without this wait, a loaded CI
  // runner can submit while state still holds the previous empty value and the
  // validation error leaves the dialog open.
  await expect(page.locator('.provider-endpoint-preview code')).toContainText(
    baseUrl.replace(/^https?:\/\//u, '').split('/')[0] ?? '',
  );
  await page.getByLabel('Model', { exact: true }).fill('fixture-model');
  await page.getByLabel('API key', { exact: true }).fill(apiKey);
  await page.getByRole('button', { name: 'Save Provider' }).click();
  await expect(page.getByRole('dialog')).toBeHidden({ timeout: 15_000 });
  await expect(page.getByRole('listitem', { name })).toBeVisible();
}
