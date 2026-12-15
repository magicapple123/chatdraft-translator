/**
 * Validate the executable agent contract: context budgets and classification,
 * release/version agreement, gate registration/CI coverage and scenario shape.
 */
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

import { buildAgentContext } from './agent-context.ts';
import { agentGates } from './agent-gates.ts';
import {
  classifyDocument,
  discoverAgentDocuments,
  globToRegExp,
  readContextMap,
  readReleaseStatus,
} from './agent-context-model.ts';
import { scenarioManifestSchema } from './verify-scenario-results.ts';

const packageSchema = z.object({
  version: z.string().min(1),
  scripts: z.record(z.string(), z.string()),
});

export interface ContractReport {
  ok: boolean;
  findings: string[];
  metrics: {
    documents: number;
    agentBytes: number;
    generatedBytes: number;
    preloadBytes: number;
    gates: number;
    scenarios: number;
    selectors: number;
  };
}

export async function checkAgentContract(root = process.cwd()): Promise<ContractReport> {
  const findings: string[] = [];
  const [map, release, packageJson, workflow, documents, generated] = await Promise.all([
    readContextMap(root),
    readReleaseStatus(root),
    readFile(join(root, 'package.json'), 'utf8').then((text) =>
      packageSchema.parse(JSON.parse(text)),
    ),
    readFile(join(root, '.github/workflows/ci.yml'), 'utf8'),
    discoverAgentDocuments(root),
    buildAgentContext(root),
  ]);
  const agentBytes = (await stat(join(root, 'AGENTS.md'))).size;
  const generatedBytes = Buffer.byteLength(generated);

  // 1. Every agent-facing Markdown file has one primary context class.
  const byClass: Record<string, string[]> = {};
  for (const document of documents) {
    const classification = classifyDocument(document, map);
    (byClass[classification] ??= []).push(document);
    if (classification === 'unclassified')
      findings.push(`Unclassified agent-facing document: ${document}`);
  }
  const declared = new Set([
    ...map.alwaysLoad,
    ...map.state,
    ...map.routes.flatMap((route) => route.paths),
  ]);
  for (const path of declared) {
    if (path.includes('*')) {
      if (!documents.some((document) => globToRegExp(path).test(document))) {
        findings.push(`Context route matches no document: ${path}`);
      }
    } else if (!documents.includes(path) && !map.state.includes(path)) {
      findings.push(`Context route/state target is missing: ${path}`);
    }
  }

  // 2. Byte budgets replace the old prose reading list.
  if (agentBytes > map.budgets.agentsBytes) {
    findings.push(`AGENTS.md is ${agentBytes} bytes (budget ${map.budgets.agentsBytes}).`);
  }
  if (generatedBytes > map.budgets.generatedBytes) {
    findings.push(
      `agent:context output is ${generatedBytes} bytes (budget ${map.budgets.generatedBytes}).`,
    );
  }
  const preloadBytes = agentBytes + generatedBytes;
  if (preloadBytes > map.budgets.preloadBytes) {
    findings.push(`Preload is ${preloadBytes} bytes (budget ${map.budgets.preloadBytes}).`);
  }
  const agents = await readFile(join(root, 'AGENTS.md'), 'utf8');
  for (const needle of ['pnpm agent:context', 'pnpm verify:agent', 'docs/agent/CONTEXT.md']) {
    if (!agents.includes(needle)) findings.push(`AGENTS.md must reference: ${needle}`);
  }

  // 3. Release facts match package and both READMEs.
  if (release.version !== packageJson.version) {
    findings.push(`RELEASE_STATUS version ${release.version} != package ${packageJson.version}.`);
  }
  if (release.releaseTag !== 'v' + packageJson.version) {
    findings.push(`RELEASE_STATUS tag ${release.releaseTag} != v${packageJson.version}.`);
  }
  if (!release.githubRelease.endsWith('/' + release.releaseTag)) {
    findings.push('RELEASE_STATUS GitHub URL does not end in its release tag.');
  }
  for (const name of ['README.md', 'README.zh-CN.md']) {
    const text = await readFile(join(root, name), 'utf8');
    if (!text.includes(packageJson.version))
      findings.push(`${name} does not mention ${packageJson.version}.`);
    if (!text.includes(release.releaseTag))
      findings.push(`${name} does not mention ${release.releaseTag}.`);
  }

  // 4. Every registered gate has a package script and a real CI invocation.
  const ids = new Set<string>();
  const scripts = new Set<string>();
  for (const gate of agentGates) {
    if (ids.has(gate.id)) findings.push(`Duplicate gate id: ${gate.id}`);
    if (scripts.has(gate.script)) findings.push(`Duplicate gate script: ${gate.script}`);
    ids.add(gate.id);
    scripts.add(gate.script);
    if (packageJson.scripts[gate.script] === undefined) {
      findings.push(`Gate ${gate.id} has no package script: ${gate.script}`);
    }
    if (!workflow.includes(gate.ciNeedle)) {
      findings.push(`Gate ${gate.id} is not invoked in CI: missing '${gate.ciNeedle}'`);
    }
  }
  for (const script of ['agent:context', 'verify:agent', 'verify:scenarios']) {
    if (packageJson.scripts[script] === undefined)
      findings.push(`Missing package script: ${script}`);
  }
  if (!/^ {2}verify:$/mu.test(workflow)) findings.push('CI must contain the verify job.');
  if (!/^ {2}branded-installed:$/mu.test(workflow))
    findings.push('CI must contain the branded-installed job.');

  // 5. Scenario ledger is structurally valid; scenario-manifest.test proves full coverage.
  let scenarioCount = 0;
  let selectorCount = 0;
  try {
    const manifest = scenarioManifestSchema.parse(
      JSON.parse(await readFile(join(root, 'tests/scenario-manifest.json'), 'utf8')),
    );
    scenarioCount = manifest.scenarios.length;
    selectorCount = manifest.scenarios.reduce((sum, scenario) => sum + scenario.tests.length, 0);
    if (new Set(manifest.scenarios.map((scenario) => scenario.id)).size !== scenarioCount) {
      findings.push('Scenario ids are not unique.');
    }
  } catch {
    findings.push('tests/scenario-manifest.json does not match the scenario schema.');
  }

  return {
    ok: findings.length === 0,
    findings,
    metrics: {
      documents: documents.length,
      agentBytes,
      generatedBytes,
      preloadBytes,
      gates: agentGates.length,
      scenarios: scenarioCount,
      selectors: selectorCount,
    },
  };
}

export function formatContractReport(report: ContractReport): string {
  const metrics = report.metrics;
  const lines = [
    report.ok ? 'Agent contract check passed.' : 'Agent contract check failed:',
    `  Documents classified: ${metrics.documents}`,
    `  Preload: AGENTS ${metrics.agentBytes} B + generated ${metrics.generatedBytes} B = ${metrics.preloadBytes} B`,
    `  Gates registered: ${metrics.gates}; scenarios: ${metrics.scenarios} (${metrics.selectors} selectors)`,
    ...report.findings.map((finding) => '  - ' + finding),
  ];
  return lines.join('\n');
}

async function main(): Promise<void> {
  const report = await checkAgentContract(process.cwd());
  process.stdout.write(formatContractReport(report) + '\n');
  if (!report.ok) process.exitCode = 1;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) await main();
