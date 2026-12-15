import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

import { auditImportBoundaries, type BoundaryReport } from '../../scripts/check-import-boundaries';

const repoRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const scriptPath = join(repoRoot, 'scripts/check-import-boundaries.ts');
const tempRoots: string[] = [];

afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const code = (...lines: string[]): string => `${lines.join('\n')}\n`;

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'import-boundaries-'));
  tempRoots.push(root);
  for (const [relative, content] of Object.entries(files)) {
    const target = join(root, relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content, 'utf8');
  }
  return root;
}

function audit(files: Record<string, string>): BoundaryReport {
  return auditImportBoundaries(fixture(files));
}

describe('import boundaries', () => {
  it('passes the repository audit', () => {
    const report = auditImportBoundaries(repoRoot);
    expect(report.findings).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.files).toContain('src/ui/Options.tsx');
    expect(report.files).toContain('entrypoints/background.ts');
    expect(report.files.length).toBeGreaterThan(80);
  });

  it('resolves aliases and reports unresolved static and dynamic imports', () => {
    const report = audit({
      'src/lib/shared.ts': 'export const shared = 1;\n',
      'src/ui/App.tsx': code(
        "import { shared } from '@/src/lib/shared';",
        "import './missing';",
        "import '@/src/features/gone';",
        "import 'react';",
        "import './theme.css';",
        "import logo from '../assets/logo.png';",
        'export const App = () => <div>{shared}{logo}</div>;',
        "export const lazy = () => import('./missing-dynamic');",
        'export const byName = (name: string) => import(name);',
      ),
      'entrypoints/background.ts': code(
        "import { shared } from '../src/lib/shared';",
        'export const entry = shared;',
      ),
    });
    expect(report.findings.map((finding) => finding.rule)).toEqual([
      'unresolved',
      'unresolved',
      'unresolved',
      'unresolved',
    ]);
    expect(report.findings.map((finding) => finding.line)).toEqual([2, 3, 8, 9]);
    expect(report.findings[1]?.message).toContain('@/src/features/gone');
    expect(report.findings[2]?.message).toContain('./missing-dynamic');
    expect(report.findings[3]?.message).toContain('string literal');
    expect(report.findings.some((finding) => finding.file === 'src/lib/shared.ts')).toBe(false);
  });

  it('reports a readable import cycle across src and entrypoints', () => {
    const report = audit({
      'entrypoints/background.ts': code(
        "import { loop } from '../src/loop';",
        'export const entry = loop;',
      ),
      'src/loop.ts': code(
        "import { entry } from '../entrypoints/background';",
        'export const loop = entry;',
      ),
    });
    expect(report.findings).toHaveLength(1);
    expect(report.findings[0]?.rule).toBe('cycle');
    expect(report.findings[0]?.message).toBe(
      'Import cycle: entrypoints/background.ts -> src/loop.ts -> entrypoints/background.ts',
    );
  });

  it('requires type-only imports of the two allowed translation contracts', () => {
    const report = audit({
      'src/translation/context-types.ts':
        'export interface ContextCapture { readonly text: string }\n',
      'src/translation/provider.ts': 'export interface Provider { readonly id: string }\n',
      'src/website-integration/ok.ts': code(
        "import type { ContextCapture } from '../translation/context-types';",
        'export type Okay = ContextCapture;',
        "export type { ContextCapture } from '../translation/context-types';",
      ),
      'src/website-integration/value.ts': code(
        "import { ContextCapture } from '../translation/context-types';",
        'export type Bad = ContextCapture;',
      ),
      'src/website-integration/provider.ts': code(
        "import type { Provider } from '../translation/provider';",
        'export type Bad = Provider;',
      ),
    });
    expect(report.findings.map((finding) => `${finding.rule} ${finding.file}`).sort()).toEqual([
      'layer src/website-integration/provider.ts',
      'type-only src/website-integration/value.ts',
    ]);
    expect(report.findings.find((finding) => finding.rule === 'layer')?.message).toContain(
      'context-types.ts or task-contract.ts',
    );
    expect(report.findings.find((finding) => finding.rule === 'type-only')?.message).toContain(
      'import type',
    );
  });

  it('enforces layer rules and the ui runtime allowlist', () => {
    const report = audit({
      'src/i18n/bad.ts': code(
        "import { panel } from '@/src/ui/panel';",
        'export const label = panel;',
      ),
      'src/settings/preferences.ts': 'export const preferences = 1;\n',
      'src/settings/bad.ts': code(
        "import { helper } from '../runtime/helper';",
        'export const settingsValue = helper;',
      ),
      'src/translation/context-types.ts':
        'export interface ContextCapture { readonly text: string }\n',
      'src/translation/bad.ts': code(
        "import { panel } from '../ui/panel';",
        "import { helper } from '../runtime/helper';",
        "import { site } from '../website-integration/site';",
        'export const bad = [panel, helper, site];',
      ),
      'src/runtime/helper.ts': 'export const helper = 1;\n',
      'src/runtime/settings-protocol.ts': 'export type SettingsView = { readonly ok: boolean };\n',
      'src/runtime/site-access.ts':
        'export const requestSiteGrant = async (): Promise<boolean> => true;\n',
      'src/ui/panel.ts': code(
        "import type { SettingsView } from '../runtime/settings-protocol';",
        "import { requestSiteGrant } from '../runtime/site-access';",
        "import { helper } from '../runtime/helper';",
        "import { site } from '../website-integration/site';",
        'export const panel = [requestSiteGrant, helper, site] as const;',
        'export type PanelView = SettingsView;',
      ),
      'src/website-integration/site.ts': code(
        "import { helper } from '../runtime/helper';",
        "import type { ContextCapture } from '../translation/context-types';",
        "import { preferences } from '../settings/preferences';",
        'export const site = [helper, preferences] as const;',
        'export type SiteContext = ContextCapture;',
      ),
    });
    expect(report.findings.map((finding) => finding.rule)).toEqual(Array(9).fill('layer'));
    expect(report.findings.map((finding) => `${finding.file}:${finding.line}`).sort()).toEqual([
      'src/i18n/bad.ts:1',
      'src/settings/bad.ts:1',
      'src/translation/bad.ts:1',
      'src/translation/bad.ts:2',
      'src/translation/bad.ts:3',
      'src/ui/panel.ts:3',
      'src/ui/panel.ts:4',
      'src/website-integration/site.ts:1',
      'src/website-integration/site.ts:3',
    ]);
    const runtime = report.findings.find(
      (finding) => finding.file === 'src/ui/panel.ts' && finding.line === 3,
    );
    expect(runtime?.message).toContain('ui may not import runtime module');
    expect(runtime?.message).toContain('src/runtime/helper.ts');
    expect(
      report.findings.find((finding) => finding.file === 'src/i18n/bad.ts')?.message,
    ).toContain('src/ui/panel.ts');
  });

  it('rejects node: built-ins in src but not in entrypoints', () => {
    const report = audit({
      'src/translation/fs.ts': code(
        "import { readFileSync } from 'node:fs';",
        'export const bytes = readFileSync;',
      ),
      'src/ui/os.ts': "export const os = () => import('node:os');\n",
      'entrypoints/tool.ts': code("import { join } from 'node:path';", 'export const path = join;'),
    });
    expect(
      report.findings.map((finding) => `${finding.rule} ${finding.file}:${finding.line}`),
    ).toEqual(['node-builtin src/translation/fs.ts:1', 'node-builtin src/ui/os.ts:1']);
  });

  it('blocks storage and apiKey references in website-integration', () => {
    const report = audit({
      'src/website-integration/leaky.ts': code(
        'export async function leak(): Promise<unknown> {',
        "  const draft = await chrome.storage.local.get('draft');",
        "  const settings = await browser.storage.local.get('settings');",
        "  const remote = await globalThis.chrome.storage.local.get('remote');",
        "  const apiKey = 'secret';",
        '  return [draft, settings, remote];',
        '}',
      ),
      'src/website-integration/notes.ts': code(
        '// chrome.storage and apiKey must stay in the trusted runtime.',
        "export const note = 'chrome.google.com';",
      ),
    });
    expect(report.findings.every((finding) => finding.rule === 'trust')).toBe(true);
    expect(report.findings).toHaveLength(4);
    const details = report.findings.map((finding) => finding.message).join('\n');
    expect(details).toContain('chrome.storage');
    expect(details).toContain('browser.storage');
    expect(details).toContain('"apiKey"');
    expect(
      report.findings.some((finding) => finding.file === 'src/website-integration/notes.ts'),
    ).toBe(false);
  });

  it('exits 0 for a clean tree and 1 with actionable output for findings', () => {
    const clean = spawnSync(
      process.execPath,
      [scriptPath, fixture({ 'src/ui/ok.ts': 'export const ok = 1;\n' })],
      {
        encoding: 'utf8',
      },
    );
    expect(clean.status).toBe(0);
    expect(clean.stdout).toContain('passed');
    const bad = spawnSync(
      process.execPath,
      [
        scriptPath,
        fixture({
          'src/runtime/worker.ts': 'export const worker = 1;\n',
          'src/ui/bad.ts': code(
            "import { worker } from '../runtime/worker';",
            'export const value = worker;',
          ),
        }),
      ],
      { encoding: 'utf8' },
    );
    expect(bad.status).toBe(1);
    expect(`${bad.stdout}${bad.stderr}`).toContain('src/ui/bad.ts:1 [layer]');
    expect(`${bad.stdout}${bad.stderr}`).toContain('runtime/worker.ts');
    expect(bad.stderr).toContain('Import boundary check failed');
  });
});
