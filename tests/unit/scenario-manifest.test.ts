import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { scenarioManifestSchema } from '../../scripts/verify-scenario-results';

async function readManifest() {
  return scenarioManifestSchema.parse(
    JSON.parse(await readFile('tests/scenario-manifest.json', 'utf8')),
  );
}

interface ListSpec {
  file: string;
  title: string;
  projects: string[];
}

function listPlaywrightTests(): ListSpec[] {
  const env = { ...process.env };
  delete env.CHATDRAFT_TEST_BRANDED;
  delete env.PLAYWRIGHT_JSON_OUTPUT_NAME;
  const output = execFileSync(
    process.execPath,
    [resolve('node_modules/@playwright/test/cli.js'), 'test', '--list', '--reporter=json'],
    { cwd: process.cwd(), env, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
  );
  const report = JSON.parse(output) as {
    suites: Array<{
      file?: string;
      specs?: Array<{ file?: string; title: string; tests: Array<{ projectName: string }> }>;
      suites?: Array<{
        file?: string;
        specs?: Array<{ file?: string; title: string; tests: Array<{ projectName: string }> }>;
      }>;
    }>;
  };
  const specs: ListSpec[] = [];
  const walk = (suite: {
    file?: string;
    specs?: Array<{ file?: string; title: string; tests: Array<{ projectName: string }> }>;
    suites?: Array<{
      file?: string;
      specs?: Array<{ file?: string; title: string; tests: Array<{ projectName: string }> }>;
    }>;
  }) => {
    for (const spec of suite.specs ?? []) {
      specs.push({
        file: basename(spec.file ?? suite.file ?? ''),
        title: spec.title,
        projects: spec.tests.map((test) => test.projectName).sort(),
      });
    }
    for (const child of suite.suites ?? []) walk(child);
  };
  for (const suite of report.suites) walk(suite);
  return specs;
}

describe('user-visible scenario manifest', () => {
  it('accounts for every current E2E test exactly once in both browser projects', async () => {
    const manifest = await readManifest();
    const listed = listPlaywrightTests();
    const listedKeys = new Map(
      listed.map((spec) => [`${spec.file}\u0000${spec.title}`, spec.projects]),
    );
    const seen = new Map<string, string>();
    for (const scenario of manifest.scenarios) {
      expect(scenario.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
      for (const test of scenario.tests) {
        const key = `${basename(test.file)}\u0000${test.title}`;
        expect(seen.has(key), `duplicate scenario selector: ${key}`).toBe(false);
        seen.set(key, scenario.id);
        expect(listedKeys.has(key), `missing Playwright test: ${key}`).toBe(true);
        expect(listedKeys.get(key)).toEqual([...manifest.projects].sort());
      }
    }
    expect([...seen.keys()].sort()).toEqual([...listedKeys.keys()].sort());
    expect(new Set(manifest.scenarios.map((scenario) => scenario.id)).size).toBe(
      manifest.scenarios.length,
    );
  });

  it('maps every PRD requirement except the documented non-scenario requirement', async () => {
    const manifest = await readManifest();
    const prd = await readFile('docs/product/PRD.md', 'utf8');
    const requirementIds = [
      ...new Set([...prd.matchAll(/^\| ((?:FR|NFR)-\d{3}) \|/gmu)].map((match) => match[1])),
    ].filter((value): value is string => value !== undefined);
    expect(requirementIds.length).toBe(35);
    const mapped = new Set(manifest.scenarios.flatMap((scenario) => scenario.requirements));
    const exempt = new Set(manifest.nonScenarioRequirements);
    expect([...mapped].filter((id) => !requirementIds.includes(id))).toEqual([]);
    expect([...exempt].filter((id) => !requirementIds.includes(id))).toEqual([]);
    expect(mapped.size + exempt.size).toBe(requirementIds.length);
    expect([...requirementIds].filter((id) => !mapped.has(id) && !exempt.has(id))).toEqual([]);
    expect(manifest.nonScenarioRequirements).toEqual([
      'NFR-004',
      'FR-025',
      'FR-026',
      'FR-027',
      'FR-028',
      'FR-029',
      'FR-030',
      'FR-031',
    ]);
  });
});
