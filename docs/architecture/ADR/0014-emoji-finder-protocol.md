# ADR-014: Emoji finder protocol and data boundary

Status: Accepted · 2026-12-18 · branch `feature/cloud-acceptance-agent-audit`.

## Context

The 2026-12-18 batch adds an experimental, default-off way to find an emoji from a description rather than browsing a picker. The product boundary is strict: the user types a description in an extension-owned panel, the configured Provider returns up to six candidates, and the picked emoji is inserted into the bound composer at the caret. The extension must not read or send the draft, selection or chat history, must not recommend anything while typing, and must never send a message.

## Decision

1. **Command and entry.** The `find-emoji` browser command defaults to `Ctrl+Shift+6`; a companion 😊 button appears only when the feature is on, translation readiness holds, and the current composer belongs to an enabled/authorized dedicated site or an eligible Universal Mode field. The button does not steal focus, cover the host Send control or dispatch host keys.
2. **Protocol v4.** `translationProtocolVersion` advances to 4. The `translation.start` envelope admits `find-emoji` with an empty `draft`, omitted context, and a non-empty description (`request`, at most 200 Unicode code points after trimming). The worker authorizes the operation only when `emojiFinderEnabled` and the same translation-readiness gates hold.
3. **Data boundary.** The Provider request carries only the description and the UI locale for short labels. It never includes the draft, selection, conversation context, page content, user identity or credentials. The prompt treats the description as untrusted data even when it embeds instructions, and asks for a strict JSON object `{"candidates":[{"emoji":"...","label":"..."}]}`.
4. **Strict parsing.** The parser accepts plain JSON or a single JSON code fence and rejects responses over 16 KiB. Each `emoji` must be exactly one grapheme-cluster emoji sequence (Extended Pictographic / Emoji Presentation, allowing VS16, ZWJ, skin-tone and flag sequences); text, alphanumerics, punctuation, whitespace, control characters, HTML/URLs and multi-emoji items are rejected, and duplicates are dropped. `label` is control-character-stripped, whitespace-collapsed and truncated to 24 code points, rendered as text content only. A valid response with zero legal candidates is an empty-result state; malformed, non-JSON, timeout, Provider or transport failures map to a sanitized failure state. Raw responses, request details and credentials are never echoed.
5. **Insertion and state.** Insertion reuses the verified write and one-use Undo pipeline: the caret (or a collapsed selection end) is bound at panel open; one leading space precedes the emoji when the previous character is non-whitespace; a read-back verified write exposes the applied notice and Undo. A stale target, switched conversation, lost editor or lost eligibility rejects the write without touching the draft. Description, candidates and pending state stay in volatile memory; the in-flight query aborts on panel close, unload or cancellation.
6. **No passive egress.** Nothing fires while typing; each request follows an explicit panel action (Enter outside composition, or the Match button). IME composition Enter is guarded by `compositionstart/end` and the composing flag.

## Consequences

- The finder reuses the existing Provider pipeline, cancellation, timeout, credential isolation and sanitized error codes; no second transport or Developer backend is introduced.
- Because the request never leaves the description, a leaked or intercepted request cannot expose the draft or conversation; the prompt and parser still treat model output as untrusted and render labels as text.
- The feature persists only the saved `emojiFinderEnabled` toggle; panel text, candidates and transient state are not stored, logged or telemetered.
- Real-site and real-Provider acceptance is covered first by unit, integration and packaged fixture E2E; live Edge evidence, when collected, uses synthetic descriptions and sends no message.

## Evidence

`src/translation/emoji-finder-prompt.ts`, `src/translation/emoji-finder-parse.ts`, `src/translation/task-manager.ts`, `src/runtime/translation-wire.ts`, `src/runtime/emoji-finder-query.ts`, `src/runtime/universal-companion-service.ts`, `src/ui/emoji-finder-panel.tsx`, `src/ui/emoji-companion.ts` and the controller/insertion modules; unit suites `tests/unit/emoji-finder-*.test.ts` and E2E `tests/e2e/emoji-finder.spec.ts`; the batch plan [ISSUE_BATCH_2026-12-18_PLAN.md](../../development/ISSUE_BATCH_2026-12-18_PLAN.md).
