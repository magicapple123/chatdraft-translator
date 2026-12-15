# Translation settings implementation plan

**Approved and verified at settings scope.** December 14, 2026.

## Scope

Implement the settings portion of P6-01 and the persisted switch required by P6-03. Give users a deliberate target-language choice, one selected default Provider among saved BYOK configurations, a translation mode, and the default-off Universal Mode switch. Continue using the existing Options page and locale catalog. Use the approved destination policy of HTTPS or explicit loopback HTTP and display the Provider destination and data types in the setup flow.

Production invocation depends on these settings, P4-04 and the browser authorization work. It will separately implement the explicit first-transfer check, browser grants, Commands, popup focus and content routing. The settings slice will leave the current Manifest V3 permissions in place. Style and context controls and the rest of the in-page UI remain in the existing roadmap.

## File responsibilities

| File | Responsibility | Estimate |
| --- | --- | ---: |
| `src/settings/translation-preferences.ts` | Own validation and defaults for a nullable canonical target language, translation mode and the explicit Universal Mode preference. | 45–75 lines |
| `src/settings/provider-record.ts` | Own the stored Provider shape, endpoint/key/model validation, stable ID and revision, and redacted display shape. Use the existing exact-endpoint parser. | 90–145 lines |
| `src/settings/settings-record.ts` | Define a strict v2 envelope, validate default Provider references, and migrate supported v1 settings without guessing a target or enabling Universal Mode. | 85–150 lines |
| `src/settings/settings-store.ts` | Extend serialized revision-checked writes with preference patches and Provider add, edit, delete and default choice. Retain persisted-value verification and uncertain-write recovery. | 145–250 lines |
| `src/runtime/trusted-storage.ts` | Update the trusted storage record type. Keep the same key and enforce the access restriction before a read or write. | 35–50 lines |
| `src/runtime/settings-protocol.ts` | Define strict Options-only mutations and separate redacted Options and Popup responses. Represent a Key only as write-only input and a configured-state flag. | 130–220 lines |
| `src/runtime/settings-worker.ts` | Authenticate the role of each settings connection and project a redacted result for that role. Dispatch all writes through the store. | 125–220 lines |
| `src/runtime/settings-client.ts` | Add typed settings operations and retain disconnect/reload handling and revision ordering. | 135–230 lines |
| `src/ui/Options.tsx` | Compose the existing locale control and the two new settings sections using the existing settings connection. | 95–145 lines |
| `src/ui/TranslationSettings.tsx` | Present target, mode and the explicit Universal Mode switch with localized status and keyboard access. | 95–155 lines |
| `src/ui/ProviderSettings.tsx` | Present the list, default selection, add/edit/delete controls and the receiving endpoint and data types. | 155–245 lines |
| `src/ui/extension.css` | Extend the existing typography, spacing and feedback styles for the new sections and long endpoint strings. | 150–240 lines |
| `src/i18n/en.ts` and `src/i18n/zh-CN.ts` | Add matching accessible labels, disclosures, status and errors for both interface languages. | 60–115 lines each |
| `tests/unit/settings-record.test.ts` | Exercise v1 migration, valid v2 settings, future/corrupt records, and endpoint, target and identity validation. | 90–155 lines |
| `tests/integration/settings-store.test.ts` | Exercise Provider/default mutations, revision conflict, write/read failure and preservation during migration. | 165–275 lines |
| `tests/integration/settings-runtime.test.ts` | Exercise redacted Options and Popup outputs, write-only Key handling, and rejected content or Popup mutation. | 210–295 lines |
| `tests/e2e/locale.spec.ts` | Update the schema-upgrade and locale fixtures for v2 while keeping prior recovery cases. | 125–175 lines |
| `tests/e2e/translation-settings.spec.ts` | Verify real packaged Options, localized layout, persistence/restart, safe default choice, Key redaction and setup disclosure. | 140–245 lines |

## Contracts and dependency direction

Settings model validation sits below the revisioned store. The runtime adapts protected browser storage to that store and exposes role-specific settings views. React uses only the typed client and localization catalogs. Endpoint validation is reused from the DOM-independent core. The core has no dependency on settings, UI, or the browser. Add no new dependency.

Keep one persistent envelope and validate complete mutations before writing. Migrate v1 in memory and persist v2 on the next verified change. Preserve invalid and future records and report recovery. Store only one copy of each Key. Editing a Provider without supplying a replacement keeps its Key. The UI input is cleared after save and the worker never returns the Key. Deleting the default Provider leaves the default unset until the user picks a replacement. Mode and UI locale are distinct from the selected target. Universal Mode changes through an explicit Options action.

Use one Provider ID and revision for future grant and disclosure decisions. Changes to its destination must require first-transfer disclosure when dispatch is connected. Keep disclosure copy truthful during the settings-only build. Verify canonical target handling and display the independently validated endpoint. Maintain no draft, context or translation history.

## Order, verification and risks

| Stage | Change and verification |
| --- | --- |
| 1 | Implement and verify the settings schemas and migration with `pnpm typecheck` and `pnpm test --maxWorkers=1`. |
| 2 | Add trusted storage and settings operations. Run `pnpm test:integration --maxWorkers=1`. Exercise older records, concurrent options pages, safe default selection, a failed acknowledgement and blocked content access. |
| 3 | Add the localized Preferences and Provider sections. Build both targets and run `pnpm exec playwright test tests/e2e/locale.spec.ts tests/e2e/translation-settings.spec.ts --workers=1 --output <fresh-short-path>`. Inspect English and Simplified Chinese screenshots at default and narrow widths with empty, error and populated states. |
| 4 | Run frozen install, WXT preparation, format, lint, strict type checks, both builds, full browser regression and file-size/import scans. Load both named packages in installed Chrome and Edge and verify the settings upgrade, restart and redacted output. |

The expensive risks are dropping existing locale preferences during schema upgrade, echoing a credential through a view, retaining an invalid default after deletion, and confusing user intent with a Provider grant. Use tests for each boundary. Check existing archived v1 fixture behavior before changing its assertions. The Phase 4 runtime bridge remains the starting point for the following packaged invocation. [P4-04 plan](PHASE_4_RUNTIME_BRIDGE_PLAN.md) · [Storage ADR](../architecture/ADR/0006-settings-and-api-keys.md) · [Permissions ADR](../architecture/ADR/0008-permission-strategy.md)

## Delivery and verification

Delivered the planned settings model, trusted store, redacted page views and localized controls. The v2 envelope is derived in memory when v1 is read. A real settings change persists v2 and verifies the schema, revision and full record after reading it back. Unknown versions and malformed records remain untouched. Existing locale and an explicitly stored Universal Mode value survive the migration. A missing boolean becomes false. The target starts unset, independent of the locale, and the translation mode starts at Instant Replace.

Options provides an explicit default selection and a maximum of 32 Provider configurations. The input list offers 39 target languages and regional variants with labels from the browser's display-name data. A valid existing target outside the list stays selectable. Providers use stable IDs and revisions. Removing the default clears the shared default reference. Provider edits accept a replacement key or retain the saved one when the key field is blank. Both the trusted Options replies and Popup replies omit stored credentials. The Popup continues to receive only locale and revision. The Options setup shows the exact effective completion endpoint and the draft and context data types. HTTPS and explicit loopback HTTP follow the existing endpoint validator.

| Command or procedure | Observed result |
| --- | --- |
| `pnpm install --frozen-lockfile` and `pnpm prepare:extension` | Passed in a fresh copy under Node 24.24.0 and Corepack pnpm 12.29.0. |
| `pnpm format:check`, `pnpm lint` and `pnpm typecheck` | Passed with strict typing. |
| `pnpm build:chrome` and `pnpm build:edge` | Both MV3 builds passed. Each contains eight files totaling about 442 KB. Both manifest permission checks reported storage only. |
| `pnpm test --maxWorkers=1` and `pnpm test:integration --maxWorkers=1` | 152 unit and 60 integration tests passed. |
| `pnpm test:e2e --workers=1 --output <fresh-short-path>` | 124 checks passed in bundled Chromium. Three new settings scenarios ran against each target build. |
| Same-ID unpacked upgrade and restart in installed browsers | Passed in Chrome 158.0.8127.109 and Edge 159.0.4402.55. Loaded a disposable copy of the v1 package, saved Chinese, upgraded to the v2 settings build under the same test extension ID, selected target and opt-in, saved a synthetic loopback Provider and picked it as default. Restarted fresh browser processes with the same profiles and reloaded the updated unpacked package. Both retained the settings and returned redacted replies from the two extension pages. |
| Screenshot inspection | Reviewed English empty and validation states, Chinese populated settings, and narrow layout with long Provider name, model and endpoint text. The 320-pixel checks passed and the switch remained aligned with its explanation. |
| `check_file_sizes.py . --soft 300 --hard 500 --entry-max 100 --ext .ts,.tsx,.mjs,.html,.css --lang en` | 90 source files. Zero threshold violations. No new dependencies or file removals. Existing generated outputs are outside the scan. |
| TypeScript local import scan | 51 production modules checked. No local import cycles. Translation Core has no imports from the settings, runtime, UI or website layers. |

The early browser suite exposed a race in the test for the persisted checkbox. It now clicks and waits for the confirmed UI value. The first branded restart required explicitly loading the unpacked test package again before opening its Options URL. The final branded runs used this lifecycle and verified persisted settings across the same extension ID. Tests used synthetic keys and made no Provider requests from the settings package.

The package still needs a production invocation path, optional Provider grants and first-transfer confirmation before any draft reaches a model. Dedicated site routing, native Commands and popup focus retain their own acceptance requirements. [Next module plan](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md)
