# ADR-007 — Guarded draft writes and Undo

**Status · P4-01 editor guards accepted and verified in fixtures. Site-specific writers require live validation.**

## Context and problem

A stale or partial result can destroy a draft. Some editors reflect a mutation in the DOM before their internal state accepts it. Other editors replace nodes, reuse them across chat switches, or compose during keyboard activity.

## Options considered

- Assign inner text or value directly. This can bypass the editor's authoritative state and damage rendering or editing.
- Use a universal synthetic key sequence. This can interact with submission shortcuts and cannot guarantee stable behavior.
- Combine shared preconditions with a verified editor-specific edit and restoration mechanism.

## Proposed decision

Use an input snapshot with original text, editor identity, revision, document, conversation and task. Immediately before attempting the write, check the resolved active composer, local composition and unchanged revision/text, task freshness, and verified full success. Re-check authorization before the final synchronous eligibility check. Preview confirmation uses the same path. Record an Undo snapshot only after verified success when the post-write content and revision still match expectations.

Use the native setter and appropriate input event only on fixtures and sites that verify it. For contenteditable, test host-supported text editing and plain text handling for multiline, rich fragments and mentions. Choose and document the least invasive working method for each adapter. Test host reconciliation across subsequent renders and normal user typing. Never dispatch send shortcuts, invoke submission APIs, or click Send. Guard Undo in the same editor and conversation, with no composition and a matching replacement revision and content. Invalidate it on subsequent edits, navigation, node or chat change, and permission loss.

If host verification cannot prove either a successful write or an untouched draft, consider the path unsupported until a safe, guarded strategy is demonstrated. Never overwrite later typing to force rollback. Allow compensating restoration only if the exact just-written state and ownership still hold and the adapter can verify restoration without another unguarded write.

## Consequences and migration

Editor-specific validation raises launch testing effort and reduces the impact of third-party changes to a single adapter. Retrofitting conversation and revision identity later would affect nearly every write path. An unsupported editor should enter a clear unavailable state and preserve the draft.

## Revisit and verify

P1-02 and TC-05, TC-06, and TC-10 through TC-14 use real editors, native composition, concurrent writes, selection/format cases, same-node chat change and re-render. Revisit after a website editor update or if a proposed write needs a privileged page-world bridge. Scope or privacy changes require owner approval. [Adapter decision](0003-website-adapters.md)

## Phase 1 evidence - 2026-12-14

The branded fixtures replaced and restored the focused native textarea while preserving focus and observing zero submissions. A separate Chrome attempt lacked the required focus. Keep refusal for ambiguous focus and verify framework-owned state, re-render persistence, rich-text handling, IME, subsequent edits and guarded Undo separately before shipping a site writer. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## Controlled and plaintext editor probes - 2026-12-14

In both installed browsers, the native textarea prototype setter followed by a bubbling input event updated a React 19.3.1 fixture exactly once. A subsequent render retained the new value, focus remained in the textarea, and typing continued. An isolated JavaScript world reproduced those outcomes. Direct assignment and the same event produced zero React changes and reverted on render. Chromium composition events included an input event with isComposing and a later compositionend. The native insertText command in a plaintext-only fixture returned success but produced unexpected line separators and element nodes in two multiline cases. The P4-01 plan requires verified plain-text round trips, including multiline and trailing breaks, before supporting that edit path. [Probe and plan](../../development/PHASE_4_EDITOR_PLAN.md)

## P4-01 implemented boundary - 2026-12-14

The editor session requires one focused light-DOM editor and a current conversation visit. It drains pending relevant mutations at the write boundary and invalidates detached sessions, outdated revisions and active composition. Runtime and adapters supply current access, task ownership, visit identity and host verification. A complete Instant result and a separately confirmed Preview use the same transaction. An Undo token is available after a proven host write and its untouched matching revision. Observe and release the record for each edit or invalidation.

The native textarea and explicit plaintext fixture paths passed audited Chromium, Chrome and Edge runs. Use a prototype setter with verified controlled state on textarea. Use text nodes and a validated terminal caret placeholder for the supported plaintext fixture. The host proof wait is bounded at 500 ms. Recovery requires explicit host rejection, a proven restoration path and intact ownership. Keep unsupported plaintext structures and rich framework editors outside this verified set. [P4-01 results](../../development/PHASE_4_EDITOR_PLAN.md#implementation-and-verification)

## Discord server-channel native input evidence

A bounded live Edge probe in an authorized server channel used native ranges and a text-editing command for a focused rich composer. Synthetic single-line and mixed-script multiline edits, stale expected-text refusal and guarded restoration passed. The native path emitted trusted input events. The current application-facing editor contract dispatches its own event for the fixture writers, so an approved Discord slice must explicitly account for inputs already delivered. Re-render and isolated-world proof remain required. [Evidence](../../development/DISCORD_LIVE_DRAFT_VERIFICATION.md) · [Proposed slice](../../development/PHASE_5_DISCORD_CHANNEL_PLAN.md)

## Discord authoritative-state correction

An owner attempt to send the notice staged by the console probe failed. The editor had the exact visible notice and still displayed the host placeholder. The visible mutation was not accepted by Discord's draft state. Native keyboard input cleared the placeholder for the same notice. Treat trusted native input events and matching DOM text as insufficient proof on their own. Preserve the refusal and Undo gates until a writer within the extension's approved browser boundary proves host acceptance. [Reproduction](../../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission)

## Isolated extension writer result

The approved Discord implementation compares native receipt events to the exact events observed synchronously by the editor session. Host verification remains a separate gate. On an isolated live Edge server channel, the native candidate displayed the new text without rendering a new Slate leaf. Reload restored the exact synthetic original. The candidate refused the write and dedicated routing stays gated. A revised writer mechanism requires positive host-state proof and a reviewed module plan. [Evidence](../../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)

## Isolated Discord beforeinput evidence

A scoped synthetic `insertReplacementText` reached the bound Discord composer and was canceled on the tested Edge server channel. The synchronous read still showed the previous draft. A later render showed the exact expected text. The first replacement survived a reload and accepted further typing. A guarded inverse rendered the exact original text and rejected replay. No follow-up `input` event or form submission was observed during either direction. As a result the currently implemented native input receipt cannot represent this candidate. Changing the receipt and production routing remains subject to their respective reviews. [Experiment](../../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment) · [Proposed contract](../../development/PHASE_5_DISCORD_WRITER_PLAN.md)

## Local asynchronous host receipts

P5-01C implements a prepared host edit with one exact canceled `beforeinput`, observed host text/caret stabilization, bounded proof time, scoped draft revision and one-use Undo. The document explicitly owns leases across bindings for the same element. Failed ambiguous dispatches retain their lease for that node. The ordinary synchronous editor path continues to dispatch its existing input event. The delayed-render mechanism passed controlled fixture verification. Live acceptance of the implementation and production routing remain open. [Source and verification](../../development/PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification)
