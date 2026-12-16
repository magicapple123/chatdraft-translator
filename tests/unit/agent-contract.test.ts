import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { buildAgentContext } from '../../scripts/agent-context';
import { classifyDocument, globToRegExp, readContextMap } from '../../scripts/agent-context-model';
import { checkAgentContract } from '../../scripts/check-agent-contract';
import { agentGates } from '../../scripts/agent-gates';

const temporaryDirectories: string[] = [];

async function write(root: string, path: string, content: string) {
  await mkdir(join(root, path, '..'), { recursive: true });
  await writeFile(join(root, path), content, 'utf8');
}

async function minimalContractRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'chatdraft-contract-'));
  temporaryDirectories.push(root);
  const status = {
    schemaVersion: 1,
    asOf: '2026-12-16',
    version: '0.1.0',
    releaseTag: 'v0.1.0',
    githubRelease: 'https://example.test/releases/tag/v0.1.0',
    edgeAddOns: 'in_review',
    chromeWebStore: 'not_submitted',
    note: 'Synthetic contract fixture.',
  };
  const map = {
    schemaVersion: 1,
    alwaysLoad: ['AGENTS.md'],
    generated: ['pnpm agent:context'],
    budgets: { agentsBytes: 5000, generatedBytes: 6000, preloadBytes: 11000 },
    routes: [
      { topic: 'Core', paths: ['docs/a.md', 'docs/agent/CONTEXT.md'] },
      { topic: 'Decisions', paths: ['docs/architecture/ADR/*.md'] },
    ],
    state: ['docs/development/RELEASE_STATUS.json'],
    historyPatterns: ['docs/history/**/*.md'],
    publicPatterns: ['README.md', 'README.zh-CN.md'],
  };
  const scripts = Object.fromEntries(agentGates.map((gate) => [gate.script, 'echo ok']));
  Object.assign(scripts, {
    'agent:context': 'node scripts/agent-context.ts',
    'verify:agent': 'node scripts/verify-agent.ts',
    'verify:scenarios': 'node scripts/verify-scenario-results.ts',
  });
  const verifyNeedles = agentGates
    .filter((gate) => gate.ci === 'verify')
    .map((gate) => gate.ciNeedle);
  const brandedNeedles = agentGates
    .filter((gate) => gate.ci === 'branded')
    .map((gate) => gate.ciNeedle);
  const scenarioCommand =
    'node scripts/verify-scenario-results.ts --results results.json --label fixture --out report.md';
  const ci = [
    'jobs:',
    '  verify:',
    '    steps:',
    ...verifyNeedles.map((needle) => `      - run: ${needle}`),
    `      - run: ${scenarioCommand}`,
    '  branded-installed:',
    '    steps:',
    ...brandedNeedles.map((needle) => `      - run: ${needle}`),
    `      - run: ${scenarioCommand}`,
    '',
  ].join('\n');
  const scenario = {
    version: 1,
    projects: ['chrome-mv3'],
    nonScenarioRequirements: [],
    scenarios: [
      {
        id: 'one',
        title: 'One',
        requirements: ['FR-001'],
        tests: [{ file: 'one.spec.ts', title: 'works' }],
      },
    ],
  };
  await write(
    root,
    'AGENTS.md',
    '# Guide\nRun pnpm agent:context. Run pnpm verify:agent. Read docs/agent/CONTEXT.md.\n',
  );
  await write(root, 'README.md', 'Version 0.1.0 v0.1.0\n');
  await write(root, 'README.zh-CN.md', '版本 0.1.0 v0.1.0\n');
  await write(root, 'docs/a.md', '# A\n');
  await write(root, 'docs/agent/CONTEXT.md', '# Context\n');
  await write(root, 'docs/architecture/ADR/0001.md', '# ADR\n');
  await write(root, 'docs/history/old.md', '# Old\n');
  await write(root, 'docs/development/RELEASE_STATUS.json', JSON.stringify(status));
  await write(root, 'docs/agent/context-map.json', JSON.stringify(map));
  await write(root, 'package.json', JSON.stringify({ version: '0.1.0', scripts }));
  await write(root, '.github/workflows/ci.yml', ci);
  await write(root, 'tests/scenario-manifest.json', JSON.stringify(scenario));
  return root;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('executable agent contract', () => {
  it('passes on the real repository and stays inside its context budgets', async () => {
    const report = await checkAgentContract();
    expect(report.findings).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.metrics.agentBytes).toBeLessThanOrEqual(5000);
    expect(report.metrics.generatedBytes).toBeLessThanOrEqual(6000);
    expect(report.metrics.preloadBytes).toBeLessThanOrEqual(11000);
    expect(report.metrics.scenarios).toBe(26);
    expect(report.metrics.selectors).toBe(160);
  });

  it('classifies every agent-facing document and handles optional glob directories', async () => {
    const map = await readContextMap();
    expect(globToRegExp('docs/development/**/*.md').test('docs/development/CURRENT_STATE.md')).toBe(
      true,
    );
    expect(globToRegExp('docs/development/**/*.md').test('docs/development/deep/PLAN.md')).toBe(
      true,
    );
    expect(globToRegExp('docs/**/*.md').test('docs/not-markdown.txt')).toBe(false);
    expect(classifyDocument('AGENTS.md', map)).toBe('agent-entry');
    expect(classifyDocument('docs/product/PRD.md', map)).toBe('task-routed');
    expect(classifyDocument('docs/development/CURRENT_STATE.md', map)).toBe('state');
    expect(classifyDocument('README.md', map)).toBe('public');
    expect(classifyDocument('docs/development/PHASE_2_MODULE_PLAN.md', map)).toBe('history');
    expect(classifyDocument('unregistered.md', map)).toBe('unclassified');
  });

  it('generates compact context from source facts and budgets', async () => {
    const map = await readContextMap();
    const text = await buildAgentContext();
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(map.budgets.generatedBytes);
    expect(text).toContain(
      'Dedicated sites (source registry): discord → https://discord.com/*; instagram → https://www.instagram.com/*',
    );
    expect(text).toContain('Package version `0.1.0`');
    expect(text).toContain('Edge Add-ons: **in_review**');
    expect(text).toContain('## Gates');
    expect(text).toContain('append-only evidence');
  });

  it('fails a minimal contract fixture when the budget or classification regresses', async () => {
    const root = await minimalContractRoot();
    const clean = await checkAgentContract(root);
    expect(clean.findings).toEqual([]);
    await writeFile(join(root, 'AGENTS.md'), 'x'.repeat(5001), 'utf8');
    const overBudget = await checkAgentContract(root);
    expect(overBudget.ok).toBe(false);
    expect(overBudget.findings.join('\n')).toContain('AGENTS.md is 5001 bytes (budget 5000)');

    const other = await minimalContractRoot();
    await writeFile(join(other, 'docs/unclassified.md'), '# Unknown\n', 'utf8');
    const unclassified = await checkAgentContract(other);
    expect(unclassified.ok).toBe(false);
    expect(unclassified.findings.join('\n')).toContain(
      'Unclassified agent-facing document: docs/unclassified.md',
    );
  });

  it('rejects a check script that is not registered as an agent gate', async () => {
    const root = await minimalContractRoot();
    const path = join(root, 'package.json');
    const packageJson = JSON.parse(await readFile(path, 'utf8')) as {
      version: string;
      scripts: Record<string, string>;
    };
    packageJson.scripts['check:drift'] = 'echo drift';
    await writeFile(path, JSON.stringify(packageJson), 'utf8');
    const report = await checkAgentContract(root);
    expect(report.ok).toBe(false);
    expect(report.findings.join('\n')).toContain(
      'Package check script is not registered as an agent gate: check:drift',
    );
  });

  it('rejects a gate moved outside its declared CI job', async () => {
    const root = await minimalContractRoot();
    const path = join(root, '.github/workflows/ci.yml');
    const workflow = await readFile(path, 'utf8');
    const typecheckLine = '      - run: pnpm typecheck\n';
    expect(workflow).toContain(typecheckLine);
    const displaced = workflow
      .replace(typecheckLine, '')
      .replace(
        '      - run: pnpm test:e2e:branded\n',
        '      - run: pnpm test:e2e:branded\n      - run: pnpm typecheck\n',
      );
    await writeFile(path, displaced, 'utf8');
    const report = await checkAgentContract(root);
    expect(report.ok).toBe(false);
    expect(report.findings.join('\n')).toContain(
      "Gate types is not invoked in CI job verify: missing 'pnpm typecheck'",
    );
  });

  it('rejects an E2E CI job without scenario result verification', async () => {
    const root = await minimalContractRoot();
    const path = join(root, '.github/workflows/ci.yml');
    const workflow = await readFile(path, 'utf8');
    const marker =
      '      - run: node scripts/verify-scenario-results.ts --results results.json --label fixture --out report.md\n';
    expect(workflow.split(marker)).toHaveLength(3);
    await writeFile(path, workflow.replaceAll(marker, ''), 'utf8');
    const report = await checkAgentContract(root);
    expect(report.ok).toBe(false);
    expect(report.findings.join('\n')).toContain(
      'CI job verify must verify scenario results: missing node scripts/verify-scenario-results.ts',
    );
    expect(report.findings.join('\n')).toContain(
      'CI job branded must verify scenario results: missing node scripts/verify-scenario-results.ts',
    );
  });
});
