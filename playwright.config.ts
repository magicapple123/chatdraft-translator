import { defineConfig } from '@playwright/test';

const branded = process.env.CHATDRAFT_TEST_BRANDED === '1';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  expect: { timeout: 8000 },
  retries: 0,
  reporter: 'list',
  projects: [
    {
      name: 'chrome-mv3',
      ...(branded ? { use: { channel: 'chrome' } } : {}),
    },
    {
      name: 'edge-mv3',
      ...(branded ? { use: { channel: 'msedge' } } : {}),
    },
  ],
});
