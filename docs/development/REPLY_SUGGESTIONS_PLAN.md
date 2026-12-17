# Reply Suggestions Implementation Plan

Feature: experimental reply suggestions (`suggest-reply`, default `Ctrl+Shift+7`) for dedicated Discord and Instagram composers. Requirements source: owner execution prompt (2026-12-17). This record owns the file-level plan and the verification log.

## Scope and guardrails

- Explicit shortcut only; no message send/submit; never click Send or press Enter.
- Dedicated paths only (no Universal Mode fallback, no other sites); reply suggestions always use the whole focused composer text and ignore active text selection / selection-translation settings.
- Requires conversation context enabled with positive message and token limits.
- Provider receives only the reply request, the active chat context window, target language, style guidance and (rephrase only) the previous suggestion.
- Outcomes: `choose-candidates` (exactly 3 suggestions, draft unchanged until the user picks one) and `direct-replace` (replace draft; pressing again on the unchanged suggestion rephrases with the previous suggestion).
- Undo keeps the existing single-step verified replacement rule.

## Waves and files

### Wave 0 — plan, ledger, evidence directories
- `docs/development/REPLY_SUGGESTIONS_PLAN.md`, `.workbuddy/handoff/REPLY_SUGGESTIONS_PROGRESS.md`.

### Wave 1A — engine, protocol v3, editor
- New `src/translation/reply-suggestion-prompt.ts`, `reply-suggestion-parse.ts`.
- New `src/website-integration/editor/editor-task-contract.ts`.
- Changed `prompt-composer.ts`, `context-processor.ts`, `styles.ts`, `task-contract.ts`, `task-manager.ts`, `translation-wire.ts`, `translation-document.ts`, `translation-worker.ts`, `draft-transaction.ts`, `editor-task.ts`.
- Unit tests: `tests/unit/reply-suggestion-{prompt,parse,task,editor}.test.ts`.

### Wave 1B — settings v11, shortcut, i18n
- Changed `settings-record.ts`, `translation-preferences.ts`, `settings-migrations.ts`, `settings-store.ts`, `wxt.config.ts`, `shortcut-test-protocol.ts`, `shortcut-assignments.ts`, `i18n/{en,zh-CN,en-shortcut,messages}.ts`.
- New `src/ui/settings/ReplySuggestionSettings.tsx`; changed `ContextSettings.tsx`, `ShortcutSettings.tsx`.
- Tests updated for schema v11 and the new shortcut; integration `tests/integration/reply-suggestion-settings.test.ts`.

### Wave 2 — runtime, overlay UI, fixtures
- New `src/runtime/{universal-command,universal-runner}.ts`, `src/ui/{universal-panel-types.ts,universal-panel-view.tsx,universal-suggestion-panel.tsx}`.
- Changed `universal-{configuration,invocation,action,document,result-renderer}.ts`, `src/ui/UniversalControls.tsx`, `src/ui/universal-panel.css`.
- Fixtures: `tests/fixtures/translation-runtime/{packaged,worker,content}.ts`.

### Wave 3 — E2E, scenarios, docs, gates
- New E2E: `tests/e2e/reply-suggestion-settings.spec.ts`, `tests/e2e/reply-suggestions.spec.ts`.
- Adapt existing E2E to protocol v3 and schema v11.
- Update `tests/scenario-manifest.json`, `tests/unit/agent-contract.test.ts` counts, `docs/quality/TESTING.md`.
- Docs: PRD (FR-021), API_CONTRACTS, TDD, INTERACTION_SPEC, UI_GUIDELINES, PRIVACY, TESTING, CHANGELOG, READMEs, CURRENT_STATE, HANDOFF, TASK_BOARD.
- Gates: format, lint, typecheck, sizes, imports, docs, agent, unit, integration, builds, full E2E, `pnpm verify:agent`, `pnpm verify:scenarios`.

### Wave 4 — live Edge verification and final report
- Rebuild Edge output, reload unpacked extension, verify on live Discord and Instagram with the real DeepSeek provider, restore prior settings, write evidence notes and `.workbuddy/handoff/REPLY_SUGGESTIONS_FINAL_REPORT.md`.

## Verification log

See `.workbuddy/handoff/evidence/reply-suggestions/` for raw logs and screenshots; final outcomes are recorded here after the gates run.

### Decision record (owner prompt, 2026-12-17)

- New experimental browser command `suggest-reply`, default `Ctrl+Shift+7`, description `Suggest a reply`; it is explicit user action only and never sends or submits.
- Eligible composers: dedicated Discord server channel and Instagram DM only, both enabled and authorized, with conversation context enabled and both limits greater than zero. Universal Mode, ordinary pages and other dedicated sites are not eligible; reply suggestions use the whole focused composer text and ignore an active text selection or selection-translation setting.
- Composer text is the reply request. The Provider receives only the request, the active bounded context window, the target language, the current style guidance and — solely when rephrasing an unchanged previous direct suggestion — that previous suggestion. No new storage, permissions, dependencies or egress destinations.
- Settings schema v11 adds `replySuggestionsEnabled` (default false) and `replySuggestionMode` (default `choose-candidates`; alternative `direct-replace`), migrating v1–v10 with reply suggestions off.
- Translation protocol v3 adds `operation`, `request`, `previousSuggestion`, terminal `suggestion-direct` / `suggestion-candidates` and failure `NO_CONTEXT`; shared runtime adds `universal.suggest`.
- Failures, cancellation, stale state and malformed replies preserve the draft; Undo remains one-use and verified. No message was sent and the frozen 0.1.0 package, tag, release, store submission and live privacy policy were not touched.

### Gate outcomes

| Command | Outcome |
| --- | --- |
| `pnpm build:edge` (before live run) | Passed; rebuilt `.output/edge-mv3` reloaded in installed Edge. |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed after final documentation and source state. |
| `pnpm check:sizes`, `pnpm check:imports`, `pnpm check:docs`, `pnpm check:agent` | Passed. |
| `pnpm test` | 32 files, 334 tests passed. |
| `pnpm test:integration` | 14 files, 88 tests passed. |
| `pnpm exec playwright test --workers=2 "--reporter=line,json"` | 346 passed (173 per Chrome/Edge target, 3.0m). |
| `pnpm verify:agent` | Exit 0; full output in `.workbuddy/handoff/evidence/reply-suggestions/verify-agent.log`. |
| `node scripts/verify-scenario-results.ts --results test-results/playwright-results.json --label "Local reply suggestions run 2026-12-17" --out .workbuddy/handoff/evidence/reply-suggestions/scenarios-report.md` | PASS: 29/29 scenarios, 346/346 executions, 173 selectors; report in `scenarios-report.md`. |

Not run for this feature: hosted CI, installed-browser branded E2E, dependency audit beyond the unchanged lockfile, and new Chrome/IME/zoom/screen-reader live checks. The live evidence is recorded in the untracked `NOTES.md` and `ACCEPTANCE.md`.

### Rework log

- Initial full `pnpm verify:agent` failed at `pnpm lint` because local handoff helper `.mjs`/`.ps1` scripts under untracked `.workbuddy/handoff/work/` were picked up by `eslint .`; the helpers were moved outside the repository to `%TEMP%\chatdraft-reply-suggestions-live`, `pnpm lint` passed alone, and the full gate was rerun.
- Live rephrase initially returned wording too close to the first suggestion because Discord and Instagram binders generated a new random `visitId` per visit, invalidating the suggestion-rephrase match; both binders now cache a stable `visitId` per document/route with a `WeakMap`, and the live rephrase returned visibly different wording.
- A real-site candidate click was refused when a Playwright page screenshot preceded it; live screenshots switched to OS screen capture and foreground native input, after which candidate selection succeeded. The root cause was not fully isolated; this is a verification-harness workaround only and does not affect the shipped flow.
- The original Edge window was temporarily maximized because the saved narrow window left the Discord composer at zero width; the original window bounds were restored after the run.
### Independent review rework · 2026-12-17 evening

- Added the missing Experimental badge to the Reply suggestions group in Experiments and asserted it in settings E2E in both locales.
- Corrected documentation that incorrectly said selections or selection translation block reply suggestions: reply suggestions always use the entire focused composer text and ignore active text selection; added packaged E2E coverage for an active Slate selection and updated the scenario manifest to 29 scenarios / 173 selectors (346 executions across Chrome and Edge).
- Made Escape dismiss the candidate panel even while focus remains in the composer (document-level trusted keydown listener); E2E presses Escape with the composer focused.
- Tightened suggestion parsing to reject invisible-only direct or candidate output and gave custom reply styles reply-specific default-tone guidance; unit tests extended.
- No new permission, dependency, storage key, egress destination or send path was added; public privacy policy, store status and 0.1.0 frozen artifacts remain untouched.

### Supported-sites row follow-up · 2026-12-17

- Extracted the Conversation context supported-sites row into shared `SiteSupport` (`src/ui/site-mark.tsx`) and reused it in the Reply suggestions description; site names were removed from that description in en-US and zh-CN, matching the Conversation context copy pattern.
- `reply-suggestion-settings.spec.ts` asserts the accessible `Supported sites` role=img row, Discord/Instagram `SiteMark` titles and absence of site names in both locales; `.site-support` styles replace the context-specific class name.
