/**
 * Verify that the Playwright result JSON proves every user-visible scenario in
 * tests/scenario-manifest.json passed in every configured browser project.
 * The CLI prints or writes the compact Markdown used by GitHub Actions.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { z } from 'zod';

const testSelectorSchema = z.object({
  file: z.string().min(1),
  title: z.string().min(1),
});

export const scenarioManifestSchema = z.object({
  version: z.literal(1),
  projects: z.array(z.string().min(1)).min(1),
  nonScenarioRequirements: z.array(z.string()).default([]),
  scenarios: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        requirements: z.array(z.string().regex(/^(?:FR|NFR)-\d{3}$/u)).min(1),
        tests: z.array(testSelectorSchema).min(1),
      }),
    )
    .min(1),
});

export type ScenarioManifest = z.infer<typeof scenarioManifestSchema>;
export type ScenarioTestSelector = z.infer<typeof testSelectorSchema>;

const specSchema = z.object({
  title: z.string(),
  file: z.string().optional(),
  tests: z.array(
    z.object({
      projectName: z.string(),
      status: z.string(),
      annotations: z
        .array(z.object({ type: z.string(), description: z.string().optional() }))
        .optional(),
    }),
  ),
});

interface RawSuite {
  file?: string;
  specs?: unknown[];
  suites?: RawSuite[];
}
const reportSchema = z.object({
  suites: z.array(z.unknown()).default([]),
  stats: z
    .object({
      expected: z.number(),
      unexpected: z.number(),
      skipped: z.number(),
      flaky: z.number(),
    })
    .optional(),
});

interface FlatSpec {
  file: string;
  title: string;
  tests: z.infer<typeof specSchema>['tests'];
}

function flattenSuites(rawSuites: unknown[]): FlatSpec[] {
  const raw = new Set<FlatSpec>();
  const walk = (value: unknown): void => {
    const suite = value as RawSuite;
    for (const rawSpec of suite.specs ?? []) {
      const spec = specSchema.parse(rawSpec);
      const file = spec.file ?? suite.file ?? '';
      raw.add({ file: basename(file.replaceAll('\\', '/')), title: spec.title, tests: spec.tests });
    }
    for (const child of suite.suites ?? []) walk(child);
  };
  for (const suite of rawSuites) walk(suite);
  return [...raw];
}

export interface ScenarioVerification {
  ok: boolean;
  failures: string[];
  rows: Array<{
    id: string;
    title: string;
    requirements: string[];
    testTitles: number;
    passes: Record<string, number>;
    total: number;
  }>;
  totalSelectors: number;
  totalExecutions: number;
  passedExecutions: number;
  browserProducts: Record<string, string[]>;
}

export function verifyScenarioResults(
  manifest: ScenarioManifest,
  rawReport: unknown,
): ScenarioVerification {
  const report = reportSchema.parse(rawReport);
  const specs = flattenSuites(report.suites);
  const byKey = new Map<string, FlatSpec>();
  for (const spec of specs) byKey.set(spec.file + '\u0000' + spec.title, spec);
  const expectedProjects = manifest.projects;
  const failures: string[] = [];
  const mapped = new Set<string>();
  const browserProducts: Record<string, Set<string>> = {};
  const rows: ScenarioVerification['rows'] = [];
  let totalExecutions = 0;
  let passedExecutions = 0;
  const allTestKeys = new Set<string>();
  for (const scenario of manifest.scenarios) {
    const passes: Record<string, number> = Object.fromEntries(
      expectedProjects.map((project) => [project, 0]),
    );
    for (const selector of scenario.tests) {
      const key = basename(selector.file) + '\u0000' + selector.title;
      allTestKeys.add(key);
      mapped.add(key);
      const spec = byKey.get(key);
      if (!spec) {
        failures.push(
          `${scenario.id}: missing Playwright result for ${selector.file} > ${selector.title}`,
        );
        continue;
      }
      for (const project of expectedProjects) {
        totalExecutions += 1;
        const test = spec.tests.find((candidate) => candidate.projectName === project);
        if (!test) {
          failures.push(`${scenario.id}: ${project} did not run ${selector.title}`);
          continue;
        }
        if (test.status === 'expected') {
          passes[project] = (passes[project] ?? 0) + 1;
          passedExecutions += 1;
        } else {
          failures.push(`${scenario.id}: ${project} status=${test.status}: ${selector.title}`);
        }
        for (const annotation of test.annotations ?? []) {
          if (annotation.type !== 'browser product' || !annotation.description) continue;
          const set = (browserProducts[project] ??= new Set());
          set.add(annotation.description);
        }
      }
    }
    rows.push({
      id: scenario.id,
      title: scenario.title,
      requirements: scenario.requirements,
      testTitles: scenario.tests.length,
      passes,
      total: expectedProjects.length,
    });
  }
  for (const spec of specs) {
    const key = spec.file + '\u0000' + spec.title;
    if (!mapped.has(key)) failures.push(`Unmapped E2E test: ${spec.file} > ${spec.title}`);
  }
  for (const key of allTestKeys) {
    if (!byKey.has(key))
      failures.push(`Manifest selector has no current test: ${key.replace('\u0000', ' > ')}`);
  }
  const ok = failures.length === 0;
  return {
    ok,
    failures: [...new Set(failures)],
    rows,
    totalSelectors: manifest.scenarios.reduce((sum, scenario) => sum + scenario.tests.length, 0),
    totalExecutions,
    passedExecutions,
    browserProducts: Object.fromEntries(
      Object.entries(browserProducts).map(([project, set]) => [project, [...set].sort()]),
    ),
  };
}

export function renderScenarioReport(
  manifest: ScenarioManifest,
  verification: ScenarioVerification,
  options: { label: string; resultsPath: string },
): string {
  const passedScenarios = verification.rows.filter((row) =>
    manifest.projects.every((project) => row.passes[project] === row.testTitles),
  ).length;
  const lines = [
    `# Cloud scenario acceptance — ${options.label}`,
    '',
    `Playwright result source: \`${options.resultsPath}\`.`,
    `Result: **${passedScenarios}/${verification.rows.length} scenarios** and **${verification.passedExecutions}/${verification.totalExecutions} test executions** passed.`,
    '',
    '| Scenario | Requirements | Test titles | ' + manifest.projects.join(' | ') + ' |',
    '| --- | --- | ---: | ' + manifest.projects.map(() => '---:').join(' | ') + ' |',
    ...verification.rows.map(
      (row) =>
        '| ' +
        [
          row.title,
          row.requirements.join(', '),
          row.testTitles,
          ...manifest.projects.map((project) => `${row.passes[project] ?? 0}/${row.testTitles}`),
        ].join(' | ') +
        ' |',
    ),
    '',
  ];
  const products = Object.entries(verification.browserProducts)
    .map(([project, values]) => `${project}: ${values.join(', ')}`)
    .join('; ');
  if (products) lines.push(`Browser products reported: ${products}.`);
  if (!verification.ok) {
    lines.push('', '## Failures', '', ...verification.failures.map((failure) => `- ${failure}`));
  }
  return lines.join('\n') + '\n';
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      results: { type: 'string', default: 'test-results/playwright-results.json' },
      manifest: { type: 'string', default: 'tests/scenario-manifest.json' },
      label: { type: 'string', default: 'Local Chromium harness' },
      out: { type: 'string' },
    },
  });
  const manifest = scenarioManifestSchema.parse(
    JSON.parse(await readFile(values.manifest, 'utf8')),
  );
  const report: unknown = JSON.parse(await readFile(values.results, 'utf8'));
  const verification = verifyScenarioResults(manifest, report);
  const markdown = renderScenarioReport(manifest, verification, {
    label: values.label,
    resultsPath: values.results,
  });
  if (values.out) {
    await mkdir(dirname(resolve(values.out)), { recursive: true });
    await writeFile(values.out, markdown, 'utf8');
  }
  process.stdout.write(
    `scenario verification: ${verification.ok ? 'PASS' : 'FAIL'} (${verification.passedExecutions}/${verification.totalExecutions} executions)\n`,
  );
  if (!verification.ok) {
    for (const failure of verification.failures) console.error('  ' + failure);
    process.exitCode = 1;
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  await main();
}
