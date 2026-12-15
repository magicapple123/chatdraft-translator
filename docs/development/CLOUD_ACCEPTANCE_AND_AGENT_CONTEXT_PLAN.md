# Cloud Acceptance and Executable Agent Context Plan

Status: implemented · 2026-12-16 · branch `feature/cloud-acceptance-agent-audit` (from `feature/instagram-context` at `5ab82aa`).

## Objective

The owner asked for two connected outcomes:

1. Use GitHub-hosted CI to demonstrate that supported usage scenarios install and work, and that all current user-visible features still operate. Cover installation, settings, both dedicated sites, conversation context, selection, Universal Mode, preview/instant replacement, Undo, locale, shortcuts and the Provider test path.
2. Audit all agent-facing prose (AGENTS.md, architecture/specification/state docs; no dedicated skills or Cursor rules exist) and replace enforceable instructions with types, lints, executable checks and tests. Measure the context-window cost before and after and keep only text that cannot be enforced.

## Constraints

- No production behavior, permissions, privacy promise, provider configuration or manifest change.
- Do not alter `main`, the 0.1.0 GitHub Release, the pending Microsoft Edge Add-ons submission, or the live privacy policy. This branch is for the next release and is not itself a release.
- Cloud tests use synthetic fixture pages and a loopback Provider. They cannot authenticate to Discord/Instagram or call a real external Provider. Store installation is external and remains manual; the cloud suite installs the built extension with the same unpacked-package path a reviewer uses (via the browser CDP extension loader).
- Keep test and release evidence truthful: distinguish Chromium harness, branded Chrome/Edge installation, live-site, and live-Provider evidence.
- New scripts and tests remain under the 300-line preference; no test weakening, skips or lint suppressions.

## Workstream 1 — cloud installed acceptance

| Area | Planned files | Responsibility | Verification |
| --- | --- | --- | --- |
| Branded installation plumbing | `tests/e2e/extension-fixture.ts`, `tests/fixtures/translation-runtime/packaged.ts`, `tests/fixtures/extension-source.ts`, `playwright.config.ts` | In `CHATDRAFT_TEST_BRANDED=1` mode use real Google Chrome for `chrome-mv3` and Microsoft Edge for `edge-mv3`, loading unpacked builds through CDP `Extensions.loadUnpacked` after removing Playwright's default `--disable-extensions`. Preserve existing Chromium paths and restart support. Allow installing the extracted release archive via `CHATDRAFT_TEST_EXTENSION_ROOT`. | Focused branded settings, restart, Discord and Instagram cases; then the full suite in Chrome and Edge. |
| User-visible scenario ledger | `tests/scenario-manifest.json`, `tests/unit/scenario-manifest.test.ts` | One machine-readable scenario per user-visible flow, with PRD/case references and exact file + title selectors for existing E2E tests. | Manifest test resolves selectors against Playwright `--list`, requires all requirement groups and both projects, and rejects unknown selectors. |
| Scenario result report | `scripts/verify-scenario-results.ts`, `tests/unit/scenario-results.test.ts`, `scripts/run-branded-e2e.ts` (or config) | Parse Playwright JSON results, fail if any scenario lacks a passing test in Chrome or Edge, write a compact Markdown table for the Actions summary/artifact. | Positive and negative fixture reports; real post-run reports from both CI jobs. |
| Package install evidence | `package.json` (`package:chrome`, `package:edge`), workflow extraction step | Build WXT ZIPs, extract them to an install root, run the full branded suite against that extracted package rather than the working `.output` directory. | ZIP listing; branded job log shows `CHATDRAFT_TEST_EXTENSION_ROOT`; scenario report. |
| GitHub workflow | `.github/workflows/ci.yml`, README pair, TESTING, COMPATIBILITY | Add a `branded-installed` job on Ubuntu with Chrome and installed Edge, running the complete E2E suite in real brands from extracted archives; run the scenario report after both E2E jobs; upload report artifacts; add static agent gates to the verify job. | Hosted workflow run on the branch; logs, summaries, artifact metadata. |

## Workstream 2 — executable agent context

| Area | Planned files | Responsibility | Verification |
| --- | --- | --- | --- |
| Slim agent entry | `AGENTS.md` | Keep only intent, owner-approval boundaries and pointers to generated context, executable gates and task-selected docs. Remove start-reading requirements for 400 KB of history. | Byte budget and required-link assertions in agent-contract test. |
| Generated context | `scripts/agent-context.ts`, `docs/agent/CONTEXT_MAP.md` (or JSON), `docs/development/RELEASE_STATUS.json`, `scripts/verify-agent.ts` | `pnpm agent:context` prints live branch/HEAD/dirty state, version, supported-site registry, release facts, gate commands and reading routes. `pnpm verify:agent` runs the authoritative local gate sequence. | Deterministic JSON mode test; docs coverage validation; script executes. |
| Import boundaries | `scripts/check-import-boundaries.ts`, `tests/unit/import-boundaries.test.ts` | AST-based architecture lint replacing prose boundary rules; current tree clean, deliberate violations fail. | Unit fixtures plus CLI on repo. |
| Documentation integrity | `scripts/check-doc-links.ts`, `tests/unit/doc-links.test.ts` | Check all relative links/images and GitHub heading anchors across agent-facing Markdown; fix the known TASK_BOARD anchor; tests for duplicate headings and code-fence exclusions. | CLI on repo; negative fixtures. |
| Contract guard | `scripts/check-agent-contract.ts`, `tests/unit/agent-contract.test.ts` | Assert the slim-context budget, required docs exist, all context-map paths exist and cover every Markdown doc, release state matches package version, required gate scripts exist and CI invokes them, scenario ledger covers the active requirement set. | CLI run and unit tests. |
| Audit evidence | `docs/development/AGENT_CONTEXT_AUDIT.md`, `docs/architecture/ADR/0012-executable-agent-contract.md`, state/handoff/task/changelog records | Record baseline and post-change context cost, conflicts, conversions and limits; record design decision and follow-up commands. | Numbers reproduced by scripts; link checks pass. |

## Implementation order

1. Finish branded fixture support and local Chrome/Edge smoke runs.
2. Add archive-backed install path and cloud workflow; add scenario manifest and result verifier/tests.
3. Add docs/import checkers (independent workstreams), then contract guard and generated context.
4. Rewrite AGENTS.md, add context map, release status and audit report; update state/quality/release-facing development docs.
5. Run static gates, unit, integration, Chromium E2E, full branded E2E from extracted archives, builds and hosted CI. Record exact counts and limits.

## Risks and compatibility

- Branded Chrome/Edge no longer support `--load-extension`; CDP `Extensions.loadUnpacked` with `--enable-unsafe-extension-debugging` and removal of Playwright's default `--disable-extensions` is the supported automation path used by existing local probes. A pipeline that omits either control will report missing service workers rather than false passes.
- GitHub `ubuntu-latest` supplies Chrome; Edge must be installed (Playwright's Edge installer or the Microsoft package). If the runner cannot install or launch either brand, the job must fail visibly, not silently fall back to Chromium.
- Full branded runs take longer than the Chromium run; split E2E by project if needed while keeping scenario coverage in both brands.
- Removing prose from AGENTS does not delete the underlying obligations: every removed enforceable instruction must point to a gate that fails on its violation. Process-only obligations (owner approval, review quality, truthfulness) remain concise prose because no deterministic check can prove them.
- Historical records remain in place for links and auditability but are not part of the mandatory context pack. The context map and `agent:context` make that distinction explicit.

## Acceptance

- `pnpm check:agent`, `pnpm check:imports`, `pnpm check:docs`, all existing checks and both builds pass.
- Full Chromium suite passes (310 cases: 155 titles across both build projects).
- Full real-Chrome and real-Edge suite passes from extracted WXT archives; scenario report confirms every manifest scenario for both brands.
- Hosted GitHub Actions run is green on the branch; logs/summary/artifact show counts and browser versions.
- Agent context is self-serve and measurably smaller; audit report describes before/after and what remains prose-only.

## Owner follow-up — automation-sync rule · 2026-12-16

The owner asked that future AI-led updates keep the acceptance automation in step with the product rather than letting it lag. This is an owner decision because compliance for new behavior cannot be fully machine-proven; structural drift can be checked.

| File | Change | Verification |
| --- | --- | --- |
| `AGENTS.md`, `docs/agent/CONTEXT.md`, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md` | Add the standing rule and a concrete change-to-automation map; require same-change updates and explicit gap reporting. | Contract budget/link gates; review of the rule. |
| `scripts/check-agent-contract.ts`, `tests/unit/agent-contract.test.ts` | Check each gate in its declared CI job, require `check:*` scripts in the gate registry, and require scenario verification in both E2E jobs; add negative fixtures. | `pnpm check:agent`, `pnpm test`, deliberate-drift tests. |
| Audit, testing, changelog and state records | Measure the post-rule context size and record the new evidence and limits. | `pnpm check:docs`, `pnpm check:agent`. |

Outcome (2026-12-16): implemented on commit 1d71f77; local `pnpm verify:agent` and `pnpm test:e2e:branded` passed, and hosted run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) passed both jobs with 25/25 scenarios and 310/310 executions per artifact. 0.1.0 and `main` remain untouched.
