# Translation style and context settings verification

December 14, 2026. P6-01B, FR-005 and FR-006. The owner authorized the [file-level style and context settings plan](PHASE_6_STYLE_AND_CONTEXT_PLAN.md). Local development version 0.0.1 is available under `.output/p6-style-context-0c8b3b`.

## Delivered

- Options uses Natural by default and exposes all six built-in styles and a separate custom instruction. The selected style is independent of the saved custom guidance. A built-in sends its own fixed instruction. A selected custom style adds the validated guidance.
- Dedicated context preferences default to 10 recent messages and 2,000 estimated tokens. The editor accepts 0–50 messages and 0–4,000 estimated tokens. A zero value suppresses selection. Existing byte and model-window budgets still apply when a dedicated collector is wired.
- The version-four envelope applies the new defaults when reading versions 1–3. A successful settings mutation writes the migrated envelope and retains the existing revision rules. Version-three Provider ID, revision, credential, default selection and exact endpoint acknowledgement are preserved. An older configuration without an acknowledgement continues to require confirmation.
- Universal Mode snapshots the style when the trusted worker starts the request. A preference save during streaming applies to a later invocation. The recorded request sends empty conversation context even at the maximum configured limits. The context selector and plaintext or Slate editor eligibility have independent ownership.
- Receiving-endpoint disclosures in both locales mention the draft, style and selected context. Only the trusted Options view carries saved custom guidance as a configuration field.

## Verification

| Run | Result |
| --- | --- |
| `corepack pnpm install --offline --frozen-lockfile` | Passed from clean copies with Node.js 24.24.0 and Corepack pnpm 12.29.0. |
| `corepack pnpm run typecheck`, `corepack pnpm run lint`, `corepack pnpm run format:check` | Passed after WXT generated its types. |
| `corepack pnpm run test --maxWorkers=1` and `corepack pnpm run test:integration --maxWorkers=1` | 174 unit and 67 integration tests passed. |
| `corepack pnpm run test:e2e --workers=1 --output <fresh-short-path> --reporter=dot` | 154 passed across the Chrome and Edge artifact projects in Playwright-managed Chromium. Four cases cover the new setting workflow and on-wire prompt content. |
| `corepack pnpm run build:chrome` and `corepack pnpm run build:edge` | Both passed. Independently rebuilt packages matched all 13 paths and file SHA-256 hashes for each target. |
| Compact Options visuals | Screenshots reviewed at 320 CSS pixels in English and Simplified Chinese. The bilingual settings test checks persistence, bounds and compact layout. Synthetic captures are in the development output's `review` folder. |
| Source size | The preferred scanner reported zero files over 300 or 500 lines and zero entrypoint warnings. Dependencies, generated output, lockfiles, declarations and raster files were excluded. No exception was needed. |

## Native migration observations

In fresh isolated installed-browser profiles, seed a version-three record through the trusted test worker. Include the default Provider, a synthetic key, an exact disclosure, target, mode and opt-in setting. Read through Options, select a new style and save. Confirm schema 4, the next revision, preserved Provider data and acknowledgement, and the saved style after reload. Chrome 158.0.8127.109 and Edge 159.0.4402.55 passed. A similar Chrome probe with the archived version-three package read seeded version-two data and wrote version 3 through Options. There was no Provider request for these probes.

A separate same-ID Edge test used two preserved unpacked fixture directories at one development install path and instrumented each worker with a build marker. The old worker remained active after the package change. An explicit runtime reload started the marked new worker, and Options persisted v4 with credentials and destination acknowledgement intact. Chrome also retained the seeded records and initially served the prior worker after the manifest update. The Chrome driver could not reopen Options after the explicit reload. Keep Chrome same-ID activation and both store update gates open.

## Scope limits

The development slice covers editing and persistence, active style selection, and Universal Mode egress on synthetic pages. The dedicated context limits will take effect through the approved site adapter routes. The live [Discord structure observation](DISCORD_CHANNEL_OBSERVATION.md) has a separate acceptance matrix for editing, quote capture, account and conversation variants, and browser coverage.

## File inventory

- Created (7). `docs/development/DISCORD_CHANNEL_OBSERVATION.md`, `docs/development/PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md`, `src/settings/translation-customization.ts`, `src/ui/TranslationCustomization.tsx`, `tests/e2e/customization-settings.spec.ts`, `tests/integration/customization-settings.test.ts`, `tests/unit/customization-record.test.ts`.
- Modified implementation (10). `src/i18n/en.ts`, `src/i18n/zh-CN.ts`, `src/runtime/settings-protocol.ts`, `src/runtime/universal-invocation.ts`, `src/settings/settings-record.ts`, `src/settings/settings-store.ts`, `src/settings/translation-preferences.ts`, `src/translation/context-budget.ts`, `src/translation/styles.ts`, `src/ui/Options.tsx`.
- Modified verification (6). `tests/e2e/locale.spec.ts`, `tests/e2e/translation-settings.spec.ts`, `tests/fixtures/translation-runtime/harness.ts`, `tests/integration/settings-runtime.test.ts`, `tests/integration/settings-store.test.ts`, `tests/unit/settings-record.test.ts`.
- Modified documentation (16). `README.md`, `README.zh-CN.md`, `docs/architecture/ADR/0003-website-adapters.md`, `docs/architecture/ADR/0005-context-and-token-budget.md`, `docs/architecture/ADR/0006-settings-and-api-keys.md`, `docs/architecture/API_CONTRACTS.md`, `docs/architecture/TDD.md`, `docs/development/CHANGELOG.md`, `docs/development/CURRENT_STATE.md`, `docs/development/HANDOFF.md`, `docs/development/IMPLEMENTATION_PLAN.md`, `docs/development/PHASE_6_STYLE_AND_CONTEXT_PLAN.md`, `docs/development/TASK_BOARD.md`, `docs/quality/COMPATIBILITY.md`, `docs/quality/TESTING.md`, `docs/security/PRIVACY.md`.

The 65 production modules had no local import cycles or forbidden Translation Core or Website Integration imports. The four handwritten browser entrypoints ranged from 11 to 28 lines. No source files were removed and the dependency and permission manifests were unchanged.
