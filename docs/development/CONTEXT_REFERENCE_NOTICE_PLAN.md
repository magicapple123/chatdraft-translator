# Context reference notice plan · 2026-12-17

Owner request (2026-12-17): when a translation succeeds, add a notice that tells the user
whether chat context was referenced. Show it only when the conversation-context setting was
enabled for that task and at least one effective context message was actually included in the
outgoing prompt. No permission, dependency, storage, retention or Provider scope changes.

## Behavior

- Success notice: after a verified replacement (Instant Replace, or Preview Confirm), the
  applied panel shows a secondary line under `Draft translated.` / `草稿已翻译。`:
  - English: `Chat context referenced ({count} messages).`
  - Chinese: `已参考聊天上下文（{count} 条消息）。`
- `count` is the number of `EffectiveContext` messages selected by `composeTranslationPrompt`
  for that task (quoted message included; never local message IDs or text).
- Hidden when the count is zero: setting off, zero limits, Universal Mode, selection
  translation, empty/unavailable capture, or budget filtering. The existing Preview context
  disclosure is unchanged.
- Notice lifetime remains the existing 6-second auto-dismiss; Undo/Close unchanged.

## File-level plan

| File | Change |
| --- | --- |
| `src/translation/task-contract.ts` | Instant-replace `complete` outcome adds required `contextCount: number`; Preview keeps `context`. |
| `src/translation/task-manager.ts` | Both complete modes derive from the same composed `EffectiveContext`; instant outcome reports `contextCount: context.length`. |
| `src/runtime/translation-wire.ts` | `translationProtocolVersion` advances to 2; strict instant-replace terminal schema requires integer `contextCount` 0–50. Preview schema unchanged. |
| `src/website-integration/editor/editor-task.ts` | Applied `TaskResult` carries `contextCount` for Instant success and Preview Confirm; other result kinds unchanged. |
| `src/runtime/universal-result-renderer.ts` | Pass `result.contextCount` into the applied panel state. |
| `src/ui/UniversalControls.tsx` | Applied panel state adds `contextCount`; renders a muted secondary status line only when `contextCount > 0`. |
| `src/ui/universal-panel.css` | Message wrapper column layout and muted 12px `.status-detail` style; buttons remain on the row. |
| `src/i18n/en.ts`, `src/i18n/zh-CN.ts` | Add paired `universalContextReferenced` key with `{count}` placeholder. |
| `tests/unit/task-manager.test.ts` | Expect `contextCount` on instant results; add a case with two effective context messages. |
| `tests/e2e/discord-dispatch.spec.ts` | Assert notice on Preview-confirmed success (2 messages), absent for context-off instant success, and absent for Universal Mode with context setting on. |
| `tests/e2e/instagram-dm.spec.ts` | Assert the notice with 3 messages after context-enabled instant success. |
| `tests/e2e/translation-runtime.spec.ts`, direct outcome literals | Update protocol version literal and add `contextCount: 0` to direct instant task outcomes. |
| `tests/e2e/draft-editor-*.spec.ts`, `tests/e2e/universal-editor.spec.ts`, `tests/fixtures/discord-channel/fixture.ts` | Add `contextCount: 0` to direct instant complete outcomes. |
| `docs/architecture/API_CONTRACTS.md`, `docs/architecture/TDD.md` | Document protocol v2 `contextCount` and the notice gate. |
| `docs/design/INTERACTION_SPEC.md`, `docs/design/UI_GUIDELINES.md` | Document applied notice copy, visibility condition and secondary text styling. |
| `docs/product/PRD.md`, `docs/development/CHANGELOG.md`, `docs/quality/TESTING.md` | Record the owner-requested notice, changelog row and verification results. |
| `README.md`, `README.zh-CN.md` | Mention the success notice in existing feature bullets in both languages. |

## Verification

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm check:sizes`, `pnpm check:imports`,
  `pnpm check:docs`, `pnpm check:agent`.
- `pnpm test`, `pnpm test:integration`, targeted packaged E2E (`discord-dispatch`,
  `instagram-dm`, `translation-runtime`), then the full `pnpm verify:agent` gate.

## Decision log

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-17 | Show `contextCount` only on the applied success panel, not inside Preview | Preview already discloses the effective context for dedicated requests; owner asked for the success state and positive-only display |
| 2026-12-17 | Bump `translationProtocolVersion` 1 → 2 | The instant-replace terminal envelope adds a required field; strict versioned envelopes fail closed on mismatch |
| 2026-12-17 | Reuse the existing `maxContextMessages` bound of 50 for `contextCount` | No new context capability or collection change is introduced |

## Verification record · 2026-12-17

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm check:sizes` (218 files, 30,086 lines, no file > 300), `pnpm check:imports`, `pnpm check:docs` (84 Markdown files, 931 links, 294 anchors), `pnpm check:agent` (26 scenarios / 161 selectors) all passed.
- `pnpm test`: 295 unit tests / 28 files passed (includes the new two-message instant `contextCount` case). `pnpm test:integration`: 81 tests / 13 files passed.
- Packaged Chromium/Edge E2E (`discord-dispatch`, `instagram-dm`, `translation-runtime`, `universal-layout`) passed across both projects. Full suite `pnpm exec playwright test --workers=2` passed 322/322. Local `pnpm verify:agent` ran all static gates, unit, integration and both builds green, then its fully-parallel E2E step hit Edge startup timeouts on unrelated settings specs; those specs passed when rerun individually (14/14) and the CI worker-count full suite passed. Evidence tier: fixture Chromium/Edge builds and loopback Provider; no live-site or live-Provider run was added for this notice.
