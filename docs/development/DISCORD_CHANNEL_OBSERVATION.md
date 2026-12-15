# Discord channel observation

December 14, 2026. P1-02 and TC-10. The owner authorized inspection of an existing authenticated Discord tab. The observation used the site's server channel view in Microsoft Edge 159.0.4402.55.

## Verified live structure

| Surface | Observation | Implication for P5-01 |
| --- | --- | --- |
| Editor candidates | The top-level HTML document exposed three visible editable elements, including one Slate rich multiline textbox. The Slate textbox was in the page's light DOM and belonged to a form. | Match a focused, enabled Slate textbox within an independently proven chat root. Test unrelated editable elements, message edits and search boxes. |
| Transcript boundary | One visible ordered list had the chat-message list marker. It was distinct from the composer and shared a main-region ancestor with it. | Require ownership by the same chat view before traversal. Multiple visible transcripts or unverified ownership leave context unavailable. The main ancestor alone does not establish the exact conversation. |
| Message rows | Bounded inspection of the last 40 child elements identified 37 matching message rows with message body markers. Seven rows exposed reply markers. | Treat rows, message bodies and reply decorations as distinct. Derive ordering from mounted rows and resolve a quote to one proven message in the same transcript. |
| Draft and write semantics | The editor was empty during structure inspection. A separate draft-write experiment produced no verifiable result. | Verify authoritative Slate state, multiline edits, caret continuity, replacement and guarded Undo on a synthetic conversation before finalizing the writer. |
| Variants | This was a single authenticated server channel in Edge, using the browser's own developer tools for structural observation. | Private messages, threads, simultaneous panels, re-rendering, virtualization changes, live composition and Chrome require independent evidence. |

The structural observation inspected selectors, containment, attributes and aggregate counts. It did not extract message text, user or channel identifiers, or credentials. The probe did not invoke Discord's send action or the extension's Provider path. The current Universal Mode accepts supported native controls and plaintext-only editors. Its browser fixture coverage does not cover this Slate rich editor.

## Next bounded experiment

1. In a consented synthetic Discord channel, verify the focused Slate editor, transcript ownership, bounded mounted rows and quote ownership. Repeat with both a DM and an open thread. Select only synthetic messages when checking a reply.
2. On an empty test composer, enter a distinctive unsent draft with plain text, newlines, emoji and CJK. Compare the displayed content and Slate behavior after the candidate write and a host re-render. Confirm continued keyboard editing and use the native selection/caret when applicable.
3. Switch between two synthetic conversations and verify whether the composer or transcript nodes are reused. Capture conversation identity from the observed route or scoped metadata, retain it in memory, and prove a pending write cannot cross that change.
4. Reproduce prior-draft mutations, IME composition, cancellation, route change, nearby editors and single-use Undo. Use an isolated loopback Provider for packaged dispatch tests and count form submissions separately. Run the same test types in Chrome and Edge before marking the dedicated route supported.

Use the fixture-verified conversation and draft transaction contracts under [ADR-003](../architecture/ADR/0003-website-adapters.md). Finalize the Discord file-level adapter plan after the write and variant experiments. Preserve Generic Mode eligibility and existing manifest scope while the adapter is reviewed.

## Live draft follow-up

The same authorized Edge server channel passed single-line and mixed-script multiline replacement, refocus, continued editing, stale-write refusal and guarded restoration with synthetic text. The live probe restored the empty composer before staging a manual test notice. [Live verification](DISCORD_LIVE_DRAFT_VERIFICATION.md)
