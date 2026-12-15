# ADR-011: Instagram Direct Message adapter and per-site settings

**Status: Accepted by owner request on 2026-12-15. Implemented and verified by packaged Chrome/Edge tests plus one installed Edge 159 live check.**

## Context

The owner asked to add Instagram to the adapted sites and authorized observation and testing in their signed-in Edge window without sending a message. Previously approved release scope named only Discord server channels, so this is an explicit owner scope extension. A live read-only DOM check showed the Instagram direct-message page uses one Lexical composer in `[data-pagelet=IGDComposerForCannes]` and a windowed message list in `[data-pagelet=IGDMessagesList]`. The list has no stable message IDs or timestamps and no reliable sender-role semantics; the Send control is a `div[role=button]` with a localized label beside the composer. No form wraps the composer.

## Decision

- Add a pure dedicated-site registry (`discord`, `instagram`) that owns exact URL matching, the per-site option key and exact host permission. Discord and Instagram are both `dedicated`; no new translation-path value or wire message is introduced.
- Settings schema v9 adds default-off `instagramEnabled`, its patch field and migration from all earlier versions. Settings view replaces `discordGranted` with Options-only `siteGrants: {discord, instagram}`. Enabling a site without its current exact host grant is refused; same-revision grant changes republish and are included in client deduplication. `instagramEnabled` is part of the universal configuration signature.
- Instagram v1 supports exact numeric `/direct/t/<thread>/` routes only. It binds exactly one visible composer and requires one visible message-list witness. It validates only a single plain paragraph containing `span[data-lexical-text=true]` and refuses other shapes/duplicates. Whole-field reads, a full-draft held selection, one canceled `beforeinput insertReplacementText` host edit, rendered-text plus caret-at-end verification, and selection restore are required before a write is accepted. Shared EditorSession/DraftTransaction/DraftUndo provide instant replace, Preview, one-use Undo and invalidation.
- Instagram v1 is draft-only: every capture returns `context:{kind:'omitted'}` and never reads or scrolls the transcript. Selection translation is not supported for this adapter and a non-collapsed selection fails closed with the existing selection-unavailable guidance. No click on Send, Enter key, submit or message-list mutation is issued; browser Commands, page shortcuts and two-minute leases are shared existing behavior.

## Consequences and limits

The existing sender-URL limitation for same-tab generated visits applies: switching to another Instagram thread by in-page navigation may require a reload before a fresh invitation. Reply-active composer shape and group-thread details were not live-verified; the adapter accepts any exact `/direct/t/<numeric>/` route whose DOM matches the single-confirmed composer shape. Pagelet or Lexical DOM drift fails closed rather than guessing. The live check was one signed-in Edge 159 1:1 thread; packaged fixture tests cover Chrome and Edge. No conversation context, selection translation, new manifest permission, dependency, telemetry, history or automatic send was added.

## Verification

Unit URL/preference tests, settings v1–v9 migration tests, site-grant worker gating, settings view dedupe, and a Lexical/pagelet fixture E2E suite in both Chrome and Edge targets. The live Edge check granted only `https://www.instagram.com/*` through the Settings switch, pressed the browser Translate command on the existing unsent draft, observed the translated text and `草稿已翻译。` status, then pressed browser Undo and observed the original text restored with `已恢复原稿。` and an unchanged message list. No Send click or Enter was issued. See [TESTING](../../quality/TESTING.md#instagram-direct-message-adapter--2026-12-15).

## Addendum: opt-in Instagram conversation context · 2026-12-16

Owner-directed follow-up: Instagram also supports conversation context. This supersedes the draft-only bullet for the next release; the 0.1.0 submission currently in review remains draft-only.

- Reuse the existing default-off experimental context preference, limits, shared budget and Preview. No new permission, storage, dependency or network destination is added.
- Add `instagramDirectContext(surface)`, a shared `ConversationResolver` confined to the current thread’s `[data-pagelet="IGDMessagesList"]`. It enumerates only currently mounted visible elements matching `[role="article"][aria-roledescription="message" i]`, in their current DOM order, with unknown sender role and no quote. The shared `captureConversation` applies the existing message/token budget and returns omitted when the flag is off or a limit is zero.
- Use the shared bounded `readMessageBody`; skip media-only/articles without text and exclude hidden, non-message and outside-list content. The shared ancestor bound was raised from 32 to 64 after the live Instagram React tree measured 37 levels; larger/disallowed shapes fail closed.
- No scrolling or latent history retrieval, no reply-quote resolution, no sender-name inference and no selection context. Instagram selection remains unsupported.
- Context status in Settings reflects either enabled+granted site; descriptions now state the shared behavior instead of always saying Instagram is draft-only. [Plan](../../development/INSTAGRAM_CONTEXT_PLAN.md) · [Verification](../../quality/TESTING.md#instagram-conversation-context--2026-12-16)
