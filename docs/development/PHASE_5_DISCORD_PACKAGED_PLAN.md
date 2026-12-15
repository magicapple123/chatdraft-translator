# P5-01D Discord packaged integration plan

**Status: Owner-approved and implemented with automated verification. December 14, 2026.** The current delivery is limited to Discord. This plan connects the dedicated Discord server-channel path while preserving the existing Universal Mode and approved Provider disclosure. P5-01E covers Discord direct messages and threads after authenticated observation. FR-001, FR-002, FR-006, FR-008 through FR-012, FR-014 and FR-015 apply. [PRD](../product/PRD.md) · [P5-01C writer](PHASE_5_DISCORD_WRITER_PLAN.md) · [P5-01D verification](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Prerequisites and scope

The dedicated package depends on the writer proving authoritative, bidirectional edits in the actual supported Discord composer. Check exact text across reload, continued typing with an untouched later edit, pending application races, guarded Undo and IME. Run the initial package against the already reviewed top-level server-channel surface. Add direct-message and thread shapes only after identifying their actual editor and transcript ownership in consented sessions. Keep a plain draft eligible for translation only on the proven write path.

Expose Discord access as an explicit off-by-default action in Options. A supported Discord origin grant and saved site enablement are both needed. A Provider grant cannot substitute for site enablement. Keep the existing optional host declarations and explicitly request only the Discord HTTPS origin through the browser's native prompt. Site access will continue to depend on both checks even when a Chrome or Edge grant existed earlier. State missing, denied and revoked access through both locales. Site disablement invalidates routed work and Undo. Provider setup, confirmation and entitlement remain independently enforced.

For the currently focused editor, prefer the verified dedicated route when its site access and conversation ownership hold. Universal Mode can use a separately eligible ordinary editor when it is explicitly enabled. Any Universal task stays draft-only. A dedicated invocation that becomes stale stops and requires fresh user action. Context capture occurs only after an authorized explicit Translate invocation, obeys the current limits, and falls back to the draft on uncertain ownership or collection failure. Omit a quote without a unique current reference. Preview shows the exact effective, transmitted context read-only and uses the existing task's Confirm, Cancel and Undo. All submission remains manual.

## Files, ownership and estimated final lines

| Stage | File | Responsibility | Estimated lines |
| --- | --- | --- | --- |
| Access | `src/settings/translation-preferences.ts` | Add the validated dedicated Discord setting and preserve the v4 preference schema as a migration input. | 75–105 |
| Access | `src/settings/settings-record.ts` | Migrate v4 and older settings to the next version with Discord off, preserving target, Provider records, acknowledgments and recovery behavior. | 160–215 |
| Access | `src/settings/settings-store.ts` | Persist revision-checked enablement with the existing serialized settings write. | 165–235 |
| Access | `src/runtime/discord-access.ts` | Own the exact host predicate, native permission operation and normalized grant state for trusted runtime contexts. | 55–100 |
| Access | `src/runtime/settings-protocol.ts` and `src/runtime/settings-worker.ts` | Carry the safe Options-facing access state and keep site grant changes distinct from Provider entitlement. | 105–160 each |
| Access | `src/ui/DiscordAccess.tsx` and `src/ui/Options.tsx` | Offer the site's grant action and show the current enablement, denial and revoke state. | 65–110 and 140–180 |
| Access and UI | `src/i18n/en.ts` and `src/i18n/zh-CN.ts` | Localize site state and the read-only Preview context view. | 125–175 each |
| Routing | `src/runtime/translation-wire.ts` | Validate the authorized route choice and bounded context limits for an invocation, retaining exact document and claim identities. | 185–235 |
| Routing | `src/runtime/universal-invocation.ts` | Reuse the worker's active-tab lifecycle and invitations for the authorized route. Keep credential and destination authorization in the worker. | 245–300 |
| Routing | `src/runtime/universal-document.ts` | Choose the eligible binding and compose document-scoped Discord write leases. Reuse the existing per-editor ready/working/preview/undo lifecycle. | 245–300 |
| Routing | `src/runtime/universal-action.ts` | Share invocation admission and dispatch the dedicated binding with the existing context capture. Keep generic fallback draft-only. | 100–160 |
| Routing | `src/website-integration/discord/channel-draft.ts` | Compose the already-proven surface, context resolver, editor session, transaction and Undo into an `EditorTaskBinding`. | 90–145 |
| UI | `src/ui/UniversalControls.tsx` | Present read-only effective context for a dedicated Preview and preserve existing focus and accessible action behavior. | 245–300 |
| Verification | `tests/unit/settings-record.test.ts`, `tests/integration/settings-store.test.ts`, `tests/integration/settings-runtime.test.ts` | Add migration and safe settings exposure checks. Keep valid older records and future-version recovery in coverage. | At or below 300 per file |
| Verification | `tests/e2e/discord-dispatch.spec.ts` | Branded packaged test with a Discord-shaped synthetic origin and controllable Provider. Verify permission separation, context, task invalidation and draft commit. | 160–250 |
| Verification | `tests/e2e/universal-dispatch.spec.ts` | Reuse the existing draft-only coverage. Verify that an unrelated host grant and disabled Discord access do not implicitly admit a dedicated task. | At or below 300 |

Runtime composes the site and UI. Site Integration owns the handler, context collector, writer and Undo and does not depend on the worker or model. Settings owns persisted schema and pure validation. The worker owns permission and Provider checks and authenticates path, tab, frame, browser document, claim, task and active sender. The wire module defines plain route messages. Keep the existing script path, UI entrypoints and manifest access. If the current orchestration file would exceed 300 lines, document and review a specific cohesion-based extraction before expanding it further.

## Order and verification

1. **Settings and permission.** Add the migration and Options enablement through the exact site predicate. Run `corepack pnpm@12.29.0 prepare:extension`, `corepack pnpm@12.29.0 typecheck`, and `corepack pnpm@12.29.0 test`. Run the settings integration after building both targets. Verify native grant, denial, revocation and manual re-enable; retain stored Provider and locale on update.
2. **Document and worker route.** Wire the dedicated binding into the existing task path. Verify the disabled setting or absent grant has zero dedicated context collection and Provider work. Verify eligible dedicated precedence, bounded effective context, ignored stale navigation and late result, same-node room reuse, task concurrency, edit conflict, cancellation, timeout and unsupported shapes. Run the existing editor and context matrix plus `corepack pnpm@12.29.0 test:e2e tests/e2e/discord-dispatch.spec.ts tests/e2e/universal-dispatch.spec.ts tests/e2e/discord-channel-host-edit.spec.ts --workers=2 --output <fresh-path>` with installed Chrome and Edge fixtures.
3. **Preview and final gate.** Verify original, completed translation and exact effective read-only context, then Confirm, Cancel and single-use Undo including locale changes and focus. Run lint, formatting, type checks, both MV3 builds, unit, integration, the full browser suite and source/entry size scans. Validate the packaged route on the actual consented server-channel, private-chat and thread surfaces before naming them as supported. Keep live multiline, IME and quote evidence specific to each surface, and preserve source through all failure trials.

Use synthetic test drafts and a controllable Provider in the packaged fixture. Use only the chosen Provider during live acceptance, with its exact disclosures acknowledged. Keep browser versions and acceptance scope visible in the compatibility record. Missing authenticated or routing evidence keeps the relevant milestone open.

## Scope after Discord

Update the matching bilingual README status, privacy and permission description, compatibility matrix, task board and release checklist after verification. Produce clean local Chrome and Edge builds and installation materials. Defer dedicated Telegram Web, Reddit, X and WhatsApp Web work for this delivery. Verify the current Universal Mode boundary independently. Store submission and public support claims are separate release actions.

## Implementation and verification

The approved source plan is implemented. Settings migration, separate Discord host permission, worker admission, dedicated channel routing, effective-context Preview and safe Universal Mode fallback are covered by source and packaged fixtures.

On Node.js 24.24.0 and pnpm 12.29.0, a fresh offline frozen install passed WXT preparation, strict TypeScript, ESLint, Prettier, 175 unit tests, 67 integration tests, and both MV3 builds. Focused browser checks passed 36 cases and the full Playwright suite passed 214. The final source scan found 129 handwritten files, zero over 300 or 500 lines, and zero entry files over 100 lines. See the [verification record](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md) for artifact and scope details.

The packaged route has not passed live acceptance in the installed browsers. Edge Options did not maintain a usable settings connection during the attempt, so no site grant, Provider, model request or live draft write was made. Chrome native permission and site acceptance also remain open. Keep P5-01D in progress until the actual package passes the approved server-channel matrix. Direct-message and thread paths remain under P5-01E. The four other site adapters remain deferred.
