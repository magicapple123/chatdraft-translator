# Issue batch 2026-12-17 plan (Q-01 – Q-09)

Owner confirmation: on 2026-12-17 (01:03–04:40 GMT+8) the owner confirmed scope, approach and acceptance for all nine items Q-01 – Q-09, including the Q-02 revision to Q-01 and the Q-08 inclusion of the Instagram DM overlay defect. Implementation proceeds under that approval; no further owner approval is required for this batch.

Authoritative acceptance detail: `.workbuddy/issue-checklist.md` (Q-01 – Q-09) and `.workbuddy/handoff/01-排查总览与实施交接.md` §9 frozen conventions. Previews: `.workbuddy/*-preview.html`.

## Shared frozen conventions

- One schema bump only: `schemaVersion = 10` (Q-02 + Q-04 together; Q-07 adds no field).
- Preferences v10: `customStyles: Array<{ id: uuid, name: string | null, guidance: string }>`, `styleId` (6 built-in ids or `customStyles[].id`), no `customGuidance`, no `translatePageShortcut` / `undoPageShortcut`. `name = null` only for migrated entries.
- Migration v1–v9: old `styleId === 'custom'` with valid `customGuidance` becomes one `name = null` entry (new UUID), selected; otherwise built-in selection kept. Page-shortcut fields are dropped. Lazy persist on first successful write only.
- `resolveSelectedStyle` looks up by `styleId`; style names never enter the prompt or Provider request; prompt structure and `stylePromptVersion` unchanged.
- Protocol: `settings.custom-style` (Options only; add/edit/delete, `expectedRevision`, returns `settings.result` view); `settings.update` Popup whitelist only `targetLanguage` + `styleId`; `settings.provider` Popup only `operation: 'select'`; any other Popup request disconnects the port. Popup ready/changed view carries a redacted `translation`: preferences without `customGuidance`, `customStyles` with `{ id, name }` only, provider summaries, `defaultProviderId`, read-only `providerAccesses`.
- Model list protocol: `settings.model-list.start` / `.cancel` / `.result` (Options only; see Q-03 section).
- Shortcut test protocol: internal port `chatdraft.shortcut-test`, Options sender only, `shortcut-test.watch` / `shortcut-test.command`, one forward per watch, cleanup on disconnect.
- Q-07: `defaultPreferences.universalMode = true`; `legacyRecordSchema.preferences.universalMode` explicit `.default(false)`; `defaultTranslationPreferences.universalMode = true`; no new field, no install-time write.
- Q-08 host: mounted on `document.documentElement`, re-appended on every `show()` when moved/removed; inline `!important` isolation; `.panel` `isolation: isolate`, opaque, `pointer-events: auto`; enter animation drops opacity (≤ 3–4px translate only); reduced motion still disables.
- Font/size/boundaries: single file ≤ 300 lines (entrypoints ≤ 100), one-way imports, no new dependencies, no new permission declarations, no `package:*` / `wxt zip`, no push/tag, 0.1.0 frozen artifacts untouched.

## Per-item file-level plan

### Q-01 Popup quick settings (with Q-02 revision)

- Files: `src/runtime/settings-protocol.ts`, `src/runtime/settings-worker.ts`, `src/runtime/settings-client.ts`, `src/ui/Popup.tsx`, new popup subcomponents under `src/ui/popup/`, new `src/ui/settings/popup-settings.css`, `src/ui/Options.tsx`, new `src/ui/settings/settings-destination.ts`, `entrypoints/popup/main.tsx`, `entrypoints/options/main.tsx`, shared target language list (`src/ui/settings/target-languages.ts`), i18n, tests.
- Protocol: Popup may send `settings.get`, `settings.update` with patch keys ⊆ `{ targetLanguage, styleId }`, `settings.provider` with `operation: 'select'` only. Other kinds or keys disconnect.
- Views: Popup receives redacted `translation` in ready and `settings.changed` views; no API key, no guidance.
- Routing: `options.html#providers` opens the providers section and focuses `#add-provider`; `options.html#custom-style` opens the language section and focuses `#custom-style-create`. Works on direct load/refresh and hashchange.
- Tests: integration `settings-runtime` whitelist + redaction; E2E popup settings read/write, add-service jump/focus, new custom style jump/focus, rejection of out-of-scope writes.

### Q-02 Named custom styles

- New `src/settings/custom-styles.ts`: schema, `maxCustomStyles = 20`, `maxCustomStyleNameLength = 40`, UUID validation/generation, trim + case-insensitive unique names, pure add/edit/delete helpers, style resolution lookup.
- `src/settings/settings-record.ts`: v10 schema + v1–v9 migration chain ending at v10; strict v10 rejects residual fields.
- `src/settings/settings-store.ts`: `mutateCustomStyle` (add atomically selects new id; edit name/guidance; delete selected resets `styleId` to `natural`), revision conflict, validation.
- `src/settings/translation-customization.ts` / `translation-preferences.ts`: v10 preference fields, `preferencesPatchSchema` without `customGuidance` / page shortcuts; styleId validation against existing entries happens in store/protocol.
- `src/translation/prompt-composer.ts` / styles usage: resolve by id lookup; names never sent.
- UI: Options style list + modal create/edit/delete; Popup custom style select + create link; shared CSS in new `src/ui/settings/settings-custom-style.css`.
- Tests: unit migration v1–v9, invalid v10 matrix, resolve lookup, prompt no-name; integration store CRUD/revision/atomic fallback; E2E rewrite `customization-settings.spec.ts`.

### Q-03 Provider page redesign + placeholders + icons + fetch models

Stage a (UI/assets):

- `src/ui/ProviderRow.tsx`, `ProviderSettings.tsx`, `ProviderForm.tsx`, `ProviderAccess.tsx`, `ProviderConnectionTest.tsx`, new `src/ui/provider-icons.tsx` (+ data module), `src/ui/settings/settings-provider.css`, `settings.css`, `settings-controls.css`, `docs/release/THIRD_PARTY_NOTICES.md`, i18n, `tests/e2e/provider-settings.spec.ts`, new `tests/unit/provider-icons.test.ts`.
- Card: white, 1px light border, 8px radius, 12px gap; default marked only by a light-blue badge beside the name; non-default header text button “设为默认” + secondary “管理服务”; single-line label/value endpoint; access status + test on one row with feedback below; test only when authorized; disclosure block + outline button when not; shared test note once at list bottom; empty state and 32 cap unchanged.
- Placeholders: name `例如：DeepSeek` / `e.g. DeepSeek`; base URL `https://api.deepseek.com/v1`; model `例如：deepseek-chat` / `e.g. deepseek-chat`; key `粘贴 API 密钥，仅保存在本机` / `Paste your API key. It stays on this device.`; edit key `留空保留当前密钥` / `Leave blank to keep the current key`. Muted `::placeholder` color.
- Icons: `providerIconFor(baseUrl)` maps only validated endpoint host — exact host or label-boundary subdomain, loopback port rules, fallback generic cube. Local inline SVG only. Sources recorded in THIRD_PARTY_NOTICES.

Stage b (fetch models):

- `src/runtime/model-list-service.ts` (+ protocol types in `settings-protocol.ts`), `settings-worker.ts`, `settings-client.ts`, `src/ui/ProviderForm.tsx`, `ProviderSettings.tsx` wiring, `src/runtime/provider-access.ts` helper if needed, tests.
- Message shapes: `settings.model-list.start { version, requestId, kind, listId, baseUrl, apiKey }`; `settings.model-list.cancel { version, kind, listId }`; response `settings.model-list.result { version, requestId, kind, listId, outcome }`, outcome `{ state: 'succeeded', models } | { state: 'failed', reason } | { state: 'cancelled' }`, reason ∈ access | authentication | rate-limit | timeout | network | service | unsupported.
- Worker: re-validate baseUrl (HTTPS or loopback HTTP; reject credentials/query/fragment/path-to-complete), derive `${origin}${prefix}/models`; exact-origin `permissions.contains`; headers only `Authorization: Bearer <key>` + `Accept: application/json`; `redirect: 'error'`; 10 s timeout, AbortController cancel on cancel message or port disconnect; ≤ 512 KiB response, ≤ 500 models, ID ≤ 200 chars, dedupe + sort; return IDs only; error mapping 401 → authentication, 403 → access, 429 → rate-limit, 5xx → service, abort/timeout → timeout, network failure → network, non-JSON/shape → unsupported, other non-OK → service; never expose key or raw body in responses/logs.
- Options: on click compute exact origin; `permissions.contains` first, `permissions.request({ origins: [origin] })` only if missing; rejection/error/query failure → no request + explicit error, keep manual input; remember first-granted origin and remove it if the dialog is cancelled/closed unsaved and no saved provider endpoint uses that origin; save failure keeps dialog and permission; saving still uses disclosure confirmation. Success replaces model input with select + “手动输入” switch back; selection writes model field and participates in validation.
- Tests: unit/integration with loopback fixture (permission denied/unauthorized/cancel/timeout/non-JSON/oversize/too-many/error mapping/key never echoed/Options-only); E2E flow; real DeepSeek `/models` evidence on device.

### Q-04 Remove in-page shortcuts + browser shortcuts page + inline test

- Delete `src/settings/page-shortcuts.ts`, `src/ui/PageShortcutCapture.tsx`, `src/runtime/page-shortcut-listener.ts`, `src/runtime/universal-shortcut-router.ts`, `tests/unit/page-shortcuts.test.ts`; remove related CSS rules.
- `translation-wire.ts`, `universal-invocation.ts`, `universal-document.ts`, `universal-configuration.ts`: remove page shortcut schemas/prepares/router/listener/state; keep browser commands, Undo/Verify leases and `preparationLifetimeMs` remaining uses.
- New `src/ui/shortcut-browser.ts`: `detectShortcutBrowser(input)` → `'chrome' | 'edge' | 'unknown'`; brands first (Microsoft Edge before Google Chrome), UA fallback (`Edg/` before `Chrome/`).
- New `src/runtime/shortcut-test-service.ts` (+ protocol module if needed): port `chatdraft.shortcut-test`; sender must match extension id/options URL/frame 0/active; watch/command messages; background `commands.onCommand` forwards matching command once to the watching connection; cleanup on disconnect. No storage writes, no network, no new permissions.
- `ShortcutSettings.tsx`: single “浏览器快捷键” section, two read-only rows (keycaps/unassigned, loading/unavailable), browser-specific open/copy/unknown layout, inline 3 s test with cancel/Esc/timeout/success via `role="status"`, note text, concurrency lock.
- Tests: unit browser detection + test state/forwarding/cleanup; integration; E2E rewrite `shortcut-settings.spec.ts`, sync `locale.spec.ts`.

### Q-05/Q-06 Context copy + supported-site icon row + shared SiteMark

- New `src/ui/site-mark.tsx`: `SiteMark({ site, title, className })` → `span.site-mark[data-site]` + inline `<svg aria-hidden="true" focusable="false">`; paths from `assets/sites/*.svg`.
- `SiteAccess.tsx` uses `SiteMark`; `ContextSettings.tsx` adds `.context-support` row (muted label + two `SiteMark`), row `role="img"` + localized `aria-label`, icon titles; description copy updated; status strip logic unchanged.
- `settings-icons.tsx`: remove discord/instagram branches after confirming single use.
- `settings-pages.css`: `.site-mark` block (24×24, 1px `#d9e0ea`, radius 6px, white, 14×14 icon, brand colors `#5865f2` / `#ff0069`), `.context-support` layout.
- i18n: `contextDescription`, `experimentalContextDescription` (remove if unused), `contextSupportedSitesLabel`, `contextSupportedSitesAria`, `contextSiteDiscordTitle`, `contextSiteInstagramTitle`.
- Tests: `context-settings.spec.ts` assertions and screenshots.

### Q-07 Universal Mode default on

- `src/settings/preferences.ts`: `defaultPreferences.universalMode = true`.
- `src/settings/settings-record.ts`: legacy v1 missing field defaults to explicit `false`.
- `src/settings/translation-preferences.ts`: default translation preferences inherit `true`.
- Tests: `settings-record.test.ts`, store/site-access integration, E2E fixtures assuming default-off.

### Q-08 Overlay isolation + Instagram defect

- `src/ui/UniversalControls.tsx`: mount host on `document.documentElement`, re-append on each `show()` when `parentNode !== document.documentElement`; inline `!important` isolation style (all initial, fixed zero-size top-left, z-index 2147483647, pointer-events none, opacity 1, transform/filter/contain none); panel pointer-events auto; focus/Escape/anchoring unchanged.
- `src/ui/universal-panel.css`: `:host` key props `!important`; `.panel` `isolation: isolate`, opaque background; enter animation translate only ≤ 4px; reduced-motion still disables.
- Tests: fixtures with `opacity < 1` / `transform` / `filter` ancestors and `overflow: hidden` + `transform` ancestor (Instagram-like); computed opacity 1, in viewport, not clipped; unit where useful.

### Q-09 Device-language style samples (39 languages)

- New `src/ui/settings/target-languages.ts`: `TARGET_LANGUAGES` (39), `TargetLanguage`, `isTargetLanguage`.
- `src/ui/settings/style-samples.ts`: 39 source sentences (`satisfies Record<TargetLanguage, string>`), `resolveStyleSample(targetLanguage, languages?)`, `sampleSource` compatibility wrapper, normalization/fallback rules, `sameLanguage`.
- `TranslationSettings.tsx` uses shared list; `TranslationCustomization.tsx` renders source with `lang` + `dir="auto"`, same-language note replaces sample note; output bubble gets `dir="auto"`.
- i18n `styleNoteSameLanguage`; tests: unit 39 sentences/variants/fallback/same-language; E2E locale scenarios.

## Decision log

| Date       | Item      | Decision                                                                                     | Reason                                                                                                          |
| ---------- | --------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 2026-12-17 | Batch     | Execute directly in the main agent, stream by stream in wave order                           | No sub-agent dispatch available in this execution environment; wave ordering and ownership rules still followed |
| 2026-12-17 | Q-02/Q-04 | v10 schema validated strictly; migration helpers keep v6–v9 legacy schemas only for reading  | Checklist requires strict v10 rejection of residual fields while keeping old records readable                   |
| 2026-12-17 | Q-04      | Browser shortcut detection reads `navigator.userAgentData.brands` then `navigator.userAgent` | Frozen convention §9.1                                                                                          |
| 2026-12-17 | Q-03      | English placeholders use natural equivalents from frozen convention §9.4                     | Frozen convention                                                                                               |
| 2026-12-17 | Q-03      | Model-list client helpers live inside `settings-protocol.ts`; UI sends via cast `SettingsPort` | UI imports are restricted to the runtime whitelist; avoids a new cross-layer client module                      |
| 2026-12-17 | Q-04      | Shortcut-test port/protocol lives in root `src/shortcut-test-protocol.ts`                       | Shared by background service and Options UI without adding a new runtime-to-UI dependency edge                  |
| 2026-12-17 | Q-02/Q-04 | Participant/options URL checks ignore the fragment through `matchesExtensionPageUrl`            | `options.html#providers` opened in a new tab must still count as the Options surface                            |
| 2026-12-17 | Q-08      | Root-host overlay focus ownership requires `document.activeElement === host`; no `fromEditor`    | After mounting on `document.documentElement`, Tab enters the overlay through other controls; keep keyboard reachability |
| 2026-12-17 | Q-03      | Real `api.deepseek.com` evidence splits direct Provider API calls from Edge UI card/icon checks  | Headless Edge cannot accept the native optional-host permission dialog that `/models` requires                  |
| 2026-12-17 | Audit     | Popup built-in styles use pending selection + Save style / Undo changes; custom style selections save immediately | Q-01 checklist point 6 and the owner-approved popup preview require preserved built-in save/discard; Q-02 point 7 keeps custom selection immediate |
| 2026-12-17 | Audit     | Added Groq, SiliconFlow, Zhipu/BigModel and Tencent Hunyuan icon mappings using LobeHub Icons (MIT) / Simple Icons `tencenthy` paths, with notices | Q-03 requires the first-wave named providers to resolve by host rather than falling back for those four brands |
| 2026-12-17 | Audit     | `ProviderForm` cancels active model-list handle on unmount; Options custom-style hint restored to `styleNoteCustom` | Cancel/close the dialog must abort the discovery request; the prior refactor left an unused handle and showed the wrong note for saved custom styles |

## Audit rework record · 2026-12-17

Independent review after the batch commit replaced four acceptance gaps and aligned three stale docs. Changed files:

- `src/ui/Popup.tsx`, new `src/ui/PopupStyleSection.tsx`, `src/ui/settings/settings-custom-style.css`, `tests/e2e/popup-layout.spec.ts` — Q-01 built-in style pending selection, Save style, Undo changes; custom saved-style selection still saves immediately; E2E covers save and discard.
- `src/ui/ProviderForm.tsx`, `tests/e2e/provider-server-fixture.ts`, `tests/e2e/provider-settings.spec.ts` — Q-03 model-list request aborts when the add dialog closes/cancels; fixture waiting mode and E2E assert the closed response.
- `src/ui/TranslationCustomization.tsx`, `tests/e2e/customization-settings.spec.ts` — restore `styleNoteCustom` note for an existing custom style.
- `src/ui/provider-icons-data.ts`, `src/ui/provider-icons.tsx`, `tests/unit/provider-icons.test.ts`, `docs/release/THIRD_PARTY_NOTICES.md` — first-wave host icons for Groq, SiliconFlow, Zhipu/BigModel and Tencent Hunyuan with label-boundary regression cases and source/trademark notices.
- `docs/design/INTERACTION_SPEC.md`, `docs/architecture/API_CONTRACTS.md`, `docs/product/PRD.md`, `docs/development/CHANGELOG.md` — realign Popup style save/discard, overlay no-opacity transition, model-list wire fields and icon sources.

Live re-verification on the installed Edge profile after rebuild: real Discord channel and Instagram DM synthetic drafts translated and undone through the physical browser shortcuts, with the status/Undo panel visible in the bottom-right on both sites (Instagram panel no longer clipped); real Options model-fetch returned `deepseek-flash` / `deepseek-v4-pro` from DeepSeek; physical `Ctrl+Shift+9` during Options shortcut Test reported success; all synthetic drafts cleared and settings unchanged (schema 9 migrated in memory only; no new Provider saved). Evidence is under `.workbuddy/handoff/evidence/live-audit/` and summarized in `.workbuddy/handoff/AUDIT_REPORT.md`.

## Popup compaction follow-up · 2026-12-17

The owner requested that the toolbar popup show every control without scrolling. The popup CSS now uses compact padding and section rhythm, resets inherited settings-section/h2 spacing and scrollbar gutter, uses underline style tabs, places Add a service in the provider heading row, and compacts the preview, selects, links and Save/Discard actions. `tests/e2e/popup-layout.spec.ts` adds a Chinese popup regression (Provider, target language, preview, pending Save/Discard and custom empty state) asserting no vertical or horizontal overflow at 360×600; the test title is recorded in `tests/scenario-manifest.json`. Docs updated: `INTERACTION_SPEC.md`, `UI_GUIDELINES.md`, `CHANGELOG.md`. Real Edge verification on the installed profile (zh-CN, `ds · deepseek-flash`, 已授权, target English, Friendly) shows all content within the popup page with no scrollbar; evidence in `.workbuddy/handoff/evidence/popup-compact/`.

### Popup trailing blank fix · 2026-12-17

With shorter content (for example Casual one-line preview), the action popup still showed trailing blank space because the popup page inherited `#root { min-height: 100dvh }` from the Settings stylesheet, forcing the popup root/body to the viewport height instead of the panel height. The popup-only CSS now resets `min-height` to 0 for the root and body, and the E2E helper asserts `rootHeight`/`bodyHeight` never exceed `panelHeight`. Verified in the real headed Edge build with short content: root/body/panel height all equal ~340px instead of the 600px viewport; full gate rerun recorded in `.workbuddy/handoff/evidence/popup-compact/`.
