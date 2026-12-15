import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

const checker = resolve('scripts/check-file-sizes.mjs');
const temporaryDirectories: string[] = [];

async function fixture(lines: Record<string, number>) {
  const root = await mkdtemp(join(tmpdir(), 'chatdraft-size-'));
  temporaryDirectories.push(root);
  for (const directory of ['src', 'tests', 'entrypoints', 'scripts']) {
    await mkdir(join(root, directory), { recursive: true });
  }
  for (const [path, count] of Object.entries(lines)) {
    await writeFile(join(root, path), 'const line = 1;\n'.repeat(count), 'utf8');
  }
  return root;
}

function run(root: string) {
  return spawnSync(process.execPath, [checker], { cwd: root, encoding: 'utf8' });
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('source-size governance', () => {
  it('accepts exactly 300-line source files and 100-line entrypoints', async () => {
    const root = await fixture({
      'src/at-limit.ts': 300,
      'scripts/at-limit.ts': 300,
      'tests/at-limit.ts': 300,
      'entrypoints/at-limit.ts': 100,
    });
    const result = run(root);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Scanned 4 files');
    expect(result.stdout).toContain('Source-size check passed');
  });

  it('fails for 301-line source, test or executable contract script files', async () => {
    for (const path of ['src/over.ts', 'tests/over.ts', 'scripts/over.ts']) {
      const root = await fixture({ [path]: 301 });
      const result = run(root);
      expect(result.status, path).toBe(1);
      expect(result.stderr).toContain('1 file(s) exceed the 300-line preference');
      expect(result.stderr).toContain(path);
    }
  });

  it('fails for a 101-line entrypoint', async () => {
    const root = await fixture({ 'entrypoints/over.ts': 101 });
    const result = run(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('1 entrypoint(s) exceed the 100-line limit');
  });
});
