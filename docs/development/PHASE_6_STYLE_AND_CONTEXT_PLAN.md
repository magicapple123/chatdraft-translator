# Translation Style and Context Settings Plan

December 14, 2026. Proposed P6-01 follow-up for FR-005 and FR-006. The file-level plan is ready for owner review. The existing product defaults, Provider boundary and dedicated-site validation continue to govern delivery.

## Scope

Expose the six existing built-in styles and a single editable custom style in trusted Options. Keep the selected style separate from the saved custom guidance so switching to a built-in retains the user's custom text. Default to Natural. A custom selection requires valid, nonblank guidance within the existing 1,024 UTF-8 byte limit.

Expose the message-count and estimated-token preferences for dedicated chat context. Use the existing defaults of 10 and 2,000, the processor caps of 50 and 4,000, and the independent byte and model limits. An explicit zero disables selected context. Explain that the setting applies to dedicated integrations and that a running task uses the preferences it captured when admitted. Universal Mode applies the chosen style while continuing to send only the draft and configured guidance needed for that translation. Dedicated site collection, quote priority, schema-safe rendering of read-only context and real site consent belong to the reviewed adapter and Preview milestones.

## File and contract plan

| File | Responsibility | Estimated final handwritten lines |
| --- | --- | --- |
| `src/translation/styles.ts` | Expose the stable built-in ID list and the existing custom-guidance validation shared with trusted settings. Keep the six instructions and the prompt version under Translation Core ownership. | 65–78 |
| `src/translation/context-budget.ts` | Expose bounded context setting limits alongside the existing default values and byte/window limit enforcement. | Existing size plus up to 8 |
| `src/settings/translation-customization.ts` (new) | Own the v4 style selection, optional custom guidance and bounded context preferences and patch validation. Resolve a selected style to the existing task style type. | 70–100 |
| `src/settings/translation-preferences.ts`, `src/settings/settings-record.ts` | Compose validated v4 preferences, explicitly parse v1 through v3, and migrate missing customization without altering Provider credentials, confirmations, revisions or target settings. Preserve future records and retain revisioned lazy writes. | 105–145 and 160–205 |
| `src/settings/settings-store.ts` | Apply a validated patch and reject conflicts or an invalid selected custom style in the complete candidate. Reuse the existing serialized write and verified reread. | 150–190 |
| `src/runtime/settings-protocol.ts` | Extend the existing Options-only view and mutation with a validated customization shape. Popup and document scopes retain their narrower views. | 110–135 |
| `src/runtime/universal-invocation.ts` | Include the resolved style in the initial trusted request settings. Leave Universal context omitted and keep the public document port contract unchanged. | At most 300 |
| `src/ui/TranslationCustomization.tsx` (new), `src/ui/Options.tsx` | Add bounded style and context forms with error feedback and commit through the existing Options save path. | 135–180 and 145–165 |
| `src/i18n/en.ts`, `src/i18n/zh-CN.ts` | Add matched localized style labels, limits, explanations and validation status. Keep display language independent of translation configuration. | 130–155 each |
| `tests/unit/customization-record.test.ts` (new) | Exercise defaults, v3 migration, future and malformed records, bounded tokens and valid and invalid custom guidance. | 90–140 |
| `tests/integration/customization-settings.test.ts` (new) | Cover revision conflicts, preservation of existing Provider confirmation and redacted views, and the effect of a captured style on the composed request. | 110–160 |
| `tests/e2e/customization-settings.spec.ts` (new) | Verify both locales, persistence, bounded errors and the packaged Universal draft-only request with the chosen style. | 135–190 |

Translation Core owns stable styles, guidance validation and context caps. Settings imports the pure domain contracts and owns serialization and migration. The worker composes validated preferences into the existing task settings. React depends on the authorized Options view and emits typed settings mutations. Content preview does not receive the saved custom guidance as settings. Keep reverse imports and new dependencies out. If the current 298-line invocation file cannot stay within the preferred threshold, review a separate extraction plan before adding responsibilities.

## Order and acceptance

1. Reproduce the existing Chrome same-ID unpacked update with a demonstrably updated worker writing v3. Use the outcome to distinguish application migration from the update driver. Keep the v4 release gate open until actual browser upgrade validation.
2. Add v4 compatibility and default migration tests first. Preserve configured target, display locale, Universal Mode, Provider credentials, exact destination confirmations and revisions. Prove safe failures, repeatable migration and conflict handling with `corepack pnpm run test --maxWorkers=1` and `corepack pnpm run test:integration --maxWorkers=1`.
3. Connect the trusted style snapshot and Options forms. Inspect both locale catalogs and verify that Universal Mode sends zero context even when the dedicated limits are raised or lowered. Verify that changing a preference while streaming affects the next admitted task. Run type checking, lint and formatting checks.
4. Build both targets and run `corepack pnpm run test:e2e tests/e2e/customization-settings.spec.ts --workers=1 --output <fresh-short-path>`. Repeat the storage, privacy, Provider, i18n and input safety matrix. Scan source lengths and local import direction before delivery.

## Risks

Lost credentials or a reused destination acknowledgement would be a migration failure. The new view must keep guidance scoped to trusted settings and the active task. A draft outside the request budget fails intact. The bounded custom style remains user guidance under the core instructions. Use hosted synthetic samples only after the mocked prompt and locale regressions pass.

## Delivery checkpoint

The owner authorized the bounded settings slice. See the [verification record](PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md) for implementation, packaged acceptance and the remaining same-ID upgrade gate.
