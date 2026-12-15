# P5-01A Discord server-channel adapter plan

December 14, 2026. **Proposed for owner review.** This slice follows the [live draft evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md), [website adapter ADR](../architecture/ADR/0003-website-adapters.md) and [draft write ADR](../architecture/ADR/0007-draft-write-and-undo.md). Product requirements are FR-001, FR-006, FR-009 and FR-010. Primary acceptance references are TC-05, TC-06 and TC-10.

## Scope

Build and test the Discord server-channel composer binding, guarded plain-text writer and bounded context resolver in fixtures. Verify the candidate writer in the isolated extension world against the live authorized surface using synthetic drafts. Preserve Universal Mode behavior and the existing Provider, settings, permissions and submission boundary. Dedicated Commands wiring, packaged Preview, Chrome authenticated acceptance, DM, thread and public release remain their existing P5 and P7 work.

The live candidate used native insertion over a verified selection and produced trusted input events, including multiple events for some multiline edits. The shared `EditorAccess` currently produces an event for `EditorSession` to dispatch. A native writer therefore needs an explicit receipt for events already observed synchronously. Duplicating those events would misrepresent the edit to the host. A document-wide write, clipboard-based workaround or access to framework internals is outside this slice.

## Files and responsibilities

| File | Responsibility | Estimated handwritten lines |
| --- | --- | --- |
| `src/website-integration/discord/channel-surface.ts` | Resolve one focused visible Discord composer, owning form and scoped transcript. Derive a volatile visit identity and refuse ambiguous channel and sidebar layouts. | 100–155 |
| `src/website-integration/discord/slate-selection.ts` | Resolve native text range and empty block. Verify the expected plain-text selection including safe line boundaries. Refuse rich nodes or uncertain selection. | 85–135 |
| `src/website-integration/discord/draft-access.ts` | Use the candidate native edit only for a verified Discord draft, collect the trusted scoped input events and verify the immediate result. | 90–145 |
| `src/website-integration/discord/channel-context.ts` | Satisfy the existing conversation resolver with bounded mounted rows, message bodies and one proven quote identity. Return absent for an unresolved quote. | 100–160 |
| `src/website-integration/editor/editor-contract.ts` | Own the editor write result and document the native receipt. Retain the current event result for existing writers. | 50–75 |
| `src/website-integration/editor/editor-session.ts` | Account for trusted input already delivered during a native edit, without dispatching it again. Preserve the synchronous scope, revision, ownership and composition guards. | 175–225 |
| `tests/fixtures/discord-channel/index.html` and `tests/fixtures/discord-channel/fixture.ts` | Provide an isolated synthetic server channel, nearby fields, message ownership and draft re-render stimuli. | 35–65 and 120–190 |
| `tests/e2e/discord-channel-editor.spec.ts` | Exercise plain and mixed-language drafts, real input events, re-rendering, stale changes, detachment, composition refusal, guarded Undo and zero submissions. | 130–210 |
| `tests/e2e/discord-channel-context.spec.ts` | Exercise transcript ownership, bounded rows, quote identity, competing transcript and same-node route invalidation. | 100–165 |

Website Integration owns the site locators and imports the shared editor and conversation contracts. The shared editor session must remain independent of Discord selectors. The writer may import the Discord selection helper. The context resolver may import the surface resolver. Translation Core and the Provider import none of these modules. The existing context collector continues owning text extraction and quota processing. Interfaces stay local to Website Integration. No new runtime messages are part of this slice.

## Implementation and verification order

1. Characterize synchronous trusted input events and host state in the fixture. Add the native result to the editor contract and update the session algorithm only after the existing native-control and plaintext fixture tests capture their current behavior. Existing writers keep dispatching the same single event through the shared session. Require the reported native events and actual observed events to correspond to the exact bound editor within the synchronous operation. Any extra, untrusted or reentrant user edit invalidates the candidate.
2. Implement strict scope and range resolution, then the writer. Keep a whole-draft exact text check before and after native editing. Refuse markup, mentions, attachment blocks and unsupported selection shapes until proven. Verify settled host state without private framework access. Reuse the existing transaction and single-use Undo guards. A failed proof must not yield a replacement receipt or erase a later user edit.
3. Implement mounted-message resolution with the current collector. Require the same proven transcript and local visit for an active quote. Capture only on explicit test invocation. Omit uncertain quotes and fall back to draft-only on uncertain transcript ownership. Test same-node route reuse and detached or competing panels before any consequence flows.
4. Run `pnpm prepare:extension`, `pnpm typecheck`, `pnpm lint`, and `pnpm format:check`. Use `pnpm test:e2e tests/e2e/draft-editor-write.spec.ts tests/e2e/draft-editor-lifecycle.spec.ts tests/e2e/discord-channel-editor.spec.ts tests/e2e/discord-channel-context.spec.ts --workers=1 --output <fresh-path>` for the scoped browser regressions. Run unit, integration, manifest builds and the full E2E matrix before delivery. Run the file size scanner and inspect dependency direction. Record the live probe separately from fixture evidence.

## Risks and exit

The native editing command is a browser-dependent candidate. If the isolated world, host reconciliation, native input accounting or multiline equivalence cannot be proven, leave that editor unavailable. Never broaden Universal Mode to all rich editors as a workaround. Note quote selector drift and keep capture closed to the proven transcript. Compare ordinary textarea and plaintext behavior against the fixture baseline before accepting the shared receipt change. Obtain owner approval for this file-level slice before source changes. Run separate review before production routing or changes to permissions, privacy or product behavior.

## Required host-acceptance regression

The [manual submission correction](DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission) invalidates treating the console edit as a confirmed Discord writer. Start the fixture with an editor surface and separate host-owned draft. An edit that changes only visible text while leaving the host placeholder or draft state unchanged must be rejected and must not create a successful receipt or Undo token. Make browser-native typing the positive structural reference for host text and placeholder changes. Require equivalent host evidence after a genuine render and across eligible input paths before review of production wiring. Browser-native typing in the desktop verification is outside the extension's capabilities and adds no clipboard or key injection permissions.

## Approval and outcome

The owner approved this bounded implementation on December 14, 2026. The fixture implementation and regression verification passed. In the authorized Edge channel, the browser-native candidate changed visible DOM and removed the Slate text leaf. The exact source draft reappeared after a reload, so the candidate remains blocked. The live reply bar also lacked an explicit message identity. [Implementation and verification](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)
