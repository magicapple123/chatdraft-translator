/**
 * The executable gate registry. AGENTS.md points here indirectly through
 * `pnpm agent:context`; check-agent-contract verifies every entry exists in
 * package.json and is invoked by the selected CI job.
 */
export interface AgentGate {
  readonly id: string;
  readonly script: string;
  readonly proves: string;
  readonly ci: 'verify' | 'branded';
  readonly ciNeedle: string;
  /** Run by the local umbrella command unless it needs installed branded browsers. */
  readonly local: boolean;
}

export const agentGates: readonly AgentGate[] = [
  {
    id: 'format',
    script: 'format:check',
    proves: 'Prettier formatting of handwritten source, tests, scripts and config.',
    ci: 'verify',
    ciNeedle: 'pnpm format:check',
    local: true,
  },
  {
    id: 'lint',
    script: 'lint',
    proves: 'ESLint strict rules plus test-suppression, console and unsafe-code guards.',
    ci: 'verify',
    ciNeedle: 'pnpm lint',
    local: true,
  },
  {
    id: 'types',
    script: 'typecheck',
    proves: 'Strict TypeScript over source, tests and executable contract scripts.',
    ci: 'verify',
    ciNeedle: 'pnpm typecheck',
    local: true,
  },
  {
    id: 'sizes',
    script: 'check:sizes',
    proves: 'Handwritten source and entrypoint line limits (including scripts).',
    ci: 'verify',
    ciNeedle: 'pnpm check:sizes',
    local: true,
  },
  {
    id: 'imports',
    script: 'check:imports',
    proves: 'Acyclic layers, type-only shared DTO imports and website trust boundaries.',
    ci: 'verify',
    ciNeedle: 'pnpm check:imports',
    local: true,
  },
  {
    id: 'docs',
    script: 'check:docs',
    proves: 'Every relative Markdown link, image and GitHub heading anchor resolves.',
    ci: 'verify',
    ciNeedle: 'pnpm check:docs',
    local: true,
  },
  {
    id: 'contract',
    script: 'check:agent',
    proves: 'Slim context budget, full doc classification, release facts, gates and traceability.',
    ci: 'verify',
    ciNeedle: 'pnpm check:agent',
    local: true,
  },
  {
    id: 'unit',
    script: 'test',
    proves: 'Unit, invariant, contract, manifest and content-closure integrity tests.',
    ci: 'verify',
    ciNeedle: 'pnpm test',
    local: true,
  },
  {
    id: 'build-chrome',
    script: 'build:chrome',
    proves: 'Production Chrome MV3 build.',
    ci: 'verify',
    ciNeedle: 'pnpm build:chrome',
    local: true,
  },
  {
    id: 'build-edge',
    script: 'build:edge',
    proves: 'Production Edge MV3 build.',
    ci: 'verify',
    ciNeedle: 'pnpm build:edge',
    local: true,
  },
  {
    id: 'integration',
    script: 'test:integration',
    proves: 'Worker, settings, manifest, Provider and storage integration tests.',
    ci: 'verify',
    ciNeedle: 'pnpm test:integration',
    local: true,
  },
  {
    id: 'e2e',
    script: 'test:e2e',
    proves: 'Full packaged Chromium-harness suite for both build targets.',
    ci: 'verify',
    ciNeedle: 'playwright test --workers=2',
    local: true,
  },
  {
    id: 'scenarios',
    script: 'verify:scenarios',
    proves: 'Playwright JSON proves every manifest scenario passed in both projects.',
    ci: 'verify',
    ciNeedle: 'verify-scenario-results.ts',
    local: false,
  },
  {
    id: 'branded',
    script: 'test:e2e:branded',
    proves: 'Installed Chrome and Edge run the full suite from extracted ZIPs.',
    ci: 'branded',
    ciNeedle: 'pnpm test:e2e:branded',
    local: false,
  },
  {
    id: 'audit',
    script: 'check:audit',
    proves: 'No high-severity known dependency advisories.',
    ci: 'verify',
    ciNeedle: 'pnpm check:audit',
    local: false,
  },
];
