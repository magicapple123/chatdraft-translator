import { describe, expect, it } from 'vitest';

import {
  renderScenarioReport,
  scenarioManifestSchema,
  verifyScenarioResults,
} from '../../scripts/verify-scenario-results';

const manifest = scenarioManifestSchema.parse({
  version: 1,
  projects: ['chrome-mv3', 'edge-mv3'],
  nonScenarioRequirements: [],
  scenarios: [
    {
      id: 'one',
      title: 'First visible flow',
      requirements: ['FR-001'],
      tests: [
        { file: 'tests/e2e/one.spec.ts', title: 'first test title' },
        { file: 'tests/e2e/two.spec.ts', title: 'second test title' },
      ],
    },
  ],
});

interface TestEntry {
  projectName: string;
  status: string;
  annotations?: { type: string; description?: string }[];
}

function reportWith(testsFor: (title: string) => TestEntry[]) {
  return {
    stats: { expected: 4, unexpected: 0, skipped: 0, flaky: 0 },
    suites: [
      {
        title: 'one',
        file: 'one.spec.ts',
        specs: [
          {
            title: 'first test title',
            file: 'one.spec.ts',
            ok: true,
            tests: testsFor('first test title'),
          },
        ],
      },
      {
        title: 'two',
        file: 'two.spec.ts',
        specs: [
          {
            title: 'second test title',
            file: 'two.spec.ts',
            ok: true,
            tests: testsFor('second test title'),
          },
        ],
      },
    ],
  };
}

function passed(product: string): TestEntry[] {
  return [
    {
      projectName: 'chrome-mv3',
      status: 'expected',
      annotations: [{ type: 'browser product', description: product }],
    },
    {
      projectName: 'edge-mv3',
      status: 'expected',
      annotations: [{ type: 'browser product', description: product }],
    },
  ];
}

describe('scenario result verification', () => {
  it('accepts a complete all-project pass and renders an evidence table', () => {
    const report = reportWith(() => passed('Chrome/159'));
    const verification = verifyScenarioResults(manifest, report);
    expect(verification.ok).toBe(true);
    expect(verification.totalExecutions).toBe(4);
    expect(verification.passedExecutions).toBe(4);
    expect(verification.browserProducts).toEqual({
      'chrome-mv3': ['Chrome/159'],
      'edge-mv3': ['Chrome/159'],
    });
    const markdown = renderScenarioReport(manifest, verification, {
      label: 'Chromium harness',
      resultsPath: 'results.json',
    });
    expect(markdown).toContain('# Cloud scenario acceptance — Chromium harness');
    expect(markdown).toContain('1/1 scenarios');
    expect(markdown).toContain('4/4 test executions');
    expect(markdown).toContain('| First visible flow | FR-001 | 2 | 2/2 | 2/2 |');
    expect(markdown).toContain(
      'Browser products reported: chrome-mv3: Chrome/159; edge-mv3: Chrome/159.',
    );
  });

  it('fails for a missing project result and reports the exact selector', () => {
    const report = reportWith((title) =>
      title === 'second test title' ? passed('Chrome/159').slice(0, 1) : passed('Chrome/159'),
    );
    const verification = verifyScenarioResults(manifest, report);
    expect(verification.ok).toBe(false);
    expect(verification.failures.join('\n')).toContain('edge-mv3 did not run second test title');
    expect(verification.passedExecutions).toBe(3);
  });

  it('fails for a non-passing status and for an unmapped test', () => {
    const report = reportWith((title) => {
      if (title !== 'second test title') return passed('Chrome/159');
      return [
        { projectName: 'chrome-mv3', status: 'unexpected' },
        { projectName: 'edge-mv3', status: 'expected' },
      ];
    });
    const verification = verifyScenarioResults(manifest, report);
    expect(verification.ok).toBe(false);
    expect(verification.failures.join('\n')).toContain('chrome-mv3 status=unexpected');

    const extra = reportWith(() => passed('Chrome/159'));
    extra.suites[0]?.specs.push({
      title: 'new unregistered test',
      file: 'one.spec.ts',
      ok: true,
      tests: passed('Chrome/159'),
    });
    const unmapped = verifyScenarioResults(manifest, extra);
    expect(unmapped.ok).toBe(false);
    expect(unmapped.failures.join('\n')).toContain(
      'Unmapped E2E test: one.spec.ts > new unregistered test',
    );
  });

  it('fails for a manifest selector that no longer exists', () => {
    const report = reportWith(() => passed('Chrome/159'));
    expect(report.suites[0]?.specs).toHaveLength(1);
    const changed = scenarioManifestSchema.parse({
      ...manifest,
      scenarios: [{ ...manifest.scenarios[0], tests: [{ file: 'one.spec.ts', title: 'renamed' }] }],
    });
    const verification = verifyScenarioResults(changed, report);
    expect(verification.ok).toBe(false);
    expect(verification.failures.join('\n')).toContain('Manifest selector has no current test');
  });
});
