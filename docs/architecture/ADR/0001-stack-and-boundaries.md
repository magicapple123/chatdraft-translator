# ADR-001 — Stack and boundaries

**Status · Proposed**

## Context and problem

Chrome and Edge MV3 need reproducible builds, a small runtime, strict interfaces and actual extension tests. At intake there was no package or dependency graph. Choose a toolchain that scales to five independent site adapters and two locales while preserving a small layer graph.

## Options considered

- WXT with React, WXT-managed Vite and pnpm provides standard extension entrypoints and separate browser artifacts.
- A plain Vite multipage build with a hand-maintained manifest gives exact output control and requires custom extension entrypoint, packaging and reload integration.
- A framework with a larger runtime or service stack adds layer and dependency cost without an MVP need.

## Proposed decision

Use the recommended WXT, React, TypeScript strict, WXT-managed Vite, Tailwind, Zod, Fetch, Vitest, Playwright and pnpm stack. Keep runtime composition separate from site, translation, UI and storage ownership. Integrate ESLint, Prettier and CI in the approved scaffold. Use a maintained Node LTS. Adopt the candidate versions only after peer, generated-type, browser bundle and CI verification. Dependencies and qualifying module plans follow owner review.

### Registry evidence at intake

The following values were returned by public npm `latest` package metadata on 2026-12-14. These are candidates and upstream references. The checked-in toolchain remains uninitialized.

| Package | Observed version | Validation focus |
| --- | --- | --- |
| Node.js | 24.17.0 installed | Verify maintained Node 24 LTS line and CI runnable version. |
| pnpm | 12.29.0 registry, 12.21.0 installed | Pin one version and verify frozen install and build script behavior. |
| TypeScript | 7.0.2 | Smoke generated WXT types, strict compilation, lint tooling and test typechecking. Select the highest verified compatible stable release. |
| WXT / React module | 0.21.5 / 1.2.2 | Validate browser target settings and actual generated manifests, and check selected Vite peer ranges. |
| React / React DOM | 19.3.1 / 19.3.1 | Verify matching versions and extension page/overlay bundling. |
| Vite | 8.4.2 | Confirm the WXT-resolved release and output targets. Avoid independently pinning a conflicting version. |
| Tailwind / Vite integration | 4.3.5 / 4.3.5 | Verify browser CSS floor and in-page styling isolation. |
| Vitest | 5.1.2 | Verify compatible Vite and Node peers. |
| Playwright Test | 1.66.0 | Pin test runner and its browser revision. Record branded-browser validation separately. |
| Zod | 4.6.7 | Verify type and bundle cost in boundary consumers. |

## Consequences and migration

The build tool owns extension conventions, so separating domain code limits later tooling migration to build configuration, entrypoints and generated artifacts. Moving away from WXT after accumulative entrypoint coupling would be expensive. Review peer ranges and license/security impact in scoped dependency upgrades. Update the lock and run frozen installs, typecheck, lint, unit, integration and both builds. Use targeted browser/manual regression and rollback through Git for risky updates.

## Revisit and verify

P1-05 validates browser and toolchain assumptions. P2-01 records exact versions and proves reproducibility. Revisit if the latest compatible tools cannot build both targets or enforce the contract, or if maintaining the framework costs more than owning the build wiring. [WXT browser targets](https://wxt.dev/guide/essentials/target-different-browsers.html) · [Node.js releases](https://nodejs.org/en/about/previous-releases) · [npm registry](https://registry.npmjs.org/) · [Tailwind compatibility](https://tailwindcss.com/docs/compatibility)

## Phase 1 evidence - 2026-12-14

The scratch run used Node.js 24.17.0 and pnpm 12.29.0 and resolved the pinned dependency candidates under strict peer checking without installing project packages. TypeScript 6.0.3 meets typescript-eslint 8.75.0's peer range. The observed 7.0.2 release falls outside it. Phase 2 proposes Node.js 24.24.0 LTS and repeats frozen installation, generation and both builds on that runtime. The browser floor and all packaged compatibility remain open. [Phase 2 plan](../../development/PHASE_2_MODULE_PLAN.md) · [Node.js release](https://nodejs.org/en/blog/release/v24.24.0) · [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## Accepted for the Phase 2 scaffold - 2026-12-14

The owner approved the scoped source and dependency plan. Node 24.24.0 and pnpm 12.29.0 passed a fresh frozen install. WXT 0.21.5 and Vite 8.4.2 built both targets with TypeScript 6.0.3 and the approved companion stack. The [package manifest](../../../package.json) lists the pins and the [lockfile](../../../pnpm-lock.yaml) records the resolution. Hosted CI and the launch browser floor remain open. For upgrades, rerun frozen install, strict checks, builds and the relevant browser smoke. [Phase 2 verification](../../development/PHASE_2_VERIFICATION.md)
