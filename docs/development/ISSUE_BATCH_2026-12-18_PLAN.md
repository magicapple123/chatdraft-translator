# Issue batch 2026-12-18 — file-level plan

Scope: this record is the file-level plan for the 2026-12-18 batch (ten dedicated
sites, settings schema v12, emoji finder). It is a history record; the PRD and
ADRs stay authoritative for product scope and architecture decisions.

## Wave 1 — ten-site registry, schema v12 and emoji core

- `src/dedicated-sites.ts`: register ten sites (`discord`, `instagram`,
  `telegram`, `x`, `reddit`, `tiktok`, `facebook`, `whatsapp`, `youtube`,
  `threads`) with exact-host route predicates, host permissions and preference
  keys; export `noSiteGrants`.
- `src/settings/translation-preferences.ts`: keep `versionElevenPreferencesSchema`
  for migration; current schema adds the eight new site toggles and
  `emojiFinderEnabled` (all default off); patch schema accepts them as optional
  booleans.
- `src/settings/settings-record.ts`, `settings-migrations.ts`,
  `settings-store.ts`: schema v12, v11→v12 and older→v12 migration defaults,
  preferences write path for the new fields.
- `src/runtime/settings-protocol.ts`, `settings-views.ts`, `settings-worker.ts`:
  site grants derived from `dedicatedSiteIds`; no per-site literals.
- `src/translation/emoji-finder-prompt.ts`, `emoji-finder-parse.ts`: description
  only prompt (no draft, no chat context), strict JSON candidate parsing up to
  six items.
- `src/translation/task-contract.ts`, `task-manager.ts`, `prompt-composer.ts`:
  `StartFindEmojiTask`, `emoji-candidates` completion, `EMPTY_REQUEST` and
  `REQUEST_TOO_LONG` prompt errors, `startFindEmoji`.
- `src/runtime/wire-primitives.ts`, `universal-wire.ts`, `translation-wire.ts`:
  protocol v4 (`emoji-candidates` admission, `find-emoji` operation with an
  empty draft and bounded description, `universal.emoji` ticket,
  `universal.open-emoji` request, `emoji-off` setup).
- `src/runtime/translation-worker.ts`, `universal-command.ts`,
  `universal-configuration.ts`, `universal-invocation.ts`,
  `universal-message-handler.ts`: route the new operation, authorize it only
  when `emojiFinderEnabled`, hash the new preferences into the lease signature,
  bind `find-emoji` command and the companion-button message.
- `wxt.config.ts`: `find-emoji` command (Ctrl+Shift+6).
- `src/i18n/*`: new keys for the eight sites and the emoji finder; catalogs
  are split into `en`/`en-sites`/`en-emoji` and `zh-CN` counterparts to stay
  within the file-size limit.

## Wave 1 UI — settings surfaces

- `src/ui/sites-copy.ts`: per-site copy key map.
- `src/ui/SitesSettings.tsx`, `SiteAccess.tsx`, `site-mark.tsx`,
  `site-mark-paths.ts`: render ten site rows with inline marks; generalized
  site note.
- `src/ui/settings/context-status.ts`: grant/active status across all sites.
- `src/ui/ContextSettings.tsx`, `ReplySuggestionSettings.tsx`,
  `EmojiFinderSettings.tsx`, `settings-icons.tsx`, `Options.tsx`: pass site
  grants, add emoji finder setting with readiness gating.
- `src/ui/ShortcutSettings.tsx`, `src/runtime/shortcut-assignments.ts`,
  `src/shortcut-test-protocol.ts`: show and test the emoji command.

## Tests updated in wave 1

- Unit: `dedicated-sites`, `context-status`, `settings-record`,
  `settings-v6-migration`, `customization-record`, `shortcut-assignments`,
  new `provider-record`.
- Integration: `settings-site-access`, `site-grant-settings`,
  `settings-test-helpers`, `settings-store`, `custom-styles-store`,
  `customization-settings`, `reply-suggestion-settings`, `manifest`.
- E2E (assertions only, titles unchanged): `context-settings`,
  `reply-suggestion-settings`, `shortcut-settings`, `setup-settings`,
  `locale`, `popup-layout`.

## Not yet delivered in this record

The emoji finder content-script panel and companion button, reply/undo for
emoji results, Discord DM and Instagram comment surfaces, the eight new site
adapters, their E2E/live evidence, and the PRD/ADR/manifest/state sync remain
open. The registry routes for those sites fail closed until each adapter lands.

## Decision log · 2026-12-18

Owner and main-coordinator decisions recorded during the batch; the 0.1.0
package, tag, GitHub Release, Edge submission and live privacy policy remain
frozen.

1. **Approved companion host permissions.** Three companion origins are
   owner-approved and requested together with the primary origin in one grant
   gesture: Reddit `https://chat.reddit.com/*`, Facebook
   `https://www.messenger.com/*`, Threads `https://www.threads.com/*`. The
   manifest optional host pattern is unchanged; runtime requests the precise
   per-site origins through `hostPermissionsForSite(site)`.
2. **Adapter registry contract.** `src/website-integration/sites/contract.ts`
   defines the shared `SiteAdapter` boundary (`surface`, `draft`, both failing
   closed on ambiguity); `registry.ts` maps each `DedicatedSiteId` to its
   adapter and falls back to a closed adapter. Per-site directories hold only
   site-specific discovery, binding and context differences; shared task,
   protocol, panel, cancellation, Undo and permission code stay in the
   runtime. New adapters fail closed until they land. See ADR-013.
3. **Emoji finder protocol and parser hardening.** Protocol v4 admits
   `find-emoji` with an empty draft and omitted context. The Provider request
   carries only the panel description and UI locale; the draft, selection,
   history and page content are never sent. The parser accepts plain JSON or a
   single JSON code fence, caps the response at 16 KiB, requires exactly one
   emoji cluster per candidate (VS16, ZWJ, skin-tone and flag sequences
   allowed; text, punctuation, whitespace, HTML/URLs and multi-emoji items
   rejected), drops duplicates, and bounds/strips the label as text-only.
   Zero legal candidates is an empty result; malformed output is a sanitized
   failure. Description, candidates and pending state stay volatile. See
   ADR-014.
4. **Docs-sync facts.** PRD addendum 2026-12-18 records FR-022…FR-031;
   ADR-013 and ADR-014 are accepted. The eight new adapters, their fixture/E2E
   and live acceptance, and the scenario-manifest requirement mapping remain
   open; WhatsApp Web, TikTok and Facebook are fixture-only until accounts
   exist.