import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  expect: { timeout: 8000 },
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'chrome-mv3' }, { name: 'edge-mv3' }],
});
