import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

import {
  checkRepository,
  discoverMarkdownFiles,
  extractHeadingAnchors,
  extractLinks,
  githubHeadingSlug,
} from '../../scripts/check-doc-links';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const scriptPath = fileURLToPath(new URL('../../scripts/check-doc-links.ts', import.meta.url));
const sandboxes: string[] = [];

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'chatdraft-doc-links-'));
  sandboxes.push(root);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content, 'utf8');
  }
  return root;
}

afterEach(async () => {
  await Promise.all(sandboxes.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe('doc link checker', () => {
  it('reports missing relative links and images while ignoring external targets', async () => {
    const root = await fixture({
      'docs/page.md': [
        '# Page',
        '',
        '[missing page](missing.md)',
        '![missing image](missing.png)',
        '[external](https://example.com/nope.md)',
        '[mail](mailto:someone@example.com)',
        '[ok](../README.md)',
        '![ok](../assets/icon.svg)',
        '<img src="missing-html.png" alt="broken" />',
      ].join('\n'),
      'README.md': '# Root\n',
      'assets/icon.svg': '<svg></svg>\n',
    });
    const report = await checkRepository(root);
    expect(report.findings).toEqual([
      {
        file: 'docs/page.md',
        line: 3,
        kind: 'missing-file',
        message: 'missing file: missing.md',
      },
      {
        file: 'docs/page.md',
        line: 4,
        kind: 'missing-file',
        message: 'missing file: missing.png',
      },
      {
        file: 'docs/page.md',
        line: 9,
        kind: 'missing-file',
        message: 'missing file: missing-html.png',
      },
    ]);
    expect(report.files).toBe(2);
    expect(report.links).toBe(5);
    expect(report.anchors).toBe(0);
  });

  it('reports missing same-file and cross-file heading anchors', async () => {
    const root = await fixture({
      'docs/a.md': [
        '# Alpha',
        '',
        '[same](#beta)',
        '[cross](b.md#missing-heading)',
        '[ok](#alpha)',
      ].join('\n'),
      'docs/b.md': '# Beta\n\n## Existing\n',
    });
    const report = await checkRepository(root);
    expect(report.findings).toEqual([
      {
        file: 'docs/a.md',
        line: 3,
        kind: 'missing-anchor',
        message: 'missing anchor #beta in docs/a.md',
      },
      {
        file: 'docs/a.md',
        line: 4,
        kind: 'missing-anchor',
        message: 'missing anchor #missing-heading in docs/b.md',
      },
    ]);
    expect(report.links).toBe(3);
    expect(report.anchors).toBe(3);
  });

  it('accepts duplicate-heading anchors with -1 and -2 suffixes, then reports an unknown suffix', async () => {
    const markdown = [
      '# Repeat',
      '',
      '## Repeat',
      '',
      '### Repeat',
      '',
      '[one](#repeat)',
      '[two](#repeat-1)',
      '[three](#repeat-2)',
      '[four](#repeat-3)',
    ].join('\n');
    expect(extractHeadingAnchors(markdown)).toEqual(['repeat', 'repeat-1', 'repeat-2']);
    const root = await fixture({ 'docs/repeat.md': markdown });
    const report = await checkRepository(root);
    expect(report.findings).toEqual([
      {
        file: 'docs/repeat.md',
        line: 10,
        kind: 'missing-anchor',
        message: 'missing anchor #repeat-3 in docs/repeat.md',
      },
    ]);
    expect(report.anchors).toBe(4);
  });

  it('ignores links and headings inside fenced code and inline code', async () => {
    const markdown = [
      '# Real heading',
      '',
      'Inline `[inline](missing-inline.md)` and `# fake` are not links.',
      '',
      '```md',
      '[fenced](missing-fenced.md)',
      '# Fenced heading',
      '```',
      '',
      '~~~txt',
      '[tilde](missing-tilde.md)',
      '~~~',
      '',
      'See [real](#real-heading).',
    ].join('\n');
    expect(extractLinks(markdown).map((link) => link.target)).toEqual(['#real-heading']);
    expect(extractHeadingAnchors(markdown)).toEqual(['real-heading']);
    const report = await checkRepository(await fixture({ 'docs/code.md': markdown }));
    expect(report.findings).toEqual([]);
    expect(report.links).toBe(1);
    expect(report.anchors).toBe(1);
  });

  it('decodes URL-encoded file paths and anchor fragments', async () => {
    const root = await fixture({
      'docs/guide.md': [
        '# Guide',
        '',
        '[space](target%20file.md)',
        '[translated](%E7%9B%AE%E6%A0%87.md#%E5%8A%9F%E8%83%BD%E8%AF%B4%E6%98%8E)',
      ].join('\n'),
      'docs/target file.md': '# Target\n',
      'docs/目标.md': '## 功能说明\n',
    });
    const report = await checkRepository(root);
    expect(report.findings).toEqual([]);
    expect(report.files).toBe(3);
    expect(report.links).toBe(2);
    expect(report.anchors).toBe(1);
  });

  it('matches GitHub slugs for punctuation, middle dots and em dashes', async () => {
    expect(githubHeadingSlug('Release 0.1.0 and Edge submission · 2026-12-16')).toBe(
      'release-010-and-edge-submission--2026-12-16',
    );
    expect(githubHeadingSlug('ADR-001 — Stack and boundaries')).toBe(
      'adr-001--stack-and-boundaries',
    );
    expect(githubHeadingSlug("What's new? (v2)")).toBe('whats-new-v2');
    const markdown = [
      '## Release 0.1.0 and Edge submission · 2026-12-16',
      '',
      '[jump](#release-010-and-edge-submission--2026-12-16)',
    ].join('\n');
    expect(extractHeadingAnchors(markdown)).toEqual([
      'release-010-and-edge-submission--2026-12-16',
    ]);
    expect(
      (await checkRepository(await fixture({ 'docs/release.md': markdown }))).findings,
    ).toEqual([]);
  });

  it('discovers only the configured Markdown scopes and skips excluded directories', async () => {
    const root = await fixture({
      'README.md': '# Readme\n',
      'OTHER.md': '# Ignore\n',
      'docs/keep.md': '# Keep\n',
      'docs/nested/also.md': '# Also\n',
      'docs/node_modules/skip.md': '# Skip\n',
      'docs/.output/skip.md': '# Skip\n',
      'docs/.wxt/skip.md': '# Skip\n',
      'docs/local-reference/skip.md': '# Skip\n',
      'local-reference/README.md': '# Skip\n',
      'node_modules/pkg/README.md': '# Skip\n',
      '.github/PULL_REQUEST_TEMPLATE.md': '# PR\n',
      '.github/ISSUE_TEMPLATE/bug.md': '# Bug\n',
    });
    expect(await discoverMarkdownFiles(root)).toEqual([
      '.github/ISSUE_TEMPLATE/bug.md',
      '.github/PULL_REQUEST_TEMPLATE.md',
      'README.md',
      'docs/keep.md',
      'docs/nested/also.md',
    ]);
  });

  it('passes the checked-in repository documentation', async () => {
    const files = await discoverMarkdownFiles(repoRoot);
    const report = await checkRepository(repoRoot);
    expect(report.findings).toEqual([]);
    expect(report.files).toBe(files.length);
    expect(report.files).toBeGreaterThanOrEqual(70);
    expect(report.links).toBeGreaterThan(0);
    expect(report.anchors).toBeGreaterThan(0);
    expect(files).toContain('docs/development/TASK_BOARD.md');
    expect(
      files.some((file) => /^(?:node_modules|\.output|\.wxt|local-reference)\//.test(file)),
    ).toBe(false);
  });

  it('exits 0 on the clean repository and 1 with concise findings on a broken fixture', async () => {
    const clean = spawnSync(process.execPath, [scriptPath], { cwd: repoRoot, encoding: 'utf8' });
    expect(clean.status).toBe(0);
    expect(clean.stdout).toContain('Markdown link check passed');

    const broken = await fixture({ 'docs/bad.md': '# Bad\n\n[missing](missing.md)\n' });
    const failed = spawnSync(process.execPath, [scriptPath, broken], { encoding: 'utf8' });
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain('docs/bad.md:3: missing file: missing.md');
    expect(failed.stderr).toContain('1 finding(s)');
  });
});
