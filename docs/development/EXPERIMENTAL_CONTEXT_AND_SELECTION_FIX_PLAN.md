# Experimental context and selection hardening plan

Date: 2026-12-15. Owner request: continue the review follow-up and make conversation context an experimental, default-off setting, with a visible list of adapted sites and site icons in Settings.

This plan is the file-level module plan required by AGENTS.md for a multi-file change. The owner directed this follow-up in the session; implementation proceeds within this scope. Any material change to scope or public behavior needs a new owner decision.

## Objectives

1. Fail closed when Selection translation is on and a non-empty selection exists but its range cannot be mapped reliably. Never silently fall back to whole-field translation with Discord conversation context.
2. Invalidate a Selection translation task when the selected range changes before it is applied or confirmed. Plain text edits already invalidate the task.
3. After replacing a selected substring in a native text control or the supported plaintext editor, place the caret after the replaced span rather than at the end of the whole field.
4. Recheck the one-use claim focus/revision before reading selection or draft bytes.
5. Add a default-off `experimentalContextEnabled` preference (settings schema v8). Conversation context is sent only when it is enabled, the existing context limits allow a non-zero limit, and the path is a non-selection Discord draft.
6. Add a Supported sites section in Settings with the adapted Discord site and its icon (Discord mark), plus an Experimental conversation context section and clear off-state limits.

## Non-goals

- No webpage text selection translation, no dedicated DM or thread support, and no new site adapters.
- No change to the approved provider, permission, storage trust or no-auto-send boundaries.
- No new shortcut. Page-local shortcuts still require an existing injected document.
- No store submission or public push in this slice.

## Required behavior

- When `selectionTranslation` is on and the field has a non-collapsed selection that cannot be mapped, show localized selection guidance and send no request. A collapsed selection still uses the existing whole-field behavior.
- A selection change while a task is waiting, or while Preview is open before confirmation, makes the confirmed write refuse and preserve the current draft. Existing text-edit invalidation remains.
- Selection use always omits conversation context, including Discord, independent of `experimentalContextEnabled`.
- `experimentalContextEnabled` defaults to false in a fresh v8 record and in every migration from v1-v7. Missing/wrong-typed fields fail closed through the existing recovery path.
- With the flag off (or either context limit 0), a Discord request carries an omitted context and no transcript read occurs for the request. Enabling it restores the existing bounded 10-message/2,000-token default and limits.
- Settings shows the Supported sites list with the Discord mark and scope (server channels), and visibly labels conversation context as experimental. The context switch is off by default. Limit inputs are unavailable while the switch is off.
- No new manifest permission, no persistent host access, and no new remote code.

## File-level plan

### New files

- `src/ui/SupportedSites.tsx` (estimated 70-95 lines): data-driven list of adapted sites, accessible Discord mark with `aria-hidden`, name and server-channel scope. Imports only i18n and React; no runtime or network dependency.
- `src/ui/ContextSettings.tsx` (estimated 130-170 lines): Experimental conversation context heading and badge, immediate-save switch, guarded context-limit form (reuses existing limits schema/maximums), localized guidance. Exports one component; receives preferences, disabled, text and save from Options.
- `tests/e2e/context-settings.spec.ts` (estimated 150-220 lines): default-off switch, site icon/list, limit-guard, persistence after reload, both locales at 360 px without overflow; plus packaged behavior that context is omitted when off and restored when explicitly enabled.
- `tests/e2e/selection-safety.spec.ts` (estimated 160-240 lines): selection-change invalidates waiting/Preview for a textarea and plaintext; caret lands after replaced range; unmappable Discord selection sends nothing and shows localized guidance; email whole-field fallback remains. Existing selection happy-path tests stay in `selection-translation.spec.ts` and `discord-selection.spec.ts`.
- `tests/unit/settings-v7-migration.test.ts` (estimated 70-120 lines): v7 -> v8 defaults and preservation; v8 rejects missing/wrong-type field. Existing v6 and older migration tests are updated to v8.

### Modified production files

- `src/settings/translation-preferences.ts` (127 -> ~145): add `experimentalContextEnabled` to the current preference/view/patch schemas and default false; freeze the v7 preferences schema as the migration input.
- `src/settings/settings-record.ts` (224 -> ~255): schema v8, v7 record parser, and v7->v8 migration that sets the new flag false; propagate the new default in all older migrations. No data is lost.
- `src/settings/settings-store.ts` (~15 changed lines): accept and persist the new preference in revisions.
- `src/runtime/universal-configuration.ts` (~1 line): include the context flag in the universal configuration signature so toggling it invalidates old leases and previews.
- `src/runtime/universal-invocation.ts` (~10 changed lines): derive contextMessageLimit only when the experiment is enabled and the existing token limit is non-zero; no permission or routing change.
- `src/runtime/universal-document.ts` (~25 changed lines): add claim/focus recheck before reading selection or draft; handle a discriminated selection result, fail closed on unmappable selections with a localized status; use the selection guard. Existing source-size warning remains a recorded split item; do not add a new responsibility beyond selection guarding.
- `src/runtime/universal-action.ts` (~25 changed lines): export a discriminated selection result (`none`, `range`, `unavailable`) from selection lookup; keep runUniversalTask accepting only a range; no network or state contract change.
- `src/website-integration/editor/text-selection.ts` (~45 changed lines): require the captured range to remain current until replacement; set the caret after the replacement range for native text inputs and the plaintext editor; keep range-only Undo intact.
- `src/website-integration/editor/native-text-control.ts` (~5 changed lines): allow a replacement to set an explicit caret target while keeping the whole-field default.
- `src/website-integration/discord/draft-access.ts` (~25 changed lines): require the Discord selected range to remain current before write; skip that check for internal writes and keep Rest/Undo correct.
- `src/ui/Options.tsx` (~15 changed lines): render Supported sites and the experimental Context section in the Settings section order; pass save callbacks.
- `src/ui/TranslationCustomization.tsx` (~70 changed lines): keep style/custom guidance only, remove context form fields and imports, rename heading/save copy to style-only.
- `src/ui/extension.css` (~20 added lines): experimental badge, supported-site list/icon tile, disabled context form styling; uses existing tokens and reduced-motion rules.
- `src/i18n/en.ts`, `src/i18n/zh-CN.ts` (~20 added/changed keys each): add experimental/site labels and selection-unavailable status; update Discord/context descriptions in both catalogs together.

### Modified tests and fixtures

- `tests/fixtures/translation-runtime/packaged.ts`: write schema v8 with `experimentalContextEnabled` option (default false in fixture, explicit true in tests that assert conversation context).
- `tests/e2e/discord-dispatch.spec.ts`: set the experiment on for the context-preview scenario; add an off-by-default no-context assertion for Discord.
- `tests/e2e/discord-selection.spec.ts`: set the experiment on while asserting selection mode still omits context; add unmappable-selection fail-closed and selection-change coverage.
- `tests/e2e/customization-settings.spec.ts`: style-only form assertions; context UI moves to context-settings spec.
- `tests/e2e/locale.spec.ts`, `tests/unit/settings-record.test.ts`, `tests/unit/settings-v6-migration.test.ts`, `tests/unit/customization-record.test.ts`, `tests/integration/settings-store.test.ts`, `tests/integration/settings-runtime.test.ts`, `tests/integration/customization-settings.test.ts`: update schema v8 records, assert experimental default false, and verify old values survive.
- `tests/e2e/selection-translation.spec.ts`: adjust only if caret or selection assertions belong on its existing happy-path flows; new safety cases stay in a new file.

### Documentation

- `docs/product/PRD.md` addendum: record the default-off experimental context change and the supported-site/Scope note. Preserve FR-006 history and state the override explicitly.
- `docs/architecture/ADR/0010-universal-input-translation.md`, `docs/architecture/API_CONTRACTS.md`, `docs/design/INTERACTION_SPEC.md`: selection failure/failure guidance, selection-change invalidation, caret location, context off gate and schema v8; update the old refocus wording for the one-step flow.
- `docs/security/PRIVACY.md`, `docs/release/PRIVACY_POLICY_DRAFT.md`, README pair and store listing draft: context is off by default and only sent after opt-in; selection sends only the chosen substring; distinguish read-for-verification from egress.
- `docs/quality/TESTING.md`, `docs/quality/COMPATIBILITY.md`, `docs/development/CURRENT_STATE.md`, `HANDOFF.md`, `TASK_BOARD.md`, `CHANGELOG.md`, `RELEASE_CHECKLIST.md`: add evidence, known limits, new tests, schema v8 and the supported-site UI; reissue candidate artifacts and hashes only after verification.

## Ownership and dependencies

- Settings schema/types: `src/settings/translation-preferences.ts` and `settings-record.ts` own the contract. No DOM or runtime import may enter settings.
- UI reads only the validated settings view and calls `SettingsClient.updatePreferences`; no direct storage or provider access.
- Universal runtime consumes the preference through its existing configuration read; content/document code receives only the boolean gate through the existing `universal.prepare` payload (no secrets).
- Selection helpers stay in Website Integration. Runtime may call them only in the translation document; no new reverse imports. The new UI files import only i18n and React, so no cycles.
- The context flag is additive. Existing v1-v7 records are readable and migrate on the next verified write; removed/unknown data stays fail-closed.

## Implementation order

1. Record this plan and add the v8 preference/schema migration with unit tests (foundation).
2. Gate the runtime context limit on the preference and update the existing packaged Discord fixtures.
3. Add the Settings components (experimental context, Supported sites) and migrate style-only settings tests.
4. Implement selection result discrimination, fail-closed behavior, selection-change invalidation, caret placement and claim ordering; add E2E regressions.
5. Update docs and run focused tests, then the full pinned suite and builds; record actual results and source-size counts. Rebuild local review artifacts only after checks pass.

## Verification

- Focused checks during work: `pnpm typecheck`, `pnpm lint`, unit files for settings/migration, focused Playwright settings/selection specs.
- Final: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm build:chrome`, `pnpm build:edge`, `pnpm audit --audit-level=high`, full `pnpm exec playwright test --workers=2` with a fresh output directory.
- Re-run with pinned Node v24.24.0 and pnpm 12.29.0; record exact counts and any warnings. Verify schema-v7 user records migrate on the next verified write and do not lose providers or credentials.
- Branded/manual follow-up: after automated checks, reload the unpacked build in Edge and Chrome, verify the new switch default-off and experimental context path, site icon at 360 px and 200% zoom, then selection behavior and actual IME path. Record distinct evidence; do not claim it from the Playwright harness.

## Risks and mitigations

- Selection change checking could invalidate valid Preview confirmations if focus movement collapses the DOM selection. Mitigation: range checks apply only before the first replacement; verify both instant and Preview through focus changes; if the browser loses selection merely on focus transfer, use a selection epoch/watch instead and test.
- Context default-off changes behavior for existing users. This is owner-directed; record a clear setting description, migration default false, and test that explicit opt-in restores the prior default limits.
- Adding fields to schema v8 could break recovery or drop old values. Mitigation: migration tests for every old version already present, exact-object assertions, and fail-closed future records.
- New UI increases Settings length/width. Mitigation: 360 px/320 px overflow check, accessible names, keyboard reachability, reduced-motion unaffected, bilingual copy parity.
- `universal-document.ts` is already at 307 lines (over the 300-line warning). Keep this change focused; if it grows, extract a cohesive selection helper before completion or record an explicit exception and updated count. The pre-existing Provider/shortcut E2E warning remains tracked.

## Owner approval record

The owner directed the follow-up in the 2026-12-15 session: continue the recommended fixes and make conversation context an experimental default-off setting with a visible adapted-site list and icons. This plan records the resulting scope for implementation. No public push or store submission is authorized by this record.

## Implementation notes · 2026-12-15

- `src/runtime/universal-result-renderer.ts` was added as a behavior-preserving extraction from `universal-document.ts`; after the selection changes, the document is 300 lines (299 after removing an unused type import). `native-text-control.ts` was left unchanged because the caret is set in the selected-text wrapper after the native writer returns its event.
- The fail-closed selection result is discriminated in `universal-action.ts`; `discord/draft-access.ts` rechecks the current Slate selection before a write. `slate-selection.ts` and `channel-draft.ts` required no changes for the guard.
- Selection-safety regression cases were added to the existing `selection-translation.spec.ts` and `discord-selection.spec.ts` rather than to a separate test file. The v7-to-v8 migration and missing/wrong-field rejection were added to `settings-v6-migration.test.ts`.
- A full-suite run exposed a delayed shortcut focus restoration that could steal focus from another shortcut group. `PageShortcutCapture` now restores focus only when the active element is still in its own group (or body); the affected test passed five isolated repetitions and the final 276-case run.
- Final verification: 194 unit, 84 integration and 276 E2E cases; format, lint, strict typecheck, both builds and high-severity dependency audit passed. No new branded Chrome/Edge, live Discord or accessibility acceptance was performed for this follow-up.

