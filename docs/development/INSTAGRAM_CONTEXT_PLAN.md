# Instagram Conversation Context Plan

**Status: implemented on `feature/instagram-context` (2026-12-16), not merged.** Owner request: "I hope Instagram also supports reading context from the chat; please implement it now." The 0.1.0 Edge submission is currently in review and remains untouched; this work must become a later submitted package after release decisions are made.

## Scope and safety boundary

- Reuse the existing default-off `experimentalContextEnabled` switch, the shared context message/token limits (default 10 / 2,000; ranges 0–50 / 0–4,000), the shared prompt budget and Preview. No settings schema, manifest permission, dependency, storage retention or network destination changes.
- For an explicit whole-draft Instagram Translate action, read only the currently mounted visible message articles inside the current `[data-pagelet="IGDMessagesList"]`. Do not scroll, fetch or reconstruct hidden history.
- Include only text that the shared `readMessageBody` verifier accepts. Skip media-only articles; skip hidden, non-message and outside-list content. The context contains no sender names, timestamps, DOM fragments or stable identifiers beyond capture-local opaque IDs.
- No Instagram reply-quote resolution in this slice: reply semantics are not exposed reliably. Discord quote behavior is unchanged. Instagram selection translation remains unsupported and never falls back to whole-draft context.
- With context off, at either zero limit, on unavailable/invalid capture, or after ownership changes, the request falls back to draft-only. No message is sent; no message-list mutation or scrolling occurs.

## File-level changes

| File | Responsibility |
| --- | --- |
| `src/website-integration/instagram/dm-context.ts` (new, ~55 lines) | `instagramDirectContext(surface)` implements the shared `ConversationResolver`: scoped visit, isCurrent ownership, newest candidate enumeration of visible message articles, unknown role, no quote resolution. |
| `src/website-integration/instagram/dm-surface.ts` | Export the existing visibility predicate as `visibleInstagramElement` (renamed from local `visibleElement`) for reuse. No binding or route change. |
| `src/website-integration/instagram/dm-draft.ts` | Take `messageLimit`, build the resolver, and call shared `captureConversation` instead of a constant omitted context. |
| `src/runtime/universal-action.ts` | Pass `action.contextMessageLimit` into the Instagram draft binding (one line; the budget was already computed in universal-invocation). |
| `src/website-integration/context/message-text.ts` | Raise the bounded ancestor walk from 32 to 64. Live DOM measurement placed a message article 37 levels below html, so the old cap made every Instagram excerpt fail closed. |
| `src/ui/settings/context-status.ts` | Generalize context status to either enabled+granted site; preserve per-site grant-missing text; add both-enabled/ungranted status. `siteActive` replaces Discord-only field. |
| `src/ui/ContextSettings.tsx`, `src/ui/SitesSettings.tsx`, `src/ui/Options.tsx` | Pass both grant flags; show context-active/draft-only for either site; choose the right permission switch for the context help link. |
| `src/i18n/en.ts`, `src/i18n/zh-CN.ts` | Paired copy for both-site context description and new site-off/grant-missing statuses. |
| `tests/fixtures/instagram-dm/index.html`, `tests/e2e/instagram-dm.spec.ts` | Fixture now contains visible text messages, a media-only article, hidden/non-message/outside-list decoys and deep wrappers. E2E covers draft-only without opt-in and bounded context with opt-in. |
| `tests/e2e/context-settings.spec.ts`, `tests/unit/context-status.test.ts` | Context status coverage for Instagram-active, revoked, both-off, both-enabled-ungranted and zero-limit states. |

## Live structure evidence (no private message text in docs)

The owner-authorized Edge 159 Instagram DM page was saved locally to `.output/instagram-live-dom.html` for structural inspection. It contained one `IGDMessagesList`, one composer pagelet, and 9 mounted `[role="article"][aria-roledescription="message"]` elements. Message body text lived in 5–10 nested elements; one article was media-only. The ancestor count from a message article to the document was 37, over the shared reader cap of 32, so the cap was raised to 64 (bounded, still fail-closed). The article order was the visible chronological order. Sender role semantics remain unreliable, so projected role is `unknown`. An offline resolver probe against that saved DOM resolved all 9 articles and yielded text from 8 (one media-only skipped); no private message text was sent anywhere and this probe is not committed.

## Verification

- `pnpm test`: 203 unit tests / 17 files.
- `pnpm test:integration`: 85 tests / 12 files.
- `pnpm exec playwright test --workers=2`: 306 packaged Chrome/Edge E2E tests pass.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm check:sizes` (173 files, 23,288 lines, 0 >300), `pnpm build:chrome`, `pnpm build:edge` and `pnpm audit --audit-level=high`: pass.
- The Instagram context E2E asserts: context off sends `[]`; context on with limit 3 selects the three newest visible text messages in order, excluding the older visible message, media-only, hidden, non-message and outside-list decoys; a 30-level wrapper regression proves the raised ancestor cap.
