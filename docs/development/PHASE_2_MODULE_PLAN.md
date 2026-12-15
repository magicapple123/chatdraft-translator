# Phase 2 Module Plan

**Proposed for product-owner approval.** 2026-12-14. P1-06 reviews this plan for P2-01 and P2-02. Read the [Phase 1 evidence](PHASE_1_VALIDATION.md), [PRD](../product/PRD.md), [architecture](../architecture/TDD.md), [API contracts](../architecture/API_CONTRACTS.md) and [agent rules](../../AGENTS.md) first.

## Deliverable and boundaries

Build a storage-only Chrome/Edge MV3 development scaffold with strict TypeScript, WXT-managed Vite, React, Tailwind CSS, pnpm, ESLint, Prettier, Vitest and Playwright. It will offer a localized read-only popup and a minimal standalone Options page for changing the application language. Start in English irrespective of the browser locale, persist explicit Simplified Chinese, and update both open surfaces. Local settings hold the off-by-default Universal Mode preference. The opt-in control and any page access belong to P6-03.

P2-01 owns tooling, builds, the initial workflow and packaged-manifest checks. P2-02 owns the versioned settings slice, trusted storage and its tests, locale resources and switching verification. Keep product onboarding, credential fields, Provider transport, model prompts, chat content, site integration, page scripts, Commands, general translation and release packaging for their later tasks. The Phase 2 manifest should request only `storage` in production. The plan introduces no Provider hosts, optional hosts, external messaging or page access.

## Dependency and build proposal

These are exact candidate pins. The Phase 1 scratch resolver checked npm peers with no install scripts. Approve them for the initial reproducible lock and validate all generated types, runtime packages and native build components before adoption.

| Category | Pin and purpose |
| --- | --- |
| Node.js | `24.24.0` LTS in development and CI, engine `>=24.24.0 <25` |
| Package manager | `pnpm@12.29.0` via `packageManager` |
| Runtime | `react@19.3.1`, `react-dom@19.3.1`, `zod@4.6.7` |
| Extension and build | `wxt@0.21.5`, `@wxt-dev/module-react@1.2.2`, `vite@8.4.2` |
| CSS | `tailwindcss@4.3.5`, `@tailwindcss/vite@4.3.5` |
| Types | `typescript@6.0.3`, `@types/node@24.19.5`, `@types/react@19.3.3`, `@types/react-dom@19.3.0` |
| Verification and formatting | `vitest@5.1.2`, `@playwright/test@1.66.0`, `eslint@10.17.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.75.0`, `eslint-plugin-react-hooks@7.1.1`, `prettier@3.10.2` |

The scratch run used the installed Node.js 24.17.0. The plan retains the verified LTS major and proposes its newer security release, published December 9, 2026. Repeat lock resolution, frozen install and both builds on the exact proposed runtime. [Node.js 24.24.0](https://nodejs.org/en/blog/release/v24.24.0)

Vite supplies the peer version for WXT, the React and Tailwind plugins, and Vitest. WXT owns the extension build. The lint peer ceiling leads to TypeScript 6.0.3. Use WXT's own Chromium API types if they provide the required Chrome methods. Use the `chrome.*` semantics of the APIs or the verified equivalent through `wxt/browser` across the supported floor. React and Intl cover the two catalogs. No extra locale, state or message transport package is proposed. Record any required dependency/script exception with its exact package and verify before applying it. Document upgrades in ADR-001 and run the frozen install, required suites, builds and browser smoke as appropriate.

Use WXT browser targets `chrome` and `edge` with explicit MV3. Verify each generated manifest separately and inspect the Vite/React JS and Tailwind CSS output before deciding the support floor. Reuse the pnpm/browser workflow with pinned upstream action revisions, minimal `contents: read`, no deployment or account secrets, and no credential persistence for checkout.

| Workflow action | Candidate release and immutable revision |
| --- | --- |
| [actions/checkout](https://github.com/actions/checkout/releases/tag/v7.0.1) | `v7.0.1`, `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| [actions/setup-node](https://github.com/actions/setup-node/releases/tag/v7.2.0) | `v7.2.0`, `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| [pnpm/action-setup](https://github.com/pnpm/action-setup/releases/tag/v6.1.1) | `v6.1.1`, `73e46992e05b19abd31f2f3c20e0e7370d762115` |

## Files and ownership

All files below are proposed new scaffold files. Paths express the planned directory layout. Estimates are handwritten lines except the generated lockfile. Documentation updates after implementation are listed separately.

| Path | Owner and single responsibility | Estimated lines |
| --- | --- | ---: |
| `.github/workflows/ci.yml` | P2-01. Read-only CI with pinned Node/pnpm, both build commands and staged checks. | 60-90 |
| `.gitignore` | P2-01. Ignore generated installs, WXT output, test results, browser profiles and local secrets. | 20-35 |
| `.node-version` | P2-01. Record exact Node for CI and local tooling. | 1 |
| `.prettierrc.json` | P2-01. Format scaffold source and config through targeted scripts. | 5-12 |
| `package.json` | P2-01. Private unreleased package, version pins and exact commands. | 55-85 |
| `pnpm-workspace.yaml` | P2-01. Project strict dependency policy and reviewed dependency build allowlist, if required. | 6-20 |
| `pnpm-lock.yaml` | P2-01. Generated frozen dependency graph. | Generated |
| `wxt.config.ts` | P2-01. Configure React/Tailwind, browser targets, production manifest metadata and storage permission. | 22-45 |
| `tsconfig.json` | P2-01. Extend WXT's generated base and enforce strict project and test typing. | 8-18 |
| `eslint.config.mjs` | P2-01. Scope strict TypeScript and React Hooks checks to authored source and tests. | 30-65 |
| `vitest.config.ts` | P2-02. Configure deterministic Node unit and integration test discovery. | 15-30 |
| `playwright.config.ts` | P2-02. Configure extension smoke projects for both built directories. | 25-45 |
| `entrypoints/background.ts` | Runtime entry. Compose the settings worker, trusted storage and boot gate. | 20-45 |
| `entrypoints/options/index.html` | UI entry. Declare the Options page and standalone tab metadata. | 12-20 |
| `entrypoints/options/main.tsx` | UI entry. Mount the Options page and page styles. | 12-25 |
| `entrypoints/popup/index.html` | UI entry. Declare the toolbar popup shell. | 12-20 |
| `entrypoints/popup/main.tsx` | UI entry. Mount the read-only popup and page styles. | 12-25 |
| `src/settings/preferences.ts` | Settings model. Own locale values, the default UI locale, and Phase 2 preference defaults and types. | 18-35 |
| `src/settings/settings-record.ts` | Settings schema. Validate and normalize the raw versioned record and classify recovery states. | 65-105 |
| `src/settings/settings-store.ts` | Settings store. Single mutation owner, serialized revision checks and authoritative read-back through the storage port. | 85-145 |
| `src/runtime/trusted-storage.ts` | Infrastructure. Restrict storage, then implement access to the one local record behind the gate. | 35-65 |
| `src/runtime/settings-protocol.ts` | Runtime contracts. Own strict versioned wire schemas, redacted views, scoped messages and stable status codes. | 85-150 |
| `src/runtime/settings-worker.ts` | Worker route. Authenticate ports, enforce surface-specific capabilities, dispatch settings operations and publish redacted changes. | 85-150 |
| `src/runtime/settings-client.ts` | UI transport. Validate responses, correlate requests, manage port lifetime and re-read on disconnection recovery. | 85-145 |
| `src/i18n/en.ts` | Localization. Canonical English message catalog and semantic key type. | 25-55 |
| `src/i18n/zh-CN.ts` | Localization. Simplified Chinese catalog keyed to the English resource. | 25-55 |
| `src/i18n/messages.ts` | Localization. Select catalog, enforce safe fallback, and keep locale rendering independent of settings writes. | 35-70 |
| `src/ui/use-settings.ts` | Product UI boundary. Subscribe to the settings client and derive page locale and view state. | 40-80 |
| `src/ui/Options.tsx` | Product UI. Accessible language control, truthful save/status feedback and localized error/recovery handling. | 55-105 |
| `src/ui/Popup.tsx` | Product UI. Localized read-only settings status and navigation to Options. | 25-55 |
| `src/ui/extension.css` | Product UI styling. Tailwind import, shared quiet theme, focus and narrow layout. | 35-75 |
| `tests/unit/settings-record.test.ts` | Verify defaults, v1 normalization, malformed and unknown records and unsupported schema recovery. | 60-105 |
| `tests/unit/messages.test.ts` | Verify key parity, visible text, explicit locales and English/unknown-key fallback. | 40-80 |
| `tests/integration/settings-store.test.ts` | Exercise revision serialization, precondition conflicts, failure/read-back and restart with controlled storage. | 90-170 |
| `tests/integration/settings-runtime.test.ts` | Exercise gate failure, sender and message rejection, subscription, stale response and disconnect through fake browser ports. | 100-180 |
| `tests/integration/manifest.test.ts` | Parse both production manifests and verify privileges, runtime entries and MV3 output. | 45-75 |
| `tests/e2e/extension-fixture.ts` | Open isolated Playwright Chromium profiles for named built targets and discover extension pages. | 45-85 |
| `tests/e2e/locale.spec.ts` | Exercise English under a Chinese host locale, cross-page live switching, restart/reopen persistence and recovery in actual extension pages. | 75-145 |

After implementation, append actual commands, observed results, package versions and any deviations to the existing ADR, compatibility and continuity files. Capture local or CI test output and screenshots as evidence outside the source tree unless a tracked project artifact is explicitly needed. Exempt generated `pnpm-lock.yaml`, `.wxt/`, `.output/`, `node_modules/` and test outputs from the handwritten-size scan.

## Public interfaces and import direction

| Boundary | Contract |
| --- | --- |
| Preferences and storage | `UiLocale = 'en' or 'zh-CN'`. Store one `SettingsRecordV1` with `schemaVersion: 1`, a safe nonnegative integer `revision` and `preferences: { uiLocale, universalMode }`. Absence yields English, `false` and revision 0 without background writes. A valid v1 record missing the boolean resolves to `false`. Reject unsupported versions, an unsafe revision or invalid/unrecognized fields into a redacted recovery result and preserve the original stored value. There are no deployed older schemas. Add only real schema migrations, with deterministic tests, when a candidate actually changes version. |
| Storage owner | A narrow `SettingsStorage` port reads unknown data and writes a validated complete record. The worker's `SettingsStore` owns read/modify/write sequencing. Gate startup access, read persisted state inside the serialized mutation, match the expected revision, validate the resulting record, write one key and read back before confirming. A stale, failed or uncertain update returns a typed status and never triggers automatic reset or retry. |
| Runtime | One versioned `settings` port for the expected first-party popup and Options pages. Verify browser-provided sender ID, exact extension page URL and origin when supplied, and reject unrelated or nested contexts before handling a request. Both pages can read and subscribe. Only Options can send `settings.update`. Requests carry a bounded ID, expected revision and an explicit `uiLocale` patch. Responses carry a redacted status or `SettingsView` with the applied revision and UI locale. A verified write publishes a redacted `settings.changed` event. Unknown request types, fields or versions, including a phase-ineligible Universal Mode mutation, fail before storage access. |
| UI client | `getSettings()`, `updateLocale(uiLocale, expectedRevision)` and `subscribe(listener)`. Consume authoritative snapshots and ignore older ready revisions. Re-read on reconnect or visibility/focus after channel loss, with bounded event-driven recovery. Do not auto-resend a mutation or keep a worker alive with a heartbeat. |
| Locale renderer | `MessageKey` derives from the English catalog. `renderMessage(locale, key)` selects the locale, then English, then stable plain English recovery copy. A typed catalog plus runtime tests cover parity. Localize visible text, accessible names and status and set the page `lang`. Introduce interpolation, plurals or formatting through this owner when first needed. |

Entry points import UI composition or worker wiring. UI depends on the client and catalogs. Client and worker depend on the shared wire types and their separate browser connection responsibilities. The worker depends on the settings store and storage implementation. The settings store depends on the owned port and pure schema. Trusted storage implements the port via a type-only import. Schema and catalogs have no runtime/browser imports. Keep the raw settings store out of UI bundles. Translation Core and Website Integration gain no source or dependencies in this plan. Avoid barrel re-exports and enforce import direction in review.

## Implementation order and verification

| Order | Work | Commands or evidence |
| --- | --- | --- |
| 1 | Create package, Node/pnpm policy and build/lint/test configuration. Resolve the lock and prove a fresh install. | `node --version`, `pnpm --version`, `pnpm install --no-frozen-lockfile` for the initial lock and `pnpm install --frozen-lockfile` from a clean checkout. Compare the manifest and exact direct pins. |
| 2 | Build pure preferences, schema, catalogs and fallback. Then implement the single-writer store with a fake storage port. | `pnpm test` and `pnpm exec vitest run tests/integration/settings-store.test.ts`. Check defaults, conflict, omitted boolean, unsupported schema, failed write, read-back and restart. |
| 3 | Compose startup access protection and the authenticated worker/client. Register connection handlers synchronously and await the storage gate before touching persistent values. Wire the two React entrypoints. | `pnpm prepare:extension` (runs `wxt prepare`), `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm exec vitest run tests/integration/settings-runtime.test.ts`. Verify fail-closed gate, exact sender boundary, redaction and stale/invalid messages. |
| 4 | Build both official targets and verify output. | `pnpm build:chrome` (`wxt build -b chrome --mv3`) and `pnpm build:edge` (`wxt build -b edge --mv3`). Review `.output/chrome-mv3/manifest.json` and `.output/edge-mv3/manifest.json` with `pnpm test:integration`. Assert the MV3 worker, popup and Options entries, exact `storage` permission and absence of host grants, page scripts, Commands and external message declarations. |
| 5 | Run the browser suite, screenshot checks and basic CI. | `pnpm exec playwright install chromium` locally, `pnpm exec playwright install --with-deps chromium` on the Linux CI runner and `pnpm test:e2e`. CI runs format, lint, typecheck, unit, both builds, integration and E2E from a frozen install. Load each named artifact through the matching installed Chrome/Edge extension management UI and record the actual versions. Capture Options/popup screenshots in both locales and check focus, narrow layouts and recovery. |
| 6 | Verify and hand off. | Run the repository's handwritten source scan, including WXT entries and the declared exclusions. Review the full inventory, dependency/import directions, emitted permissions and sanitized evidence. Record actual commands/results in the task board and continuity files. |

Playwright's bundled Chromium persistent context verifies each artifact deterministically. Branded-browser verification uses separate isolated profiles and the browser's load-unpacked path. Track those results independently. Keep worker wake, fresh persisted reads and blocked lower-trust storage access visible. See [Playwright extensions](https://playwright.dev/docs/chrome-extensions) and [WXT browser targeting](https://wxt.dev/guide/essentials/target-different-browsers.html).

## Decision, risks and remaining gates

- **Scope recommended.** Build the narrow settings scaffold. Proving trust, upgrade and i18n first limits migration cost when Provider configuration and site features are introduced. A tooling-only scaffold can postpone settings and locale but leaves the contracts and real browser behavior untested. Waiting for every authenticated and hosted probe delays this independent work.
- **Compatibility.** Tailwind and the generated JS/API usage constrain the common browser floor. Test the installed Chrome and Edge builds first and then an older candidate before setting package minimum-version metadata. Stop if WXT's types, native dependencies or generated bundle conflict with the approved pins. Request approval for a material dependency or architecture change.
- **Settings integrity.** `chrome.storage.local` access restrictions apply to the whole area, with startup and update behavior still to verify. A worker restart can interrupt an update acknowledgement. A fresh read is authoritative. Keep credentials out of this slice and test failed writes and access initialization independently before expanding the store. [ADR-006](../architecture/ADR/0006-settings-and-api-keys.md)
- **Subsequent validation.** Real site composer, context and write/Undo checks need authenticated test sessions in P1-02. A consented hosted configuration, exact optional Provider grant behavior and additional measured limits remain P1-03. Browser command, interactive permission, editor and Universal Mode dispatch validation remain P1-01/P1-07. P1-04 and P1-05 include completed-artifact checks within Phase 2. P6-03 owns the user-facing Universal Mode switch. Review the [task board](TASK_BOARD.md).
- **Approval.** Authorize the proposed P2-01/P2-02 files, pins, minimal UI slice and verification. Product scope and disclosed data remain governed by the PRD. This plan remains proposed until the owner approves it.

## Owner approval and delivery - 2026-12-14

The owner approved the proposed scope and dependency pins for P2-01 and P2-02. All 38 listed paths are present. The [verified implementation](PHASE_2_VERIFICATION.md) and the [task board](TASK_BOARD.md) govern current status. The document above preserves the plan as submitted for review.
