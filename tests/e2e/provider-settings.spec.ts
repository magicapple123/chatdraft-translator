import { expect } from '@playwright/test';

import { test } from './provider-server-fixture';
import { addProvider, openSettingsCategory, selectDisplayLanguage } from './settings-helpers';

test('tests each saved Provider with a fixed sample and shows safe outcomes in both locales', async ({
  loopbackExtension,
  providerServer,
}, testInfo) => {
  const options = await loopbackExtension.context.newPage();
  await options.goto(loopbackExtension.origin + '/options.html');
  await addProvider(options, 'Local test service', providerServer.baseUrl, 'synthetic-e2e-key');
  const provider = options.getByRole('listitem', { name: 'Local test service' });
  await expect(provider.locator('.provider-default-badge')).toHaveCount(0);
  await expect(provider.locator('[data-provider-icon="generic"]')).toBeVisible();
  await expect(provider).toHaveClass(/provider-card/u);
  await expect(options.locator('.provider-list-note')).toHaveText(
    'Testing sends a fixed sample request to this service. It contains no draft or chat content. The provider may charge for it.',
  );
  await expect(provider.getByText(/Testing sends a fixed sample/)).toHaveCount(0);

  await provider.getByRole('button', { name: 'Allow this destination' }).click();
  await expect(provider.getByText('Allowed', { exact: true })).toBeVisible();
  await expect(provider.getByRole('button', { name: 'Test connection' })).toBeVisible();
  await provider.getByRole('button', { name: 'Test connection' }).click();
  await expect(provider.getByText('Connection succeeded.')).toBeVisible();
  await expect(provider.locator('.provider-test-latency')).toHaveText(/^Latency: \d+ ms$/);
  expect(providerServer.bodies).toHaveLength(1);
  const body = JSON.parse(providerServer.bodies[0] ?? '{}') as {
    messages?: { role: string; content: string }[];
  };
  expect(body.messages?.[0]?.content).toContain('This is a connection check.');
  expect(body.messages?.[1]?.content).toContain('Confirm that this test request was received.');
  expect(JSON.stringify(body)).not.toContain('synthetic-e2e-key');

  providerServer.setMode('unauthorized');
  await provider.getByRole('button', { name: 'Test connection' }).click();
  await expect(provider.getByText('The service rejected the API key.')).toBeVisible();
  await expect(provider.locator('.provider-test-latency')).toHaveCount(0);

  providerServer.setMode('waiting');
  await provider.getByRole('button', { name: 'Test connection' }).click();
  await expect(provider.getByText('Testing connection…')).toBeVisible();
  await provider.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(provider.getByText('Connection test cancelled.')).toBeVisible();
  await expect.poll(providerServer.closedResponses).toBeGreaterThan(0);

  await selectDisplayLanguage(options, 'zh-CN');
  await openSettingsCategory(options, 'providers');
  await expect(options.locator('.provider-list-note')).toHaveText(
    '测试会向此服务发送固定的示例请求，不含草稿或聊天内容。服务方可能会收费。',
  );
  await expect(provider.getByRole('button', { name: '测试连接' })).toBeVisible();
  providerServer.setMode('success');
  await provider.getByRole('button', { name: '测试连接' }).click();
  await expect(provider.getByText('连接成功。')).toBeVisible();
  await expect(provider.locator('.provider-test-latency')).toHaveText(/^延迟 \d+ ms$/);
  await options.screenshot({
    path: testInfo.outputPath('provider-test-zh-CN.png'),
    fullPage: true,
  });
});

test('fetches real model IDs from the configured service and falls back to manual entry', async ({
  loopbackExtension,
  providerServer,
}) => {
  const options = await loopbackExtension.context.newPage();
  await options.goto(loopbackExtension.origin + '/options.html');
  await openSettingsCategory(options, 'providers');
  await options.locator('#add-provider').click();
  const dialog = options.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(options.getByPlaceholder('e.g. DeepSeek', { exact: true })).toBeVisible();
  await options.getByLabel('Name', { exact: true }).fill('Model list fixture');
  await options.getByLabel('API base URL').fill(providerServer.baseUrl);
  await options.getByLabel('API key', { exact: true }).fill('synthetic-e2e-key');
  await expect(options.locator('.provider-endpoint-preview code')).toContainText(
    providerServer.baseUrl.replace(/^https?:\/\//u, ''),
  );
  await options.getByRole('button', { name: 'Fetch models' }).click();
  await expect(dialog.getByText('Fetched 2 models. Choose one or enter manually.')).toBeVisible();
  const select = dialog.getByLabel('Choose from fetched models');
  await expect(select.locator('option')).toHaveText(['Model', 'fixture-model', 'fixture-model-2']);
  await select.selectOption('fixture-model-2');
  await dialog.getByRole('button', { name: 'Enter manually' }).click();
  await expect(dialog.getByLabel('Model', { exact: true })).toHaveValue('fixture-model-2');
  await dialog.getByRole('button', { name: 'Save Provider' }).click();
  await expect(dialog).toBeHidden();
  const row = options.getByRole('listitem', { name: 'Model list fixture' });
  await expect(row.locator('.provider-model')).toHaveText('fixture-model-2');

  providerServer.setMode('unauthorized');
  await options.locator('#add-provider').click();
  await options.getByLabel('Name', { exact: true }).fill('Rejected fixture');
  await options.getByLabel('API base URL').fill(providerServer.baseUrl);
  await options.getByLabel('API key', { exact: true }).fill('synthetic-invalid-key');
  await options.getByRole('button', { name: 'Fetch models' }).click();
  await expect(
    dialog.getByText('The service rejected the API key. Enter the model manually.'),
  ).toBeVisible();
  await expect(options.getByLabel('Model', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();

  const closedBefore = providerServer.closedResponses();
  providerServer.setMode('waiting');
  await options.locator('#add-provider').click();
  await options.getByLabel('Name', { exact: true }).fill('Cancelled fixture');
  await options.getByLabel('API base URL').fill(providerServer.baseUrl);
  await options.getByLabel('API key', { exact: true }).fill('synthetic-e2e-key');
  await options.getByRole('button', { name: 'Fetch models' }).click();
  await expect(dialog.getByRole('button', { name: 'Fetching models…' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => providerServer.closedResponses()).toBeGreaterThan(closedBefore);
});
