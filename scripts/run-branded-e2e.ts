/**
 * Run Playwright with CHATDRAFT_TEST_BRANDED=1. The chrome-mv3 project uses
 * the installed Google Chrome channel; edge-mv3 uses installed Microsoft Edge.
 * Both fixtures load the built/unpacked extension through CDP Extensions.loadUnpacked.
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const cli = resolve('node_modules/@playwright/test/cli.js');
const result = spawnSync(process.execPath, [cli, 'test', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, CHATDRAFT_TEST_BRANDED: '1' },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
