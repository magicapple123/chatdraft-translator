# Phase 6 Setup, Shortcut Guidance and Overlay Placement

December 14, 2026. Proposed for product-owner review under the file-level approval rule in [AGENTS.md](../../AGENTS.md). The two implementation slices have independent exit checks. Existing decisions on default language, target choice, mode, BYOK, temporary source access and user-controlled sending apply.

## P6-01 guided setup and shortcut guidance

**Scope.** Surface the next missing prerequisite in Options. Guide the user to choose a target, select a default Provider and confirm the receiving endpoint. Retain the existing Provider form and browser permission action. Display the installed extension's Translate and Undo assignments with localized empty and unavailable states. Re-read assignments after Options regains focus so a browser shortcut edit can appear without a reload.

The display uses the existing authorized Options projection. It never needs the saved Key, webpage data, or a broader permission. Keep the target initially unset, English as the default interface language and Universal Mode explicitly off for a new profile. Opening the popup continues to open settings through its existing action. No installation-time tab launch, persisted onboarding milestone or shortcut mutation is needed. Give concise navigation to the browser's own extension shortcut settings. If an internal browser link fails in either installed brand, retain the navigation guidance for that brand.

| File | Responsibility | Estimated final lines |
| --- | --- | --- |
| `src/runtime/shortcut-assignments.ts` (new) | Read this extension's existing Commands assignments and project known Translate and Undo IDs into available, unassigned, or unavailable states. | 55–75 |
| `src/ui/ShortcutSettings.tsx` (new) | Present localized shortcut rows, focus refresh, and keyboard management guidance. | 60–85 |
| `src/ui/SetupGuidance.tsx` (new) | Render the next missing target, Provider or endpoint requirement from the Options view with one in-page navigation action. | 60–80 |
| `src/ui/Options.tsx` | Compose setup and shortcut sections beside existing preference and Provider views. | 140–165 |
| `src/ui/ProviderSettings.tsx` | Reuse or expose stable focus targets for the already-present default and permission actions if the existing anchors are insufficient. | Existing size plus 3–8 |
| `entrypoints/options/main.tsx` | Wire the command reader alongside the settings client. | 18–24 |
| `src/i18n/en.ts`, `src/i18n/zh-CN.ts` | Add matching setup and shortcut labels, guidance and status keys. | 105–120 each |
| `src/ui/extension.css` | Keep setup callout and assignment rows readable and keyboard focus visible under narrow layouts. | 225–250 |
| `tests/unit/shortcut-assignments.test.ts` (new) | Exercise missing fields, unknown command IDs, read failures and existing browser assignments. | 55–80 |
| `tests/e2e/setup-settings.spec.ts` (new) | Verify the three setup steps, both locales, keyboard access and persistence in both packages. | 105–155 |

The command client owns its small display projection and accepts a Commands reader for testing. No application logic reads other extensions or attempts to detect all shortcut conflicts. Options receives the reader at the entrypoint. `SetupGuidance` derives steps from the redacted Options view. It emits navigation to existing controls without writing settings or firing browser permissions itself. Catalogs own labels. Tests consume the same typed view. These directions leave the settings store and translation worker independent of React and avoid imports from the UI back into entrypoints.

1. Implement and test command projection and bilingual labels with `corepack pnpm run test --maxWorkers=1`.
2. Add Options composition, in-page focus targets and localized shortcuts guidance. Run `corepack pnpm run typecheck`, `corepack pnpm run lint` and `corepack pnpm run format:check`.
3. Build Chrome and Edge and run `corepack pnpm run test:e2e tests/e2e/setup-settings.spec.ts --workers=1 --output <fresh-short-path>`. Use fresh profiles to verify native assignment changes and missing assignments. Check both locales, keyboard focus and 200% zoom.
4. Run the full regression and file-size checks. Verify zero requests or new grants while browsing setup and shortcut guidance.

## P6-02 keep the composer visible during Preview

**Observed problem.** The packaged panel sits at a fixed bottom-right margin. The same long bilingual Preview fit within the viewport but covered the active textarea when the host placed it in that corner. Standard keyboard confirmation remained usable after focus moved through the scroll region. See the follow-up compatibility evidence.

**Scope.** Measure the current editor and available viewport around it. Give placement above or below the editor priority. Consider the sides when the viewport provides sufficient room. Cap the preview's scroll region to the chosen rectangle and keep its existing action order. Use read-only geometry, preserve field focus and use the rendering owner's lifetime for scroll, resize and size observation. Coalesce measurement in one animation frame and remove those observers when the existing overlay is dismissed.

For an exceptionally small visible area, prefer bounded Preview when the action row fits. If the editor cannot remain usable, preserve the draft and give localized guidance to reposition the editor and retry. Agree on this fallback with the owner as part of this plan. Preview confirmation, cancellation, permission checks, user revision checks, the task lifetime and zero automatic submissions continue to use the existing coordinator.

| File | Responsibility | Estimated final lines |
| --- | --- | --- |
| `src/ui/universal-panel-placement.ts` (new) | Choose a bounded, non-overlapping region from the visible viewport, editor rectangle and panel requirements. Own its geometry input and result types. | 85–125 |
| `src/ui/UniversalControls.tsx` | Apply placement to the existing closed-shadow UI, update on geometry changes, and release observers with the panel. | 260–295 |
| `src/i18n/en.ts`, `src/i18n/zh-CN.ts` | Localize the no-space guidance in corresponding catalogs. | Setup slice size plus 2–5 each |
| `tests/unit/universal-panel-placement.test.ts` (new) | Verify docked editors, scrolling, both axes, viewport edges and insufficient room. | 70–105 |
| `tests/e2e/universal-layout.spec.ts` (new) | Verify non-overlap, bounded long content, keyboard confirm and cancel, focus and no submission in the two packages. | 115–165 |

The UI depends on a pure placement calculation and current DOM geometry. The placement module has no dependencies on the runtime, Provider, translation engine or website adapters. Runtime continues to own authorization and snapshots. If the observer lifecycle makes `UniversalControls.tsx` exceed the warning threshold, present a revised file plan for a focused UI observer module before expanding the implementation.

1. Add geometry tests for the measured corner case and narrow editor positions with `corepack pnpm run test --maxWorkers=1`.
2. Add bounded placement and validate type checking, lint and format. Measure extension-owned layout only and retain the current closed-shadow visibility boundary.
3. Build both packages and run `corepack pnpm run test:e2e tests/e2e/universal-layout.spec.ts --workers=1 --output <fresh-short-path>`. Check ordinary and docked editors at 320 and 360 pixels, browser zoom at 200%, both UI locales, reduced motion and keyboard use. Compare captured positions and screenshots with the source field.
4. Repeat TC-05, TC-06, TC-17 and TC-18 in the appropriate browser and fixture scopes. Apply the file-size and dependency direction checks before delivery.

## Separate prerequisites

Style selection and context configuration require their own approved settings migration and captured task preference mapping. Dedicated editors continue with the consented Discord channel, direct-message and thread observations. The native toolbar translation gesture and embedded frames require independently measured focus or permission evidence before production routing changes. The file plan makes no manifest permission change.


## Approved and delivered

The owner approved both file-level slices on December 14, 2026. The packaged settings and layout controls, native browser checks, verification commands and known limits are recorded in the [delivery evidence](PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md). The accepted insufficient-space behavior leaves the draft intact and guides the user to make room and explicitly retry.
