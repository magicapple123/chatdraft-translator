# Phase 4 Browser Runtime Bridge Module Plan

**Approved and verified in the MV3 fixture.** 2026-12-14. P4-04 connects the verified content and worker modules in a test-only MV3 package. ADR-002 and ADR-008 govern the boundary. The slice exercises parts of TC-04, TC-05, TC-06, TC-08, TC-15, TC-20 and TC-21.

## Scope

Prove one translation from an explicitly authorized synthetic page to a fixture Provider and back to the exact participating editor. Exercise cancellation on worker loss, local invalidation and reconnect. Use the current WXT production package for regression checks and a separate fixture package for the new runtime path. The fixture uses one loopback page origin and a loopback Provider with synthetic credentials. The existing product scope governs settings, real Provider authorization and disclosure, native Commands, popup routing, real sites and release. Each retains its own milestone and acceptance evidence.

## File responsibilities

| File | Responsibility | Estimate |
| --- | --- | ---: |
| `src/runtime/translation-wire.ts` | Own the versioned, size-bounded envelopes and stable refusal/status codes for a single document port. | 125–210 lines |
| `src/runtime/translation-worker.ts` | Accept a vetted document invitation and port, recheck authorization and route accepted task operations through the existing manager. Cancel on disconnect or invalidation. | 130–220 lines |
| `src/runtime/translation-document.ts` | Own the document-side connection and correlate permitted progress, complete outcomes and failure with the invitation and task. | 110–185 lines |
| `src/website-integration/editor/editor-task.ts` | Own local draft-task currency, preview confirmation, commit and Undo using existing editor operations and the scope lifetime. | 105–170 lines |
| `tests/fixtures/translation-runtime/worker.ts` | Wire the trusted MV3 fixture, one-use invitations, synthetic access and disclosure controls, trusted storage and a controllable loopback Provider. | 80–150 lines |
| `tests/fixtures/translation-runtime/content.ts` | Bind the one authorized document and exercise Instant, Preview, cancellation and Undo on its synthetic native editor. | 70–120 lines |
| `tests/fixtures/translation-runtime/harness.ts` | Create the fixture package and loopback resources in new output paths. Load and control disposable browser profiles and worker restarts. | 100–180 lines |
| `tests/e2e/translation-runtime.spec.ts` | Verify the extension channel end to end, including confused sender, malformed payload, disconnect, stale writes and credential separation. | 160–250 lines |

## Contracts and dependencies

- The wire module validates a short-lived invocation ID, task ID, draft, selected path and bounded context. It exposes only status, bounded progress and completed results or a stable refusal. A generic invocation requires omitted context. A dedicated fixture verifies the selected message envelope without introducing a real site selector. The worker derives tab, frame and document provenance from the browser-provided sender and binds it to the invitation. The worker consumes invitations once. It rejects replay, mismatched sender metadata and unsupported messages before starting a request.
- The worker owns trusted Provider configuration, access and disclosure validation, and final request dispatch. Check gates at admission and immediately before egress, and revoke matching active requests. Cancel on port disconnect. New workers start with no in-flight invitation or task. The content side retains no credential or request destination and cannot use a new connection to resume a lost task.
- The local editor task owns the current task ID and pairs its snapshot with the runtime outcome. Only a matching complete result may reach the existing write guard. Preview confirmation and Undo use the same binding and access state. Scope invalidation clears Preview and Undo and makes any later result inapplicable. A disconnected worker releases its counterpart's pending state without saving drafts.
- Runtime document and worker modules depend on the wire contracts and existing translation types. The worker composes the task manager. The editor-task module depends on editor primitives and type-only task contracts. Fixture entrypoints compose those capabilities. Core, editor and wire do not import the fixture, React or WXT. Shared types live where the contract is owned, leaving the graph without cycles.

## Implementation order and checks

| Stage | Work and verification |
| --- | --- |
| 1 | Define bounded schemas and local editor-task ownership. Run pnpm typecheck and the three Phase 4 fixture areas with pnpm test:e2e --workers=1. |
| 2 | Compose worker and document handlers. Verify accepted and rejected port paths through the new runtime fixture. Run pnpm test --maxWorkers=1 and pnpm test:integration --maxWorkers=1. |
| 3 | Build the test-only MV3 package at a fresh output path. Run pnpm exec playwright test tests/e2e/translation-runtime.spec.ts --workers=1 --output with a fresh short directory in Chromium and both installed branded browsers. Use exact sender/document matching, lost port and worker restart, grant/disclosure refusal before a request, re-enable, simultaneous inputs, stale result, truncated stream, unchanged draft, preview and Undo cases. |
| 4 | Run pnpm format:check, pnpm lint, pnpm typecheck, both production builds and full browser regressions. Compare manifests and package hashes against clean pre-change builds. Scan source sizes and imports. |

For branded tests, report the supported test extension loader separately from actual browser Commands and permission UX. Keep all requests synthetic. The failure policy is to require a new explicit invocation after stale browser provenance or an unexpected disconnect. Document any browser default that needs a later test and keep production claims tied to the relevant acceptance gate.

## Implementation and verification

The eight files in the approved inventory were added. The worker issues one-use invitation and task UUIDs with a 10-second admission window. It matches the browser-supplied sender extension, active document lifecycle, tab, frame, document ID, URL and origin to the invitation. A valid attach consumes the invitation. Start is restricted to the admitted path and issued task ID and repeats the current authorization check before calling the task manager. The Provider's privileged authorizer checks the exact configured destination before fetch. A draft envelope allows up to 16,384 UTF-16 code units and a dedicated capture allows up to 50 entries including the quote. The existing core still determines usable model budget. The Universal path requires omitted context.

The document validates replies, correlates them with one local snapshot, and passes only a completed outcome to the guarded transaction. Preview waits for confirmation. Progress never changes the editor. One active port per composer carries progress through completion and stays bound to its Preview or Undo lifetime. Superseding one composer, invalidating a route, or losing a connection cancels that route. Under worker termination the connected document discards pending work and Undo and requires a fresh invitation. The fixture asserted zero form submissions in every case.

The test harness uses two disposable loopback endpoints and a generated synthetic credential. It attempts restricted storage access from the injected content script and checks that only the expected Provider listener sees the credential. Source permission and disclosure changes are fixture controls. The browser manifest grants the loopback host to the test extension. Production optional grants and the first-transfer user experience need their own runs.

| Command or procedure | Actual result |
| --- | --- |
| Node 24.24.0 and Corepack pnpm 12.29.0 with `pnpm install --frozen-lockfile` and `pnpm prepare:extension` | Passed in a fresh verification copy. The lockfile hash matched. |
| `pnpm format:check`, `pnpm lint` and `pnpm typecheck` | Passed with strict typing. |
| `pnpm build:chrome` and `pnpm build:edge` | Passed. Both settings artifacts matched the P4-02/P4-03 clean baseline by path and SHA-256, eight files per target. |
| `pnpm test --maxWorkers=1` and `pnpm test:integration --maxWorkers=1` | 145 unit and 57 integration checks passed, including packaged manifests. |
| `pnpm test:e2e --workers=1 --output <fresh-short-path>` | 118 passed with bundled Chromium across the original and new suites. |
| Set `CHATDRAFT_TEST_BRANDED=1` and run `pnpm exec playwright test tests/e2e/translation-runtime.spec.ts --workers=1 --output <fresh-short-path>` | 11 passed in Chrome 158.0.8127.109 and 11 in Edge 159.0.4402.55. Loaded the isolated test package with browser-session `Extensions.loadUnpacked`. |
| `check_file_sizes.py . --soft 300 --hard 500 --entry-max 100 --ext .ts,.tsx,.mjs,.html,.css --lang en --top 10` and manual WXT entrypoint review | Exit 0. 85 scanned, up from 77. Zero files over 300 or 500. The five production entry files have 12 to 20 lines. The test worker and content bundles compose synthetic authority and fixture controls and cross the 100-line review mark. They are outside the production entry graph. |
| Parse static relative imports with the TypeScript preprocessor and check forbidden Website Integration and Core imports | 47 production modules, no cycle or prohibited layer dependency. |

An early restart test timed out because Playwright reused its service worker handle. The passing run verifies a new in-memory boot UUID after closing the DevTools target and opening a test-only wake page. The server observes the original stream closing. The completed translation stays in the first editor and its Undo expires. The second editor retains its draft until a new invitation succeeds. An initial lint run flagged an empty Playwright fixture parameter pattern. The final harness uses the browser fixture name in its test package directory and passes lint.

The scanner excludes build output, dependencies, generated declarations, browser artifacts, lockfiles, Git metadata and non-source types. No source was removed, no new dependency was added and no size exception was needed. The test package does not use hosted credentials. The packaged application still exposes settings. Native Commands, actual permission prompts, final desktop focus and the five authenticated live sites retain their acceptance gates.
