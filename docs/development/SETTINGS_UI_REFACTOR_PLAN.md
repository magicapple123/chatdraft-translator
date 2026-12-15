# Settings page UI refactor plan

Approved by the owner on 2026-12-15 after read-only review of the local `settings-polished.html` prototype (kept outside Git in `local-reference/settings-prototypes/`). The prototype is the visual/interaction source of truth; it is not imported or executed by production code.

## Scope

- Rework only the Options/Settings page. Popup, chat editors, translation controls and runtime behavior stay unchanged.
- Use the existing React, TypeScript, `SettingsClient`, settings schema and runtime APIs. No schema, manifest, permission, network, dependency or state-contract changes.
- Keep all existing real functions: target/mode/style/custom guidance, locale, Discord grant, Universal Mode, Selection translation, experimental context and limits, full multi-Provider management/permission/test, browser shortcuts and page-shortcut management.
- The owner confirmed: keep SetupGuidance as a prototype-style status strip only while setup is incomplete; use native dialogs for real Provider and page-shortcut management.
- Add no demo data, fake saves, sample dialogs or mock defaults from the prototype. Use actual persisted values and real feedback.

## Visual system

- Reproduce the prototype shell: 60px sticky header (52px under 840px), GitHub-only right action and brand image; 190-216px sticky sidebar; 760px-centered single column with `clamp(24px,3vw,68px)` side padding; sidebar footer; five navigation entries; horizontal top navigation under 840px.
- Tokens from the prototype: blue #245ac2, primary text #1c2839, muted #606c7e, line #e2e6ed, 14px/1.55 Segoe UI/Microsoft YaHei, 22px page title, 16px group headings with 1px rules, 13px notes, 34x20 switches, 32px controls, light-only surfaces.
- Load a new `settings.css` only from the options entrypoint so Popup's `extension.css` remains untouched. Scope settings rules to the settings page/root. Responsive rules live in the same stylesheet unless it would exceed the 300-line warning; then split by responsibility.
- Use semantic landmarks, labelled controls, `aria-current`/pressed state, visually hidden pending text, `role=status`/`alert`, focus-visible rings, reduced-motion transitions, dialog focus restoration and keyboard-operable dialog scrolling.

## File-level layout

### New files

- `src/ui/settings/SettingsShell.tsx` (about 130 lines): header brand, GitHub link, sidebar layout, mobile top navigation, footer and main container. Receives active category, pending categories, navigation callback and page content.
- `src/ui/settings/SettingsNav.tsx` (about 80 lines): the five category buttons, icons, active state, pending dot and mobile scroll-into-view.
- `src/ui/settings/settings-icons.tsx` (about 60 lines): the prototype's icon path set plus GitHub mark.
- `src/ui/settings/settings-controls.tsx` (about 130 lines): reusable `SettingGroup`, `SettingRow`, `SettingsSwitch` and `SettingsActions` for the prototype's row grammar and form footer.
- `src/ui/settings/SettingsFeedback.tsx` (about 80 lines): shared toast/status presentation, persistent error/conflict/reload feedback and live-region behavior.
- `src/ui/settings/SettingsDialog.tsx` (about 60 lines): accessible native-dialog wrapper (title, close, escape/cancel, max-height scrolling and focus return) for real Provider and page-shortcut management.
- `src/ui/settings/style-samples.ts` (about 65 lines): local example matrix and source text for the eight prototype sample languages. No network import or API path.
- `src/ui/settings/settings.css` (about 280 lines; split only if the size scan requires): shell, rows, controls, preview, dialog, toast and responsive rules adapted from the prototype.

### Modified files

- `entrypoints/options/main.tsx`: load the settings stylesheet instead of the popup's shared stylesheet.
- `src/ui/Options.tsx`: shell composition, active category, pending-category state, shared save/toast/error handling, language-change preservation, and navigation-to-field actions.
- `src/ui/TranslationSettings.tsx`: target language, translation mode, Selection translation and dynamic notes; Universal Mode moves to Sites.
- `src/ui/TranslationCustomization.tsx`: style tab buttons, local preview, custom guidance with byte count, dirty/undo/save state and pending reporting.
- `src/ui/DiscordAccess.tsx` and `src/ui/SupportedSites.tsx`: consolidate into the prototype's Sites & permissions rows (Discord mark, server-channel scope, switch + real permission feedback); add Universal Mode row and dynamic site note.
- `src/ui/ContextSettings.tsx`: Experimental page content, real Discord/grant/flag/limit-derived status, site-permission link, disabled/invalid limit states, undo/save and pending reporting.
- `src/ui/ProviderSettings.tsx`, `ProviderRow.tsx`, `ProviderAccess.tsx`, `ProviderConnectionTest.tsx`: keep the existing provider state machine and all real actions; present each service as the prototype summary rows with a real management dialog/form and exact destination/permission/test feedback.
- `src/ui/ShortcutSettings.tsx`, `src/ui/PageShortcutCapture.tsx`: browser-command rows and a real page-shortcut management dialog preserving capture, duplicate checks, test timeout and clearing.
- `src/ui/SetupGuidance.tsx`: render the approved status-strip variant and route its buttons to the correct category and field.
- `src/i18n/en.ts`, `src/i18n/zh-CN.ts`: add navigation, footer, notes, status, preview and dialog copy in both locales; retain existing keys needed by the real states.
- Existing Settings E2E specs plus new shell/preview/responsive specs; split the 312-line Provider/shortcut spec while updating it. Docs/state/changelog updated after evidence.

## State and behavior

- Keep all five page components mounted and switch with `hidden`. Style and context-limits drafts live in their page components; switching category or interface locale cannot unmount/remount them. Locale changes re-render copy only.
- Style and context-limits use explicit Save/Discard with dirty markers on their navigation category. Reset draft only after a successful real save; failed/conflicting saves keep the draft and show real feedback. Other toggles keep their existing immediate-save behavior.
- The preview is derived from target language + draft style using the local matrix only. Custom style shows guidance instead; unsupported languages show the prototype's no-sample note; no Provider call occurs.
- Discord switch requests the real browser permission in the trusted click; denial, revocation, restoration and missing-grant states remain truthful. Context status is derived from real enablement, grant, switch and saved limits; the site link navigates to Sites and focuses the Discord switch.
- Provider management and page-shortcut editing live in native dialogs styled by the prototype. All existing actions, validation, destructive confirmation, permission disclosure and test/cancel behavior remain available.
- SetupGuidance appears as the prototype's `.status` strip only while setup is incomplete; its action navigates to the right category/field and disappears when ready.

## Risks and mitigations

- CSS leakage into Popup: isolate stylesheet import and verify Popup tests/screenshots. No change to extension.css.
- Lost drafts across categories/locales: hidden-mounted pages plus parent pending state; tests for both directions and for failed saves.
- Permission timing and denied/revoked state: call permission requests only from trusted click handlers; test grant, denial and revocation paths.
- Long labels, 390px, 200% zoom and sticky behavior: match prototype breakpoints/container queries and recheck overflow after each major page.
- Dialog accessibility/responsiveness: native dialog, aria-labelledby, Escape/cancel, focus return, internal scrolling and mobile max-height; test keyboard use.
- Existing tests rely on old layouts: update selectors while keeping assertions; do not weaken coverage. Split the 312-line spec as part of the change.
- New CSS/component files near the 300-line threshold: measure and split by responsibility if needed.

## Verification

- During work: targeted Playwright specs plus `pnpm typecheck`, `pnpm lint`, `pnpm format:check`.
- Final: unit, integration, `pnpm build:chrome`, `pnpm build:edge`, `pnpm audit --audit-level=high`, full Playwright suite (starting from 276 passing cases).
- Browser review with actual packaged Settings in Chrome/Edge at 2560x1440, 1920x1080, 1440x900, 1280x720, 1024x768 and 390x844, alongside the prototype screenshots. Check all five categories, English/Chinese, long text, scrolling, link/undo/save/permission errors and disabled states; fix visible differences.
- Verify no model request from local previews; verify Popup is unchanged; measure file sizes and update source-size records and state docs.

## Implementation outcome · 2026-12-15

The approved scope was implemented and verified. The approved plan above remains the design record; this section lists the actual file layout and evidence.

- Actual new code: `src/ui/settings/SettingsShell.tsx`, `SettingsNav.tsx`, `settings-icons.tsx`, `settings-controls.tsx`, `SettingsFeedback.tsx`, `SettingsDialog.tsx`, `context-status.ts`, `style-samples.ts`, and `src/ui/ProviderForm.tsx`.
- Actual new styles: `settings.css` (base/shell), `settings-controls.css` (rows, controls, feedback, dialog), `settings-pages.css` (language/style/interface/sites helpers), `settings-provider.css`, `settings-shortcut.css`, and `settings-responsive.css`, loaded only by the options entrypoint. Prettier-expanded files were split after the initial estimate to stay under the 300-line warning threshold.
- Actual modified UI: `Options.tsx`, `TranslationSettings.tsx`, `TranslationCustomization.tsx`, `DiscordAccess.tsx`, `ContextSettings.tsx`, `SitesSettings.tsx` (new), `ProviderSettings.tsx`, `ProviderRow.tsx`, `ProviderAccess.tsx`, `ShortcutSettings.tsx`, `PageShortcutCapture.tsx`, `SetupGuidance.tsx`, `entrypoints/options/main.tsx`, both i18n catalogs, and the 48px prototype brand mark at `assets/brand/chatdraft-translator-settings.png`. `SupportedSites.tsx` is retained but no longer mounted; the standalone `provider-and-shortcut-settings.spec.ts` was split.
- Dialogue details: `SettingsDialog` is a native modal with internal scrolling, body scroll lock, explicit focus return, backdrop/Escape close, and a wider variant for Provider management. It carries real forms and error feedback; no prototype demo dialog copy is used.
- State details: all five panels remain mounted with `hidden`; style and context-limit drafts report pending state to the navigation; `aria-label` includes the localized unsaved-change phrase; locale change leaves drafts intact; successful saves clear pending, conflict keeps the draft, and a retry succeeds. Setup guidance is a prototype `.status` strip with real cross-category focus navigation.

### Final verification evidence

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`: passed.
- `pnpm test`: 194 unit cases passed. `pnpm test:integration`: 84 integration cases passed.
- `pnpm exec playwright test --workers=2`: 288 passed across Chrome and Edge package targets (1.8–2.1m). The previous 312-line combined spec is now `provider-settings.spec.ts`, `shortcut-settings.spec.ts`, and `provider-server-fixture.ts`; new `settings-shell.spec.ts` and `settings-layout.spec.ts` cover drafts, preview linkage, conflict recovery, Discord denial, linked grants/revocations, six layout sizes, keyboard navigation, modal scroll and focus return.
- Both `build:chrome` and `build:edge` passed with unchanged manifest permissions; `pnpm audit --audit-level=high` reported no known vulnerabilities.
- Actual installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 were loaded with the packaged extensions via `Extensions.loadUnpacked` (CDP). Each captured all five categories, English and Simplified Chinese, and the six required viewport sizes: 32 PNGs under `.output/settings-review/branded/`, with no page errors. The screenshot-only extension copies include granted host permissions to reach the prototype ready state; this is not a branded permission-prompt or live-provider acceptance run.
- Prototype comparison: at 1440 the measured h1 box is (x 440.5, y 86, width 760, height 38) and the sidebar is 216px, matching the prototype. Provider rows match at y 148, 211, 261, 311; shortcut rows at 148/198 and the page-shortcut row at 271; the context h2/status/pair match at 148/251.6/307.8. Locale screenshots show both Chinese and English. Details and limits are recorded in [TESTING](../quality/TESTING.md#settings-prototype-refactor--2026-12-15).
- Source scan: 163 handwritten TS/TSX/JS/CSS files under `src`, `entrypoints`, and `tests`; zero files above 300 lines, zero above 500, and no extension entrypoint above 100 lines. P7-06 (the 312-line spec) is closed by the split.
