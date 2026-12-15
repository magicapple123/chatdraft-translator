# P5-01C Discord server-channel writer plan

**Status: Proposed for product-owner review. December 14, 2026.** This is the successor to the writer portion of [P5-01A](PHASE_5_DISCORD_CHANNEL_PLAN.md). It follows the [P5-01B isolated-world evidence](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment), [ADR-007](../architecture/ADR/0007-draft-write-and-undo.md), and FR-001, FR-002, FR-009, FR-010 and FR-012.

## Scope

Implement and verify a guarded plain-draft writer for the already bound Discord server-channel composer in fixtures and separately consented isolated probes. In the Edge trial Discord canceled a single synthetic `beforeinput` with a scoped range and a plaintext payload. The old Slate text was still visible when dispatch returned. Discord rendered the new Slate text during the subsequent observation window. No follow-up `input` event occurred. The previous synchronous `execCommand` candidate failed the live host-state check.

Keep production routing, packaged Discord acceptance, quote resolution, Chrome and Edge surface coverage, and DM/thread support in their own tasks. Preserve the existing quote-omission rule when an explicit reference cannot be bound to one mounted row. Provider, product UI, storage, Universal Mode, Commands and permissions retain their established paths. All submission remains manual.

## File-level plan

~~~text
src/website-integration/
  discord/
    draft-access.ts
    slate-selection.ts
  editor/
    editor-contract.ts
    editor-session.ts
    host-edit.ts
    draft-transaction.ts
tests/
  fixtures/discord-channel/
    fixture.ts
  e2e/
    discord-channel-editor.spec.ts
    discord-channel-host-edit.spec.ts
~~~

| File | Change | Responsibility | Estimated final lines |
| --- | --- | --- | --- |
| `src/website-integration/editor/editor-contract.ts` | Modify | Own the prepared host event and dispatch outcome types. Preserve the immediate `InputEvent` result for existing editor access implementations. | 65–100 |
| `src/website-integration/editor/host-edit.ts` | Add | Own bounded pending edit evidence and a document-owned per-element lease. Expose a narrow start, observe, settle and invalidate interface to the editor session. | 100–160 |
| `src/website-integration/editor/editor-session.ts` | Modify | Keep the synchronous snapshot/revision gate, dispatch the prepared event once, feed scoped observations to the pending edit and issue exactly one post-write revision after proof. | 210–290 |
| `src/website-integration/editor/draft-transaction.ts` | Modify | Integrate the pending result without moving the ordinary writer's synchronous checks across an await. Finalize with current access and task ownership, and register Undo only after a confirmed revision. | 145–210 |
| `src/website-integration/discord/slate-selection.ts` | Modify | Expose a verified held range for a whole known draft. Retain strict Slate structure and restore a temporarily changed selection only while the original text, selection ownership and focus still match. | 120–170 |
| `src/website-integration/discord/draft-access.ts` | Modify | Prepare one local `insertReplacementText` event, validate the exact `StaticRange` and plaintext payload, and supply Discord's post-render plain Slate proof. Accept the explicitly passed document lease owner. | 120–185 |
| `tests/fixtures/discord-channel/fixture.ts` | Modify | Model separate host draft and rendered text, deferred reconciliation, reentrant events, and independent native typing. Share one test document lease owner across bindings. | 190–265 |
| `tests/e2e/discord-channel-editor.spec.ts` | Modify | Keep scope, selection, rich-content refusal, ordinary typing and existing host-reconciliation assertions aligned with the new candidate. | 145–210 |
| `tests/e2e/discord-channel-host-edit.spec.ts` | Add | Exercise deferred host acceptance and bounded failure, revision races, cancellation, replay and one-use Undo in both installed browsers. | 140–220 |

Website Integration owns these types. `EditorAccess` returns a prepared host event for this path. The prepared result includes the synthetic `InputEvent` and scoped readiness/render checks. `EditorSession` imports the contract and pending edit helper, and exposes the immediate or pending write outcome to `DraftTransaction`. The helper imports contract types and receives scoped observations from the session. Discord's draft access imports the contract and Slate selection primitives. Fixtures compose these dependencies. Translation Core imports none of these modules. There are no extension entrypoint, wire, settings, or dependency changes in this slice.

Pass the lease owner explicitly from the document's composition point. Key leases by the actual editor element while that document lives. A new task or freshly bound session on the same live node must respect the outstanding lease, including across same-node route reuse. Independent editors retain independent leases. Keep late ambiguous edits quarantined for that node until safe disposal or a new document. Remove the old already-delivered native receipt only after verifying that Discord is its sole consumer. Keep the ordinary textarea and plaintext writer entry points and synchronous dispatch behavior.

## Proposed commit and verification

1. **Preparation.** Verify focus, idle composition, exact source, original editor and visit, task identity, current access, result completeness and expected revision. Build the single non-trusted, cancelable `beforeinput` with the checked range and exact plain-text payload. Recheck the guards and range immediately before dispatch. Empty, unsupported or ambiguous selections refuse the attempt. Characterize identical source and result with zero dispatch and no Undo to avoid treating the untouched DOM as host proof.
2. **Dispatch.** Install observation before dispatch. Require the exact event to reach the exact editor, a canceled dispatch, and zero accompanying `input` events for this candidate. Record an attempt separately from a verified change. A host that ignores or rejects the event must leave the original intact. Never infer host acceptance from cancellation alone.
3. **Pending render.** Observe only the current composer and its existing identity guards. Treat any intervening draft edit or composition, independent input event, unexpected mutation, ownership loss or timeout as invalidation. Recognize only the next attributable render of the exact requested value. An unchanged immediate read may remain pending. Recheck same editor, visit, task, access, revision, focus and settled plain Slate state within the existing 500 ms write budget. The live 240 ms observation is evidence of asynchronous rendering. Use the observer and a bounded stabilization check rather than sleeping for that interval. Neither a visible-only mutation nor an unrelated render can establish success. Verify acceptance independently across site reloads before a routed release.
4. **Finalize and restore.** Complete one revision on verified apply. Keep the existing single-use transaction token and recheck exact replacement text, revision, focus, site scope, access and composition before invoking the same proven mechanism to restore. Reject replay and changes that restore the same text with a newer revision. Once the host accepted an event, its queued work is outside the extension's control. On a conflict, emit no follow-up write, no fallback, and no Undo. A failure to preserve user text during the pending window blocks that surface. Include overlap with a newer task and selection/focus continuity while the host is settling.
5. **Unsupported shapes.** Exercise mixed scripts, emoji, multiline, blank and trailing lines, mentions and attachments in fixtures. Keep multiline or rich shapes unavailable for this candidate unless exact bidirectional preservation and continued typing are verified on the actual site. Exercise actual IME as well as simulated composition, including a pre-existing composition and one that starts while the host render is pending. Verify same-node channel changes with separately consented live surfaces. Collect no chat content during the writer probes.

## Implementation order and verification commands

| Stage | Implementation and evidence |
| --- | --- |
| Baseline | Run the branded editor/context fixtures first to preserve the immediate native-control, plaintext, route and context behavior. Inventory all old receipt consumers and retain the visible-only negative case. |
| Contract and lease | Add typed preparation, bounded pending observation and session/transaction integration with a controlled host fixture. Run `corepack pnpm@12.29.0 prepare:extension`, `corepack pnpm@12.29.0 typecheck` and the generic editor write and lifecycle specs. |
| Discord writer | Connect the Site Integration writer and exercise both host and context suites. Include canceled-without-render, wrong target/range, reentrant input, route reuse, permission and task invalidation, expired proof and a new session on the same node, while recording native typing and zero programmatic submissions. |
| Live and delivery | Use only explicitly consented synthetic unsent drafts in isolated worlds. Compare complete writes and reverse writes against native typing, site re-render/reload and user edits on the actual surface. Distinguish accepted asynchronous rendering from DOM-only changes. Then run lint, formatting, unit, integration, the full E2E matrix, Chrome and Edge MV3 builds and the source/entry line-count scans before closing this slice. |

~~~powershell
$env:CHATDRAFT_TEST_BRANDED = '1'
$fixtureOutput = Join-Path ([IO.Path]::GetTempPath()) ('cdt-discord-writer-' + [Guid]::NewGuid().ToString('N'))
corepack pnpm@12.29.0 test:e2e tests/e2e/draft-editor-write.spec.ts tests/e2e/draft-editor-lifecycle.spec.ts tests/e2e/universal-editor.spec.ts tests/e2e/discord-channel-editor.spec.ts tests/e2e/discord-channel-host-edit.spec.ts tests/e2e/discord-channel-context.spec.ts --workers=2 --output $fixtureOutput --reporter=dot
corepack pnpm@12.29.0 lint
corepack pnpm@12.29.0 format:check
corepack pnpm@12.29.0 test
corepack pnpm@12.29.0 test:integration
corepack pnpm@12.29.0 build:chrome
corepack pnpm@12.29.0 build:edge
$fullOutput = Join-Path ([IO.Path]::GetTempPath()) ('cdt-discord-full-' + [Guid]::NewGuid().ToString('N'))
corepack pnpm@12.29.0 test:e2e --workers=2 --output $fullOutput --reporter=dot
~~~

Run builds from a fresh staging mirror to preserve existing output. Record the source scanner's file count, warnings, hard-limit violations, excluded and exempt paths, and the separate extension entrypoint check. Rerun required checks after any introduced failure is resolved.

## Exit and approval

Approve **P5-01C** before source or contract changes. The small shared contract change preserves ordinary writer behavior and avoids wiring a known false-success branch into the product. The migration is local to editor access, its caller, and test fixtures. A routed feature would increase the number of call sites and the cost of correcting a pending-write race. Keep the production route gated until authenticated browser and conversation coverage, host authority, revision-safe Undo, IME and an independent packaged acceptance plan are complete.

## Implementation and verification

December 14, 2026. The owner directed continued implementation of Discord and limited this delivery to that site. P5-01C now implements the local prepared event, explicit document lease, bounded render proof, revision and one-use Undo. The synchronous writer signatures still accept their original kind of input event. The existing Discord surface resolver and quote-omission requirement remain in effect. Only fixtures currently opt into the new Discord writer in the project source.

The render check requires a canceled exact scoped `beforeinput`, observed progression to the requested Slate text, a collapsed caret at the end, two stable animation frames, and current editor, conversation, task and access. A canceled event alone is insufficient. Unknown renders, new editor input or a composition transition, loss of scope or access, and proof timeout cannot produce an Undo token. Hold an ambiguous pending lease across a new session for the same element so a newer session cannot dispatch a competing write. Once a site handles the event, the page controls its queued work. Packaged activation still requires live race and persistence evidence.

| Verification | Actual result |
| --- | --- |
| Pre-change branded editor and context fixtures | 100 passed. |
| Type checking | The original workspace had stale generated WXT URL types. A fresh frozen install and `prepare:extension` with Node 24.24.0 and pnpm 12.29.0 generated current types. Strict type checking passed. |
| Lint and format | Passed after correcting three formatting findings. |
| Unit and integration | 174 unit and 67 integration tests passed. An earlier integration invocation preceded the builds and failed the six package-file checks. Running both builds before integration resolved that setup failure. |
| Branded editor matrix and full suite | 116 targeted cases passed while developing the writer. The final full run passed 206 cases, including installed Chrome and Edge fixtures. Packaged extension cases use the established browser harness. |
| Chrome and Edge builds | Both MV3 development builds passed in a fresh staging mirror. The packaged route still covers Universal Mode. |
| File governance | Two source/test files added and seven modified. Scan covered 116 handwritten TypeScript and JavaScript files, with zero above 300 or 500 lines. All six extension entry files were separately checked and none exceeded 100 lines. The session is 300 lines. Build outputs, dependencies, lockfiles, generated declarations and non-source file types were excluded from the main scan. There were zero exemptions requiring approval. |
| Authenticated Edge | The local writer probe installed and was verified enabled. The native toolbar actions did not yield an arming report, so the guard withheld synthetic input. The diagnostic was disabled, and the exact original composer was verified empty with no active reply. This establishes desktop cleanup only. Earlier P5-01B verified the raw host event independently. |
| Remaining | Actual application writer and Undo, inverse persistence, native IME and typing/route races, authenticated Chrome, private chat, threads, quote identity and dedicated packaged acceptance. |

~~~powershell
corepack pnpm@12.29.0 install --offline --frozen-lockfile --reporter=append-only
corepack pnpm@12.29.0 prepare:extension
corepack pnpm@12.29.0 typecheck
corepack pnpm@12.29.0 lint
corepack pnpm@12.29.0 format:check
corepack pnpm@12.29.0 test
corepack pnpm@12.29.0 build:chrome
corepack pnpm@12.29.0 build:edge
corepack pnpm@12.29.0 test:integration
$env:CHATDRAFT_TEST_BRANDED = '1'
$fullOutput = Join-Path ([IO.Path]::GetTempPath()) ('cdt-p501c-full-' + [Guid]::NewGuid().ToString('N'))
corepack pnpm@12.29.0 test:e2e --workers=2 --output $fullOutput --reporter=dot
~~~

The [next file-level plan](PHASE_5_DISCORD_PACKAGED_PLAN.md) covers site authorization, dedicated runtime and product-level verification. The authenticated and packaged evidence remains open.
