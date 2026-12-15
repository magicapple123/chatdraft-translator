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
  await expect(provider.getByText(/Testing sends a fixed sample/)).toBeVisible();

  await provider.getByRole('button', { name: 'Allow this destination' }).click();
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
  await expect(
    options.getByText('测试会向此服务发送固定的示例请求，不含草稿或聊天内容。服务方可能会收费。'),
  ).toBeVisible();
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
