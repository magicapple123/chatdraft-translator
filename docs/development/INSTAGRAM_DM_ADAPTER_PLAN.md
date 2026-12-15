> **2026-12-16 context follow-up:** The draft-only boundary below was the 0.1.0 scope. An owner-requested opt-in Instagram conversation-context implementation now lives on `feature/instagram-context`; see [INSTAGRAM_CONTEXT_PLAN.md](INSTAGRAM_CONTEXT_PLAN.md) and the ADR-011 addendum. The 0.1.0 submission remains draft-only.

# Instagram Direct Messages Adapter Plan

**Status: Owner-directed scope recorded on 2026-12-15. Implemented, packaged-tested in Chrome/Edge and live-checked in installed Edge; remaining limits are recorded in the implementation result below.** The owner asked to add Instagram to adapted sites and authorized observation/testing in the open Microsoft Edge window without sending any message. This plan records the bounded v1 scope that follows that direction; it does not extend to any other Instagram surface.

## Objective and boundaries

Add Instagram Direct Message threads beside Discord as a dedicated site adapter. The supported surface is exactly `https://www.instagram.com/direct/t/<numeric-thread-id>/`; inbox, requests, feed, comments, stories and other routes do not acquire a dedicated path. Universal Mode stays independent and draft-only.

The Instagram v1 translator is whole-draft and single-line only, with a plain Lexical paragraph draft. A non-collapsed selection fails closed with the existing selection-unavailable guidance and never falls back to translating the whole draft. Conversation context is always `omitted` for Instagram: the live message list is windowed, has no stable message IDs or timestamps, and sender semantics are not reliable; this release never reads or scrolls that list. Preview, Instant Replace, one-use Undo, browser Commands, page shortcuts, permission revocation, and the two-minute lease are shared existing behaviors. No automatic send, Enter dispatch, form submission or Send-button click is added.

Owner-requested approval also covers the single additive site permission and Settings schema v9. No manifest change is needed because `optional_host_permissions` already permits requesting an exact HTTPS origin; only `https://www.instagram.com/*` is requested from the explicit Instagram switch action. The existing same-tab `history.pushState` sender-URL limitation remains: switching threads in one tab may require a reload before a fresh invitation. That limitation is recorded, not silently fixed here.

## Live DOM evidence used for the v1 boundary

Read-only CDP checks in the owner-authorized Edge 159 window showed one Lexical composer in `[data-pagelet="IGDComposerForCannes"]`: `div[contenteditable="true"][role="textbox"][data-lexical-editor="true"]` with `<p><span data-lexical-text="true">`. A `beforeinput` `insertReplacementText` event with plain-text DataTransfer was canceled by Lexical, rendered the new draft, and a second inverse event restored the original draft without sending. The next message list is `[data-pagelet="IGDMessagesList"]`, windowed and without stable message identity. The Send control is a `div[role="button"]` with localized aria-label, beside the composer; matching never uses that localized label. No transcript content is read by the adapter.

## File-level plan

| File | Change | Responsibility |
| --- | --- | --- |
| `src/dedicated-sites.ts` | New, ~70 lines | Pure site registry: IDs, exact host permissions, preference keys, Discord channel/Instagram direct URL matching, enabled-site lookup. No browser or React dependencies. |
| `src/runtime/site-access.ts` | New, ~90 lines; replaces `discord-access.ts` | Check/request exact per-site optional grants and compose `allowedTranslationPaths` (dedicated first, Universal independent). |
| `src/settings/translation-preferences.ts` | Modify, ~160 lines | Freeze v8 schema; add `instagramEnabled` to v9, defaults, view and patch. |
| `src/settings/settings-record.ts` | Modify, ~285 lines | Add v8 record schema; migrate v1–v8 to v9 with `instagramEnabled:false`; keep strict fail-closed recovery. |
| `src/settings/settings-store.ts` | Modify, ~220 lines | Merge the validated `instagramEnabled` preference. |
| `src/runtime/settings-protocol.ts` | Modify, ~150 lines | Replace the Discord-only grant view field with optional per-site `siteGrants` (Options only). |
| `src/runtime/settings-worker.ts` | Modify, ~285 lines | Accept a site-grant reader; reject enabling any ungranted site; publish both grant booleans; publish on any permission change. |
| `src/runtime/settings-client.ts` | Modify, ~297 lines | Include `siteGrants` in same-revision view deduplication so grant/revoke changes repaint. |
| `src/runtime/universal-configuration.ts` | Modify, ~25 lines | Add `instagramEnabled` to the configuration signature so toggling it invalidates leases. |
| `src/runtime/universal-action.ts` | Modify, ~250 lines | Route dedicated editor lookup, selection reading, and draft binding through the matched dedicated site instead of Discord-only calls. |
| `src/runtime/universal-invocation.ts`, `entrypoints/background.ts` | Import/argument updates only | Use the multi-site access functions. Keep `universal-invocation.ts` at 300 lines. |
| `src/website-integration/instagram/dm-surface.ts` | New, ~160 lines | Bind exactly one visible Lexical composer and the `IGDMessagesList` presence witness on an exact DM thread; unique `visitId`; revalidate route/nodes/uniqueness; dispose on navigation/pagehide. |
| `src/website-integration/instagram/dm-access.ts` | New, ~190 lines | Lexical plain-text validation, draft read/canReplace, held full selection, one canceled `beforeinput insertReplacementText` host edit with DataTransfer and target range, rendered-text verification, clean restore/refusal. |
| `src/website-integration/instagram/dm-draft.ts` | New, ~100 lines | Mirror the Discord draft binding: EditorSession, DraftTransaction, DraftUndo, lifetime; capture returns `context:{kind: 'omitted'}`; refuse line breaks and non-plain shapes. |
| `src/ui/SiteAccess.tsx` | New, ~95 lines; replaces `DiscordAccess.tsx` | Generic, accessible permission switch row using exact request callback, preserved `discord-access`/`discord-restore` ids and new `instagram-access`/`instagram-restore`. |
| `src/ui/SitesSettings.tsx` | Modify, ~120 lines | Render Discord and Instagram rows from site definitions; add draft-only Instagram description; generalize the site note. |
| `src/ui/settings/settings-icons.tsx` | Modify, ~62 lines | Add an Instagram mark. |
| `src/ui/Options.tsx` | Modify, ~292 lines | Derive per-site grants and pass Instagram grant; context remains Discord-only. |
| `src/i18n/en.ts`, `src/i18n/zh-CN.ts` | Modify, ~+20 lines each | Add paired Instagram site/permission/scope copy and a generalized disabled-site note. |
| `tests/unit/dedicated-sites.test.ts` | New | Route acceptance/rejection and preference gating. |
| `tests/unit/settings-record.test.ts`, `settings-v6-migration.test.ts` | Modify | Current fixture expectations become v9; add v8→v9, missing flag, and future-version fail-closed cases. |
| `tests/integration/settings-site-access.test.ts` | Modify | `siteGrants` same-revision update/dedupe coverage for Instagram. |
| `tests/integration/settings-store.test.ts`, `customization-settings.test.ts`, `settings-runtime.test.ts`, `tests/e2e/locale.spec.ts`, other schema fixtures | Modify | Move current schema literals to v9 and include the default-off Instagram flag. |
| `tests/fixtures/instagram-dm/index.html`, `fixture.ts` | New | Lexical-shaped composer, pagelet DOM, windowed inert message rows, delayed `beforeinput` host acceptance, no-Send/Enter/submit counters. |
| `tests/fixtures/translation-runtime/packaged.ts` | Modify | Schema v9 payload, `instagramEnabled`, both-origin grant mock and `setInstagramGrant`. |
| `tests/e2e/instagram-dm-editor.spec.ts` | New | Host acceptance, refusal/render safety, duplicate composer, route/navigation invalidation, one-use Undo, zero send/Enter/submit. |
| `tests/e2e/instagram-dm-dispatch.spec.ts` | New | Enable+grant gating, cross-site isolation, draft-only context (`[]`), Preview/Instant/Undo, revocation, no transcript read. |
| `tests/e2e/context-settings.spec.ts`, `settings-shell.spec.ts` | Modify | Update site-note assertions and add Instagram permission request/denial coverage. |

Documentation after implementation: PRD scope addendum, ADR-003/007/008/010 as affected, API contracts, interaction specification, TESTING/COMPATIBILITY, CURRENT_STATE, HANDOFF, TASK_BOARD, CHANGELOG, and README site lists. No production Provider, credential, storage, context, selection or translation prompt code changes.

## Interfaces and dependency direction

- `src/dedicated-sites.ts` owns pure URL/preference logic and imports nothing. Settings, runtime and website-integration may import it; website-integration contains no settings or browser calls.
- `site-access.ts` is the sole browser permission boundary and produces the existing `TranslationPath[]`; `translation-worker` and `universal-document` contracts stay unchanged.
- The Instagram surface and access modules depend only on website-integration editor/contract types. They never call Providers or read credentials. The existing EditorSession/DraftTransaction/DraftUndo own writes and Undo; the adapter supplies only a prepared host edit and host verification.
- `universal-action.ts` performs a single dedicated-site dispatch; it imports the Discord and Instagram binders and keeps selection logic fail-closed per site.
- Settings schema v9 and site-grant view changes are additive; prior v1–v8 records migrate locally with no network and with the Instagram switch off.
- Context is not imported by the Instagram adapter; a draft-only capture always returns the existing `omitted` context value.

## Verification order and risks

1. Dedicated-site URL/preference unit tests and schema v9 migration tests; keep all earlier migration data and Providers intact.
2. Site-access/protocol/worker/client tests: ungranted enabling is refused; grant/revoke publishes at the same revision; Options-only grants; permission-change dedupe.
3. Settings UI/copy tests in both locales, including denied Instagram permission and no saved enabled flag.
4. Packaged Instagram fixture: host accepts delayed replacement; no visible-only acceptance; duplicate composer/route loss invalidate; Undo restores once; send-click/Enter/submit counters stay zero; context sentinel absent and request context empty.
5. End-to-end dispatch in both Chrome and Edge targets; then live Edge manual test with owner-authorized existing DM draft and no send. Reload extension before live checks; do not click Send or press Enter.
6. Run format:check, lint, typecheck, unit, integration, full E2E, both builds, audit and a source-size scan. Record the live limitations: same-tab thread switch requires reload; reply-active composer and windowed transcript are not read; selection translation is not supported and fails closed.

Risks: Instagram pagelet/Lexical structure can drift; binding requires uniqueness and fails closed rather than guessing. The Send control is a `div[role=button]`, so verification must count clicks and key/submit paths, not only forms. The live writer probe covered a synthetic replacement/reversal on one thread; it does not replace packaged E2E or a fresh-tab/live acceptance. No new manifest permission, dependency, telemetry, history or context read is added.
## Implementation result · 2026-12-15

Implemented the owner-directed scope: schema v9 `instagramEnabled`, per-site `siteGrants`, exact Instagram host grant and Settings rows; dedicated-site registry and multi-site access helper; Instagram Lexical surface/access/draft with shared EditorSession/DraftTransaction/DraftUndo; dedicated-site dispatch in `universal-action`; paired English/Chinese copy and icon; fixture + packaged Chrome/Edge tests.

Actual deviations from the estimate: copy and row config live directly in `SitesSettings.tsx` (no separate `dedicated-site-ui.ts`); the unmounted legacy `SupportedSites.tsx` was left in place; one `tests/e2e/instagram-dm.spec.ts` covers the Instagram packaged routes (both modes, gating) instead of two spec files; the new worker grant test is `tests/integration/site-grant-settings.test.ts` and `settings-runtime.test.ts` was split to stay below 300 lines. `DiscordAccess.tsx` and `discord-access.ts` were removed. Source scan: 171 handwritten TS/TSX/JS/CSS files, 23,060 lines, 0 >300, 0 >500, no entrypoint >100.

Verification: 199 unit (16 files), 85 integration (12 files), 302 E2E (151 per Chrome/Edge target, 2.0m), format/lint/typecheck, both builds, audit. Live Edge 159.0.4402.55: after reloading final `.output/edge-mv3`, enabled Instagram (permission requested only `https://www.instagram.com/*` and allowed); with the owner's existing unsent draft focused, Ctrl+Shift+9 produced an English translation and `草稿已翻译。`, Ctrl+Shift+8 restored the exact original draft and `已恢复原稿。`, message list unchanged, no send action. Scope kept: single-line whole draft only, context omitted, transcript never read or scrolled, selection fails closed, same-tab thread switch limitation remains, no live Chrome/group/reply-active verification. [TESTING](../quality/TESTING.md#instagram-direct-message-adapter--2026-12-15)
