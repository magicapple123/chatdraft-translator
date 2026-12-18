# Agent Handoff

> **Branch snapshot (2026-12-17):** `feature/cloud-acceptance-agent-audit` (based on `feature/instagram-context`) now carries the experimental Reply suggestions feature (FR-021, settings v11, protocol v3, default `Ctrl+Shift+7`) alongside the GitHub installed Chrome/Edge acceptance and executable agent-context audit. `main` at v0.1.0, the in-review Edge submission and its live privacy policy are untouched. Start with the newest [Reply suggestions handoff](#reply-suggestions-handoff--2026-12-17) or run `pnpm agent:context`; earlier sections are append-only history.

Resume with the [Release 0.1.0 and Edge submission handoff](#release-010-and-edge-submission--2026-12-16) and [current state](CURRENT_STATE.md#release-010-and-edge-submission--2026-12-16). The [GitHub publication handoff](#github-publication-and-ci--2026-12-16) precedes it; The [strengthened translation styles handoff](#strengthened-translation-styles--2026-12-15) precedes it; The [Instagram direct messages handoff](#instagram-direct-messages-and-settings-v9--2026-12-15), [provider test latency](#provider-test-latency--2026-12-15), [repeated IME readiness](#repeated-ime-translation-readiness--2026-12-15) and [Settings prototype refactor](#settings-prototype-refactor--2026-12-15) precede it; the [selection hardening handoff](#selection-hardening-and-experimental-context--2026-12-15) remains the broader behavior baseline.

2026-12-14 · Phase 0 · Codex

## Delivered

- Started from an empty project folder and verified an empty public GitHub repository. Local Git metadata now defines `main` and `origin`. The new files remain untracked for review. See the [intake](PROJECT_AUDIT.md) and [current state](CURRENT_STATE.md).
- Reconstructed the owner-supplied product baseline as the English [PRD](../product/PRD.md) with stable requirements and planned acceptance IDs. Added [scenarios](../product/USER_SCENARIOS.md), [competitive analysis](../product/COMPETITIVE_ANALYSIS.md) and the paired [English](../../README.md) and [Simplified Chinese](../../README.zh-CN.md) READMEs.
- Delivered the [A–N risk audit](PROJECT_RISK_AUDIT.md), [implementation plan](IMPLEMENTATION_PLAN.md), [task board](TASK_BOARD.md), [changelog](CHANGELOG.md) and this handoff. P0-01 through P0-03 are completed documentation and intake tasks. P0-04 awaits owner review.
- Established the proposed [architecture](../architecture/TDD.md), [runtime and module contracts](../architecture/API_CONTRACTS.md), [nine ADRs](../architecture/ADR/README.md), [privacy specification](../security/PRIVACY.md), [UI guidelines](../design/UI_GUIDELINES.md) and [interaction specification](../design/INTERACTION_SPEC.md).
- Created the [test plan](../quality/TESTING.md), [site/browser compatibility matrix](../quality/COMPATIBILITY.md), and [benchmark definitions](../quality/BENCHMARK.md). All extension, site, Provider and application UI results remain unrun.
- Added permanent [Agent rules](../../AGENTS.md) for pre-coding module approval, exact file-size thresholds, dependency discipline, behavior-preserving splits, verification and handoff. Required behavior is documented in the repository and applies regardless of available tools.
- Added the owner-approved [Apache-2.0 license](../../LICENSE) and [original PNG](../../assets/brand/chatdraft-translator-source.png). The icon was inspected and retained byte-for-byte. Derived display sizes and small-icon appearance remain P8-01 verification.

## Pending decisions and work

Owner review is required for P0-04 and the bounded Phase 1 scope. The exact questions, choices and delay effects are in the [risk audit](PROJECT_RISK_AUDIT.md).

| Gate | Topic |
| --- | --- |
| Q-01 | Optional per-site grants and a separate Provider host grant |
| Q-02 | HTTPS-only Provider URLs or controlled HTTP loopback |
| Q-03 | Reddit Chat and X private chats or specified public composer surfaces too |
| Q-04 | Timing of disclosure to the user before third-party transfer |

The first module implementation plan must cover the required file-level scope, estimates, interfaces, order and verification. No feature implementation or dependency install was authorized or started in this audit. In particular, Phase 2 owns the localization resources and trusted settings foundation, and Phase 6 owns product UI and interactive language changes.

## Risks and limits

- Composer identity, conversation scope, framework write acceptance and race/Undo safety need evidence from every site. Fixtures alone cannot verify live compatibility.
- A lost worker, permission, port, editor or document cannot resurrect the right to write. Test actual Chrome and Edge behavior.
- Test Key isolation and migration failure across install, upgrade and restart. Track site/provider scope and data disclosure separately until approved.
- Test terminal streaming markers together with full output validation, and distinguish primary versus independent compatible Provider evidence. Set the context hard ceiling from measured cases. No tests, builds or branded extension runs occurred at this stage.
- The original PRD draft may exist outside the inspected checkout and GitHub repository. Preserve and reconcile it if presented.

## Next handoff action

1. Read [AGENTS.md](../../AGENTS.md), [PRD](../product/PRD.md), [TDD](../architecture/TDD.md), [state](CURRENT_STATE.md), [task board](TASK_BOARD.md) and [changelog](CHANGELOG.md), then inspect the local files and Git state.
2. Record the product owner's answers and the approved Phase 1 scope. Obtain consented synthetic test accounts or credentials only where required for an authorized experiment.
3. Run approved P1-01 through P1-05 work under the relevant ADRs. Keep runtime, live editor, Provider, storage and locale/browser evidence reproducible, scoped and sanitized. Update the [compatibility matrix](../quality/COMPATIBILITY.md) and proposals with observed results and missing evidence.
4. Use P1-06 to submit the Phase 2 module and dependency plan for owner approval. Keep the next implementation restricted to the approved scope and recorded decisions.

## Owner follow-up · 2026-12-14

The owner resolved Q-01 through Q-04 and added FR-015. Read the latest [PRD addendum](../product/PRD.md), [risk update](PROJECT_RISK_AUDIT.md), [task status changes](TASK_BOARD.md), [ADR-010](../architecture/ADR/0010-universal-input-translation.md) and [state snapshot](CURRENT_STATE.md) before resuming. The decision table above records Phase 0's earlier questions.

- Q-01. Request optional access per separately enabled supported site and a separate Provider host grant.
- Q-02. Allow explicitly configured HTTP loopback alongside HTTPS. Confirm canonical addresses, exact endpoint checks and supported browser match patterns in P1-03 and TC-21.
- Q-03. Use Reddit Chat and X private direct-message/Chat in the dedicated integration. Generic eligible public fields can translate a single draft through Universal Mode.
- Q-04. Show the recipient and transferred data types during setup and before first transfer to each new or changed destination.
- FR-015. Persist Universal Mode off by default until the user explicitly enables it. Translating an eligible ordinary field uses a browser-authorized explicit invocation and only that field's draft. Preserve existing adapter priority, safe writes, Undo and manual submission. P1-07 validates the access mechanism, P4-03 adds integration, and P6-03 delivers the UX under the approved coding plan.

The current validation evidence includes official documentation review and a local Node parser example, with brand/browser and live Provider behavior untested. Scope, permission, and feature code are ready for a bounded plan, subject to the existing implementation gate.

## Phase 1 validation handoff - 2026-12-14

The [current snapshot](CURRENT_STATE.md) and [task board](TASK_BOARD.md) govern. P0-04 is DONE, P1-06 is REVIEW, and P2-01/P2-02 await scoped approval.

1. Read [Phase 1 validation](PHASE_1_VALIDATION.md) and the [Phase 2 proposal](PHASE_2_MODULE_PLAN.md) with the relevant ADRs. The evidence covers disposable fixtures, a local model and anonymous routes. The extension still needs its first build, app tests and screenshots.
2. After approval, implement P2-01/P2-02 within the file-level plan. Repeat resolution and verify both generated manifests, revision-aware settings, locale propagation and both branded installs. Record which P1-04 and P1-05 cases are proven and which remain open.
3. For P1-02, use consented Discord, Telegram Web, Reddit Chat, X private messaging and WhatsApp Web sessions with synthetic conversations. Record native or controlled editor behavior, frames, chat switching, replies, IME, write stability and Undo by site.
4. For P1-03, verify the approved local HTTP policy through actual permission and destination checks. Arrange a consented HTTPS endpoint, model and test credential through a trusted input or secret store. Preserve 2,000 as the user default while deriving the separate hard ceiling.
5. For P1-01/P1-07, verify native shortcuts, popup focus, interactive grants/revocation and Edge natural wake. Generic page access and its settings control remain in their later implementation phases.

The historical probe automation driver and exact corpus strings are absent from the repository. Repeat the procedures with documented synthetic inputs when closing acceptance items.

## Phase 2 handoff - 2026-12-14

The owner approved the [Phase 2 plan](PHASE_2_MODULE_PLAN.md). P1-06, P2-01 and P2-02 reached scoped local acceptance. The [verification report](PHASE_2_VERIFICATION.md) records commands, installed browser evidence, tests, package size and scan results. Q-02 permits explicitly configured HTTP loopback and the stored Universal Mode preference defaults to off.

1. Read [AGENTS.md](../../AGENTS.md), the [current state](CURRENT_STATE.md), [task board](TASK_BOARD.md) and [settings contracts](../architecture/API_CONTRACTS.md). Check Git and preserve any untracked work. Verify under the pinned Node and pnpm environment.
2. Start P3-01 after approval of the [Provider module plan](PHASE_3_MODULE_PLAN.md). Require positive stream completion, exact destination authorization, bounded parsing and typed failure before adding any translation integration.
3. Continue P1-03 with synthetic endpoints and a consented local model. A hosted HTTPS endpoint, model and authorized test credential through a trusted mechanism are needed for hosted compatibility. Keep 2,000 as the user default while measuring the separate hard ceiling.
4. Keep P1-02 open pending consented Discord, Telegram Web, Reddit Chat, X private messaging and WhatsApp Web sessions. Keep interactive permissions, native popup focus, the common browser floor and active request interruption under their own verification scopes.

GitHub Actions has no hosted run for the uncommitted tree. The branded checks used disposable profiles and confirmed extension-page behavior. The native popup and real site editors require their own evidence.

## P3-01 delivered - 2026-12-14

P3-01 implemented the owner-approved [Provider file plan](PHASE_3_MODULE_PLAN.md). The owner authorized the DeepSeek environment credential for a synthetic test. Read the [verification](PHASE_3_VERIFICATION.md), [Provider contract](../architecture/API_CONTRACTS.md#provider-boundary) and [current task board](TASK_BOARD.md) before resuming. The repository still holds the local uncommitted 0.0.1 development baseline. The transport is independent of the bundled settings worker.

1. After approval of the [P3-02 plan](PHASE_3_CORE_PLAN.md), implement task lifecycle, style instructions, context budgeting and composition within its named files. Reuse the synthetic corpus to check actual composed usage and keep 2,000 as the context default.
2. Continue separate browser validation of interactive grants and revocation, disclosure before egress, native Commands dispatch and popup/editor focus, store or schema-changing updates, and version floor. Same-ID unpacked v1 updates and forced worker interruption with a bound fixture port passed in both installed browsers. The optional localhost request remained pending in both headless sessions. Start dedicated adapter acceptance when the five consented authenticated sessions are ready.
3. Preserve the current manifests and trusted settings while working in the core. A complete transport result alone supplies no permission to write to a composer. Future runtime integration owns verified scope, draft revisions and write authorization.
4. Tailwind now scans the UI and extension entrypoint directories. Keep production utility references in those directories or explicitly extend the source list as part of the owning feature. Repeat the manifest integration tests and compare full artifact inventories for release candidates. [CSS regression and build evidence](PHASE_3_VERIFICATION.md#tailwind-source-scope-and-repeat-builds)

## P3-02 delivered and P4-01 ready for review - 2026-12-14

1. Read the [current state](CURRENT_STATE.md), [task board](TASK_BOARD.md), [implemented core contracts](../architecture/API_CONTRACTS.md#implemented-p3-02-translation-core) and [P3-02 verification](PHASE_3_VERIFICATION.md#p3-02-translation-core-verification). The owner-approved core files and all their required verification are complete. Instant completion carries verified text. Preview completion also carries the effective context. Preserve the distinction between request settlement and current editor ownership.
2. Obtain approval for the concrete [P4-01 module plan](PHASE_4_EDITOR_PLAN.md). Start with native and controlled editor fixtures and guarded Undo. Read ADR-007 before coding. Both branded browser experiments retained controlled textarea edits after React render. The native plaintext edit showed extra line separators with the sampled multiline shapes. Establish exact text and host state before including a shape.
3. Chrome for Testing 139 is the highest observed fail-closed build and 140 is the lowest passing settings candidate in the measured set. Maintain the trusted storage boundary. Run branded and feature-level version checks when the production translation path exists. Use short fresh Playwright output paths on Windows for its nested LevelDB profiles.
4. Keep browser-native Commands, permission consent and revoke, popup focus, disclosure, site context and all five authenticated composer validations open. The current extension integrates settings and requires its runtime and editor milestones for working translation. Open-source publication and store release have their own approval and validation.
5. Use Node 24.24.0 and Corepack pnpm 12.29.0. Run WXT preparation after the frozen install and before strict type checking in a clean copy. Use sequential Windows test runs. Keep real customer data and any credential out of reports, files and console output.

## P4-01 handoff

December 14, 2026.

1. P4-01 is complete under its approved ten-file plan. Read the [verified editor contract](../architecture/API_CONTRACTS.md#implemented-p4-01-local-editor-contract), [ADR-007](../architecture/ADR/0007-draft-write-and-undo.md) and [commands and results](PHASE_4_EDITOR_PLAN.md#implementation-and-verification). Use the same state and transaction boundaries in later adapters.
2. A native prototype setter plus input event preserved controlled textarea state. Supported plaintext uses text nodes and an explicit trailing caret placeholder. Refuse arbitrary rich DOM and hosts without authoritative verification. Preserve user edits during host verification and keep the 500 ms bound. Attach the session before IME starts and use adapter invalidation for host changes without DOM signals.
3. Site access withholding, restoration and revocation produced matching permission and injection outcomes in fresh Chrome and Edge profiles. Native optional consent, Commands, application invalidation, real editors and integrated permissions remain open. [Access evidence](PHASE_4_EDITOR_PLAN.md#browser-managed-access-check)
4. The [P4-02 and P4-03 plans](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md) are reviewable together under the file-level policy. P4-02 stays inside a proven conversation. P4-03 starts from the owner-approved off-by-default generic mode and proves the focused-editor screening boundary with synthetic inputs. The real browser invocation and content routing are still gated on their own verification.
5. Preserve the uncommitted workspace. Build in a fresh copy, use the existing dependency pins, set short Playwright output paths, and keep packaged and synthetic evidence separate. See the [task board](TASK_BOARD.md) for the open acceptance sequence.

## P4-02 and P4-03 handoff

December 14, 2026.

1. Both approved implementation slices are complete at fixture scope. Read the [local contracts](../architecture/API_CONTRACTS.md#implemented-p4-02-and-p4-03-local-contracts), [delivery and verification](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification), and the latest [task board](TASK_BOARD.md).
2. A site supplies a conversation visit and concrete transcript, metadata-only candidates and the scoped quote lookup. Keep the resolver bounded. Prove candidate membership and use whole visible text excerpts. Fall back to draft-only for a still-current draft when collection fails. Revalidate the draft before dispatch.
3. The generic binding requires trusted exact tab/frame/document evidence, enabled mode, focused local field, composition readiness and a host verifier. Use the access subscription and abort signal to invalidate and cancel the corresponding runtime work. Keep unsupported rich fields outside the verified write paths.
4. Both headless installed browsers hit the same exact test document from a DevTools-opened popup and reported focus in both contexts. Verify real desktop focus and native gestures before relying on popup focus in production. Secure live site evidence using synthetic conversations in consented authenticated sessions.
5. Review the [P4-04 file-level plan](PHASE_4_RUNTIME_BRIDGE_PLAN.md) for a test-only end-to-end worker/document path. The phase may start after that plan receives product-owner approval. The shipped development package still exposes settings. Record browser versions, exact tests and release gates.

## P4-04 handoff · 2026-12-14

1. P4-04 is complete at its approved fixture scope. Read the [wire contract](../architecture/API_CONTRACTS.md#implemented-p4-04-translation-port-contracts) and [tested commands](PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification).
2. Keep one invitation and task UUID per operation, with a port bound to the browser's exact active document and composer. Provider configuration, permissions and disclosure are trusted-worker concerns. Content owns the snapshot and final edit. Port disconnect cancels in-flight work and clears local result and Undo state. The test worker persists only its synthetic Provider credential.
3. Use the boot UUID to verify worker replacement. A Playwright wrapper can survive a restart. The test driver uses real socket closure, editor preservation and new-invocation assertions. Chrome and Edge use separate disposable profiles.
4. Review [translation settings](PHASE_6_TRANSLATION_SETTINGS_PLAN.md) before the next qualifying coding task. Production shortcut, consent, disclosure, content routing and live sites remain open. Follow the latest [task board](TASK_BOARD.md) and preserve the uncommitted local baseline.

## Packaged translation settings handoff · 2026-12-14

1. The approved settings slice is complete. Review the [implementation and verified commands](PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification) and [v2 contract](../architecture/API_CONTRACTS.md#implemented-v2-translation-settings-historical).
2. Keep the saved target independent of the display locale. The initial target and default Provider are unset by design. A removed default stays unset until an explicit choice. The stored Universal Mode flag defaults to false. Its production switch-off invalidation requires the browser route.
3. Options shows the effective endpoint and data types. The runtime still needs an endpoint-specific first-transfer gate and separate authorization for the source and Provider. Keep credentials out of content scripts, Popup responses and local diagnostics. Continue using synthetic keys in automated tests.
4. The next file-level review covers a native command, a focused editor, Provider access and destination acknowledgement. [Runtime plan](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md). Desktop popup routing, in-page UX and five authenticated site paths retain their own acceptance gates.

## P6-04 Provider access handoff

December 14, 2026.

1. The approved Provider access work is delivered at setup and authorization-gate scope. Read the [v3 contracts](../architecture/API_CONTRACTS.md#implemented-v3-provider-access-settings) and [run evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification). Keep confirmation and the browser grant as independent checks. Migration deliberately starts with confirmations unset.
2. Retain the exact Provider revision and endpoint checks before fetch. Connect active request and document invalidation to the selected Provider and the source document when the route is implemented. Leave API keys and chat text out of all low-trust views and diagnostics.
3. Both branded desktop browsers granted temporary access from a Commands chord while the editor was composing. Review the [observations and revised module plan](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#native-activation-evidence). The fresh-document retry changes the invocation workflow and requires owner review. Validate true Windows IME, keyboard timing, native focus and wake before product capture.
4. Reuse the verified P4-04 port and local editor guards. Maintain explicit Preview confirmation, cancellation and one-use Undo. Require packaged loopback success and failure cases and zero submissions. Keep the five authenticated site validations and live release checks on their current task-board gates.

## Packaged Universal Mode handoff

December 14, 2026.

1. The owner-approved native retry route is implemented. Read the [runtime contract](../architecture/API_CONTRACTS.md#implemented-packaged-universal-mode), [ADR-010](../architecture/ADR/0010-universal-input-translation.md) and [verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification). Retain metadata-only preparation, an explicit fresh invitation, exact document and Provider checks, and the local draft revision before every write.
2. Both installed brands passed Windows Commands, Preview and Undo, natural idle/wake, active Provider revocation and endpoint-change cancellation. The 134-case browser suite includes eight packaged cases which use Chromium and a test-only command driver. The desktop tests load the unchanged target packages. For future captures use `caret: 'initial'` so the test screenshot leaves the editor style intact.
3. Repeat same-editor Windows Microsoft Pinyin recovery manually in both brands. The native composing probe verified zero transfer and recovery after reload. It did not establish the trusted completion event needed for same-document recovery. The Chromium test protocol does establish that case in the automated package fixture. Reproduce and record the real event, focus, draft, network count and final write without using a real chat.
4. Keep P6-04 open for the native IME recovery evidence. P6-01 through P6-03 retain larger settings, overlay and generic coverage work. P1-02 and P5-01 through P5-05 need authenticated consented editors and synthetic conversations. Begin with Discord under the separate file-level plan. Review the task board for popup, frames, branded version floor, Provider and release work. Publication has its own approval.
5. Preserve the uncommitted local workspace. Use Node.js 24.24.0, Corepack pnpm 12.29.0 and a fresh copy for builds. The final package, native testing steps, module boundaries and the file-size review are recorded in the verification section.

## Desktop acceptance handoff

December 14, 2026.

1. P6-04 is complete at its approved top-level Windows scope. Both installed browsers accepted a real Pinyin candidate, refocused the same editor in the original document and completed one explicit translation and Undo. The native capture showed zero egress during composition. [Desktop evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback)
2. Use the committed candidate and subsequent trusted non-composing key release when repeating the native check. The test platform's `compositionend` event carried `isTrusted === false`. Retain the extension's verified readiness gate and the explicit user retry. The temporary test-page observer can show this event sequence separately from application readiness.
3. The authorized captured-draft boundary now selects `NO_DRAFT` for blank and whitespace-only fields before the translation request. Keep the strict message shape and the guarded capture. Both builds, 153 unit, 63 integration, 138 end-to-end tests and the installed-browser empty-draft checks passed.
4. Resume consented authenticated editor observation with Discord before the other launch sites. Continue the separately scoped popup, frame, UX and release gates in the [task board](TASK_BOARD.md). Use fresh staging and preserve the uncommitted local baseline.

## Desktop follow-up handoff

December 14, 2026.

1. Read the [desktop verification](PHASE_7_DESKTOP_VERIFICATION.md) and [current task-board checkpoint](TASK_BOARD.md#desktop-follow-up-checkpoint). The existing packaged shortcut code is unchanged. WXT discovers the four new raster icons in `public/icon/`.
2. Use the prior native loopback recipe to reproduce forced termination while streaming. Native menu evidence used only editor metadata and exact returned document IDs. Keep source capabilities distinct from Provider grants. Complete the legitimate browser popup focus transfer and product dispatch validation before implementing a toolbar Translate action.
3. The real Provider probes used one synthetic draft per successful brand and Provider sample. For live credentials keep the protected original service endpoint fixed and use the authorized secret mechanism. For local Ollama use a dedicated extension-origin allowlist. Record model success and transport success independently.
4. Review the [file-level setup and overlay plan](PHASE_6_SETUP_AND_OVERLAY_PLAN.md) with the owner before implementing either slice. Use the measured bottom-right collision as the regression fixture. Keep site-specific readiness and style or context settings on their linked plans.
5. Start the Discord observation when a consented synthetic test session is reachable. A Chrome update with an actual new worker and a first write that persists v3 remains the open storage result. Keep the uncommitted local baseline and reproducible packages.

## Setup and toolbar handoff

December 14, 2026.

1. Read the [delivery evidence](PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md) and the [task board](TASK_BOARD.md#setup-and-toolbar-checkpoint). Preserve Display Language as the first keyboard control. Setup navigation moves focus within trusted Options. Keep native grants on the existing explicit consent button.
2. Verify shortcut refresh with actual browser tab activation when testing the real settings. Playwright's focus emulation can hold an Options tab active throughout a shortcut edit. The final native observation confirmed both updating and clearing a shortcut.
3. Keep Universal Mode Preview placement scoped to its field and closed-shadow controls. Use compact long-text, browser zoom, editor-move, cancel and Undo checks. Repeat dedicated site placement and screen-reader review when the supported editor surface exists.
4. Derive extension icons from the transparent cutout with the intended raster sizes. Keep the original and older opaque assets separately. Both packaged MV3 manifests now have explicit toolbar and product icon paths.
5. Obtain review of the [style and context plan](PHASE_6_STYLE_AND_CONTEXT_PLAN.md) before coding that slice. The consented Discord session is the next authenticated-site prerequisite. Confirm the installed Chrome update and browser floor under their open tasks.

## Style settings and Discord handoff

December 14, 2026.

1. Use the [current verification record](PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md) and its local Chrome and Edge package paths. Keep built-in IDs and prompt instructions stable, carry optional custom guidance only with the selected custom style, and preserve the current Options-only view.
2. Verify raw persisted version and the exact prior Provider values inside trusted synthetic test workers. The seeded migration passed both native brands. The marked same-ID Edge run passed after an explicit reload. For Chrome, distinguish manifest identity and static resource bytes from the worker serving the settings port. The observed driver retained an older marked worker and could not reopen Options after reload.
3. Read the [Edge Discord observation](DISCORD_CHANNEL_OBSERVATION.md). Use a consented synthetic server channel, private conversation and thread to measure focused Slate ownership, actual writes, continued typing, replay rejection, Undo and quote isolation. Then prepare the concrete P5-01 file plan for review. Keep dedicated support status open until the Chrome and Edge matrix passes.
4. The [task board](TASK_BOARD.md#style-preferences-and-first-authenticated-discord-observation) owns the remaining checkpoints. A release or publication still has a separate approval gate.

## Discord native draft handoff

1. Read the [live verification](DISCORD_LIVE_DRAFT_VERIFICATION.md). Treat the authorized server-channel result as writer evidence for one Edge surface. Native writes emitted trusted input events and may deliver more than one event per edit.
2. A public test notice was prepared as a draft. The owner controls submission. Use only the exact test notice for reply and cancellation evidence if it is posted. Preserve any existing unrelated draft, refrain from capturing participant messages, and record only scoped metadata.
3. Review the [P5-01A file-level proposal](PHASE_5_DISCORD_CHANNEL_PLAN.md) before coding, especially the shared editor receipt. Keep isolated-world and packaged acceptance separate. Follow the [task board](TASK_BOARD.md#discord-live-draft-checkpoint) for pending variants.

## Discord host acceptance follow-up

Supersede the earlier live probe as writer evidence. The rendered notice created through the developer console still had the placeholder and could not be manually submitted. The site accepted normal keyboard entry structurally and the owner retains the send action. Use the [correction](DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission) and add the negative case from the [updated adapter plan](PHASE_5_DISCORD_CHANNEL_PLAN.md#required-host-acceptance-regression) before accepting a production writer.

## Discord reply verification handoff

1. The owner manually posted the notice, and native Reply and Cancel passed for the exact row and composer in one Edge server channel. The composer was restored to empty after the nonempty case. Use the [live and fixture record](DISCORD_LIVE_DRAFT_VERIFICATION.md#owner-submission-and-native-reply-verification) for observed outcomes.
2. Demonstrate that the active reply resolves to one mounted message in the same proven transcript. Verify the resolver clears its quote after Cancel and rejects stale or ambiguous references after panel or channel changes. Obtain independently consented Chrome, direct-message and thread sessions for those variants.
3. After the [file-level plan](PHASE_5_DISCORD_CHANNEL_PLAN.md) is approved, prove that the isolated extension writer changes the host-recognized draft and survives a genuine Discord re-render. Include the visible-text-only false-positive regression and verify Undo before enabling dedicated routing.

## Discord isolated-writer handoff

1. The owner approved P5-01A. Use the [verification record](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md) for the eight new files, two shared editor changes, clean-build results, and actual Edge trial.
2. The isolated-world trial verified a focused Slate composer in the exact channel. Its native writer delivered one trusted input, removed the Slate text leaf and failed host acceptance. The source draft reappeared after reload. Native keyboard cleanup restored the initially empty composer. The site's native reply indicator did not expose a reliable message identity.
3. Keep the Discord code out of production entrypoints. Seek approval for the [bounded beforeinput experiment](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#next-decision). Make a revised module plan only after a candidate proves host persistence and exact restoration. Continue the separately tracked Chrome, direct-message, thread, live composition and packaged acceptance requirements.

## Discord beforeinput handoff

1. Read the [approved P5-01B evidence](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment). One isolated Edge server channel accepted a canceled, scoped `insertReplacementText` event, rendered asynchronously without an `input` event, persisted the replacement and allowed continued typing. The timing path restored the exact source and refused replay.
2. Resume desktop cleanup only after re-verifying the original authorized channel and composer. Check the result of an independent reload for the guarded inverse. Clear only a recognized synthetic draft, verify the composer is empty with no active reply, and disable the two temporary diagnostics by exact name. Keep identifiers and chat contents out of project artifacts.
3. P5-01C stays at owner review. Hold source changes until the [file-level plan](PHASE_5_DISCORD_WRITER_PLAN.md) is approved. Keep separate live checks for multiline, IME, route and typing races, quote ownership, Chrome, DMs, threads, and the package path.

## Discord-only delivery handoff

1. Use the [P5-01C delivery evidence](PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification). Keep the local asynchronous receipt separate from earlier raw experimental outcomes and the existing production runtime. The authenticated follow-up requires a diagnostic action that actually arms on the exact authorized composer.
2. Verify the actual writer, persistence of the forward and inverse edits, native continuation and IME, same-node scope changes and single-use Undo. Bring authenticated Chrome, Discord direct-message and thread test surfaces into the independently observed matrix. Keep quote omission unless one explicit same-conversation message identity is proven.
3. Review the [P5-01D file plan](PHASE_5_DISCORD_PACKAGED_PLAN.md) before changing the packaged path. Include explicit per-site permission, dedicated admission, safe draft-only fallback, scoped Preview context and the approved Provider boundary.
4. The current owner scope is Discord and a local delivery closeout. Other dedicated adapters are deferred. The workspace still has no first commit. Save the verified candidate package identity and scope during release preparation.

## P5-01D packaged route handoff

This section supersedes the earlier P5-01D review instructions. The owner approved the file plan and the packaged integration is implemented. Read [the implementation and verification record](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md), the [current state](CURRENT_STATE.md#discord-packaged-checkpoint), and the [task board](TASK_BOARD.md#discord-only-delivery-checkpoint).

1. The fresh final mirror passed strict typing, lint, formatting, 175 unit tests, 67 integration tests, both MV3 builds, 36 focused browser cases and 214 full Playwright cases. The source size scan found no file or entrypoint over the project thresholds.
2. The Playwright Discord harness uses a synthetic Discord-shaped route, a mocked Discord host grant and a controlled local Provider. It verifies Preview context, replacement, Undo, site opt-in, revocation and nearby Universal Mode isolation. These results do not establish native Edge/Chrome site permission or authenticated Discord acceptance.
3. An authenticated Edge Options page did not maintain its settings connection during the live setup attempt. No Discord permission was requested and no Provider was added or changed. The DeepSeek API-key value was not used, stored or sent, no request was made, and no draft was entered or submitted. The packaged live server-channel matrix remains open.
4. Use only the owner's existing server-channel test scope for the next live attempt. Do not switch conversations or send messages. P5-01E remains blocked until separately consented DM/thread surfaces are available. The other dedicated sites remain deferred.
5. Local 0.0.1 archives exist for Chrome and Edge and have the same SHA-256 recorded in the verification report. They are developer verification artifacts, not a release candidate. No commit or public distribution has occurred.

## Pre-release closeout handoff · 2026-12-14

The owner approved a Discord server-channel-only release candidate. Keep Discord direct messages and threads, plus the other four dedicated site integrations, deferred. Continue to use only the existing authorized server-channel test scope if a live site check is available. Never submit a message from the extension.

The Edge Settings issue came from a stale build at `.output/edge-mv3`. The current package at `.output/discord-local-2026-12-14-4f48fd/edge-mv3` passed an isolated Edge 159.0.4402.55 smoke through Popup, the full Options page and a saved locale change. Rebuild the default Chrome and Edge output directories from current source so the README install paths are current. The default popup width also needs the approved 320 px fix and TC-22 regression.

Finish the README pair, release scope documentation, store and privacy drafts, contribution templates, CI update and local verification. Do not publish or push. The remote GitHub repository is public but empty, the working tree has no commit baseline, and hosted CI has not run. Keep release claims limited to verified evidence. Public contact details, privacy URL, final store screenshots, full dependency-license inventory, branded Chrome server-channel acceptance and final Edge server-channel package acceptance are still open.

## Latest pre-release handoff · 2026-12-14

This handoff supersedes the preceding closeout instructions. Read [current state](CURRENT_STATE.md#latest-pre-release-validation--2026-12-14), [pre-release verification](PRE_RELEASE_VERIFICATION.md), [compatibility](../quality/COMPATIBILITY.md), and the [release checklist](RELEASE_CHECKLIST.md).

The default `.output/chrome-mv3` and `.output/edge-mv3` directories now contain current builds. Verification used Node.js 24.24.0 and pnpm 12.29.0. Formatting, lint, strict TypeScript, 175 unit tests, 67 integration tests, 216 Playwright tests, vulnerability audit, both MV3 builds and the 130-file size scan passed. The popup layout regression passed in both Playwright package targets.

Isolated Chrome 158.0.8127.109 and Edge 159.0.4402.55 profiles loaded the rebuilt packages and passed the Options page language and persistence check. At 360 px, neither browser showed horizontal overflow. These native browser checks cover Settings and popup presentation. They do not establish live Discord site behavior or the oldest supported browser version.

The production dependency review found four production packages and two imported WXT runtime packages. All six use MIT. [Third-party notices](../release/THIRD_PARTY_NOTICES.md) were added to local Chrome and Edge development review archives. Their hashes are recorded in [pre-release verification](PRE_RELEASE_VERIFICATION.md#local-review-archives). They are not store release candidates. GitHub private vulnerability reporting is enabled, and [SECURITY.md](../../SECURITY.md) now describes how to send a private report.

The authenticated Edge session did not expose a browser-control connection in this workspace. Live packaged Discord permission, Provider disclosure and translation acceptance remain open in Chrome and Edge. No key was read or used, and no live Provider request, Discord draft edit or message send occurred in this closeout.

The next bounded work is the live Discord server-channel acceptance in both browsers, followed by the remaining keyboard, zoom, accessibility and minimum-version checks. Store screenshots must come from the accepted package and synthetic content. A public privacy URL, support contact and the first public Git commit are still required before hosted CI and store release. Direct messages, threads and the other dedicated website adapters stay deferred for this milestone. Do not push or submit a store package without separate release approval.

## Settings test controls handoff · 2026-12-15

The owner approved the Provider test and in-Settings shortcut plan. Implementation is complete for the trusted Provider test service, sanitized outcomes, saved Provider access controls, schema v6 migration, bilingual shortcut capture and duplicate handling. `pnpm test` passed 193 unit cases; `pnpm test:integration` passed 83 cases. TypeScript, ESLint, Prettier and both MV3 builds passed. Four targeted Settings E2E cases passed across Chrome and Edge Playwright targets.

The earlier synthetic packaged route did not produce a Provider request because the test sent the page shortcut before the injected document had mounted its panel. This was a test timing issue. The corrected TC-25 run reaches the Provider and verifies the complete route in both browser targets. No production permission or runtime change was made. See [the implementation plan](SETTINGS_TEST_CONTROLS_PLAN.md) and [current state](CURRENT_STATE.md#page-shortcut-route-correction--2026-12-15).

## Edge live Discord follow-up · 2026-12-15

The installed authenticated Edge window was available for a real acceptance attempt. Its Settings page recovered automatically after a Settings port disconnect. The saved DeepSeek configuration passed the fixed connection test. Both in-page shortcuts were saved and recognized.

The native Translate command reached the worker on the exact active Discord server-channel tab. Edge returned an empty tab URL from the command event, `tabs.get`, and a read-only top-frame script. The existing URL guard stopped the request. The Provider received no translation request, the draft did not change during the command attempt, and no message was sent. The synthetic draft was cleared with native keyboard input afterward.

This attempt led to the [P7-04 proposal](EDGE_TAB_METADATA_PLAN.md). The [later acceptance run](#installed-edge-discord-acceptance--2026-12-15) measured the URL directly and confirmed the existing route.

Edge 159 Settings passed a 200% zoom and keyboard focus check with 14 visible stops, then returned to 100% zoom. Edge 140 is not installed locally. The manual screen-reader review and extension resource measurement remain open under P7-02.

## Page shortcut route correction · 2026-12-15

The prior TC-25 block was a test timing issue. The synthetic route now waits for the injected document panel host before sending the page shortcut. Chrome and Edge both reach the controlled Provider, apply a complete result, restore the original with one-use Undo, preserve the draft during the request and record zero submissions. No production permission or runtime boundary changed. P7-03 is complete. Live Discord acceptance and the remaining release gates are still open.

## Current verification and browser floor · 2026-12-15

The pinned toolchain passed 193 unit tests, 83 integration tests, 222 E2E cases across Chrome and Edge targets, strict TypeScript, ESLint, Prettier, dependency audit and both MV3 builds. The file-size scan covered 135 TypeScript files and found one warning file at 312 lines, `tests/e2e/provider-and-shortcut-settings.spec.ts`, with no hard-threshold violation. The recommended floor is Chrome 140 and Edge 140. Chrome for Testing 140 passed the current settings path, while 138 and 139 failed trusted storage setup. Edge 140 still needs a branded smoke run.

## Settings test controls handoff · 2026-12-15

The owner approved the Provider test and in-Settings shortcut plan. Implementation is complete for the trusted Provider test service, sanitized outcomes, saved Provider access controls, schema v6 migration, bilingual shortcut capture and duplicate handling. `pnpm test` passed 193 unit cases; `pnpm test:integration` passed 83 cases. TypeScript, ESLint, Prettier and both MV3 builds passed. Four targeted Settings E2E cases passed across Chrome and Edge Playwright targets.

The earlier synthetic packaged route did not produce a Provider request because the test sent the page shortcut before the injected document had mounted its panel. This was a test timing issue. The corrected TC-25 run reaches the Provider and verifies the complete route in both browser targets. No production permission or runtime change was made. See [the implementation plan](SETTINGS_TEST_CONTROLS_PLAN.md) and [current state](CURRENT_STATE.md#page-shortcut-route-correction--2026-12-15).

## Installed Edge Discord acceptance · 2026-12-15

Use the [live verification record](DISCORD_LIVE_DRAFT_VERIFICATION.md#installed-edge-discord-server-channel-acceptance--2026-12-15) as the current Edge evidence. The direct URL probe and successful installed-package run supersede the earlier missing-address blocker. The optional `tabs` plan remains deferred. The browser was left in the original server channel with an empty draft. No message was submitted.

The Settings status fix is in `src/runtime/settings-client.ts`, with `tests/integration/settings-site-access.test.ts` covering both transitions at one storage revision. The rebuilt Edge package passed native grant, denial, revocation and recovery in a separate profile. The local Edge and Chrome outputs are under `.output/discord-edge-verified-2026-12-15/`. The authenticated profile uses its prior installed package. The checkout remains on the initial local `main` with no commit or push.

## Local candidate handoff · 2026-12-15

Use `.output/discord-0.0.1-verified-2026-12-15/` for local review. The production change is isolated to `src/website-integration/discord/channel-context.ts` and the paired browser regression test. The adapter accepts the observed empty, hidden decoration beside a grouped reply row when its article and body still prove channel ownership. It keeps a bounded search and suppresses ambiguous matches. No dependency, manifest, storage schema or cross-module contract changed.

The Chrome 158 signed-in draft flow and Edge 159 positive quote check passed. Edge also confirmed zero quoted items after native reply cancellation and reload. Chrome and Edge 140 passed isolated Settings, restart, permission grant, native Translate and native Undo against loopback. Read the [compatibility matrix](../quality/COMPATIBILITY.md) for exact native and accessibility coverage, the [test results](../quality/TESTING.md#candidate-closeout-evidence--2026-12-15) for commands and the [release notes](../release/RELEASE_NOTES_0.0.1.md) for review steps and hashes.

Next release step is to review the contents of the first public commit and run GitHub Actions after authorized distribution. Keep local browser extraction files out of the initial commit and package. Outbound publication requires owner authorization. Browser-store submission, additional Discord surfaces and other dedicated sites remain deferred.

## Selection translation and one-step invocation · 2026-12-15

The owner approved a follow-up to the local 0.0.1 development candidate. The implementation is complete for synthetic package verification and one installed Edge live recheck; this was not the full branded acceptance matrix. Full details and limits are in the [current state](CURRENT_STATE.md#selection-translation-and-one-step-invocation--2026-12-15).

- **One-step Translate:** `observeComposition` now starts ready because a newly injected observer has no prior interaction history. Observed composition still blocks with `universalReadyHint`. Because Windows Microsoft Pinyin reports an untrusted `compositionend`, a trusted non-composing key release (and a non-composing input) now clears the composing state; the installed Edge live check confirmed Ctrl+Shift+9 worked after the IME commit without refocus. The old hint/refocus setup was removed from the packaged E2E flows; the composition test now clears CDP composition, presses End as the trusted key release and completes.
- **Broader ordinary inputs:** `isSupportedTextInput` accepts `text`, `search`, `email`, `url` and `tel`; `native-text-control` tolerates selectionless email replacement. Plaintext contenteditable support is unchanged. Sensitive filters are untouched.
- **Selection mode:** settings schema v7 adds `selectionTranslation`, default false. New `src/website-integration/editor/text-selection.ts` captures offsets/selected text and wraps an EditorAccess to rewrite only the range. `focused-draft.ts` can bind that access; `universal-document.ts` chooses selection only when the switch is on and reads the current selection. Discord uses `readSlateSelection` plus `discordChannelSelectionDraft`, which defers state advance until the host render and omits chat context. Undo restores only the selected span.
- **UI and locale:** Settings exposes a default-off `Selection translation` / `划词翻译` switch; both catalogs were updated.
- **Verification:** 193 unit, 84 integration, 262 E2E across Chrome and Edge package targets; typecheck, lint, Prettier and builds passed. Installed Edge 159 live Discord recheck: the typed Chinese draft translated on the shortcut, active composition produced the retry hint, and after clearing composition plus a trusted non-composing key release the next shortcut translated without refocus; Undo restored the original draft. Source-size scan: 138 files, two >300 warnings (Provider/shortcut E2E 310, `universal-document` 307), no >500; split plan recorded on the task board. The new E2E files are `tests/e2e/selection-translation.spec.ts` and `tests/e2e/discord-selection.spec.ts`.
- **Artifacts:** `.output/chrome-mv3` and `.output/edge-mv3` were rebuilt for local loading. The `.output/discord-0.0.1-verified-2026-12-15` folder and `RELEASE_NOTES_0.0.1.md` still describe the pre-follow-up review archives; regenerate zips and hashes before sharing them as current candidate evidence.
- **Known limits:** same-origin `history.pushState` still leaves Chromium's `MessageSender.url` at the original URL, so an exact-URL invitation on the new visit is refused; the test only verifies abort/preserve. Selection changes without a text edit are not separately tracked; the captured range is used. A composition already active before the first observer attaches cannot be detected; a mouse-only IME commit without a trusted non-composing key release may also show the retry hint until the next key or click. Untrusted `compositionend` remains ignored.

Next: repeat a short branded check with the Selection translation switch off and on, and reissue the local review package and hashes. The current `.output/edge-mv3` build already includes the IME key-release fix and was reloaded for the live check.

## Selection hardening and experimental context · 2026-12-15

The owner directed the follow-up review fixes and asked for conversation context to be an experimental, default-off feature with adapted sites and their icons shown in Settings. The file-level scope and approvals are in [EXPERIMENTAL_CONTEXT_AND_SELECTION_FIX_PLAN.md](EXPERIMENTAL_CONTEXT_AND_SELECTION_FIX_PLAN.md). Read the [current state](CURRENT_STATE.md#selection-hardening-and-experimental-context--2026-12-15) and [test record](../quality/TESTING.md#selection-hardening-and-experimental-context--2026-12-15) for exact evidence.

1. Selection safety is hardened: an unmappable non-collapsed selection fails closed with localized guidance; a changed selected range invalidates a waiting task or Preview confirmation; the caret moves after the replaced span in native text controls and the plaintext editor; claim focus/revision is rechecked before selection or draft bytes are read. Existing selection, Discord selection and Preview regression suites cover these paths.
2. Settings schema v8 adds `experimentalContextEnabled`, default false, and migrates v7 and earlier records with it off. The worker passes zero conversation context when it is off or a limit is zero. Non-selection Discord context remains bounded at the existing 10-message/2,000-token defaults after explicit opt-in; Selection translation always omits context.
3. Settings now has a Supported sites section (Discord mark plus server-channel scope) and an Experimental Conversation context section with the switch off and limit inputs unavailable until enabled. Style-only controls use the Style settings section. A delayed shortcut focus restoration is now guarded so it cannot steal focus from another shortcut group.
4. Verification: 194 unit, 84 integration and 276 Playwright E2E cases passed with pinned Node 24.24.0 and pnpm 12.29.0, plus format, lint, typecheck, both MV3 builds and the high-severity dependency audit. This is synthetic package evidence only. No new branded Chrome/Edge, live Discord or accessibility pass was recorded.
5. Artifacts: `.output/chrome-mv3` and `.output/edge-mv3` were rebuilt. The old `.output/discord-0.0.1-verified-2026-12-15/` ZIPs and hashes remain the pre-follow-up review candidate and must not be shared as current. No new archive, Git commit, push or store submission occurred.

Next: run branded Chrome/Edge checks for the changed selection paths, experimental switch, site icon at 360 px and 200% zoom and a real IME path; record the results separately from the Playwright harness; reissue the review archive and hashes; then close P7-09/P7-10. The other release gates are unchanged.

## Settings prototype refactor · 2026-12-15

The owner approved the file-level [Settings UI refactor plan](SETTINGS_UI_REFACTOR_PLAN.md) and the follow-up work is complete. Read the [current state](CURRENT_STATE.md#settings-prototype-refactor--2026-12-15) and [test record](../quality/TESTING.md#settings-prototype-refactor--2026-12-15).

1. Settings now uses the prototype five-category shell (Language & translation, Sites & permissions, Model service, Shortcuts, Experiments) with the 760px centred grid, sticky sidebar/top rail, bilingual copy, active/pending state and prototype icon set. All existing real settings functions remain: selection, custom style guidance, Universal Mode, Discord permission, bounded context, multi-Provider management and connection tests, page shortcuts and browser assignments.
2. Style and context-limit drafts persist across category, target and locale changes with pending dots and explicit Save/Discard. Save conflicts keep the draft and a retry succeeds. Context/site status is derived from actual grant/enablement/limits; setup guidance is a compact status strip that switches category and focuses the target. Provider and page-shortcut management use real native dialogs with accessible focus and scrolling.
3. Only Options loads the new `src/ui/settings/*.css` files. Popup still uses `extension.css`, unchanged. Settings schema, runtime, permissions, manifest, Provider protocol and dependencies did not change. New brand mark is a 48px copy; `SupportedSites.tsx` remains but is not mounted.
4. Verification: pinned Node 24.24.0/pnpm 12.29.0; format, lint, strict typecheck; 194 unit, 84 integration, 288 Playwright cases (1.8–2.1m), both MV3 builds, audit passed. Installed Chrome 158 and Edge 159 captured all categories/locales/six sizes via CDP (32 PNGs in `.output/settings-review/branded/`); prototype geometry matched. The old 312-line Provider/shortcut E2E spec was split into `provider-settings.spec.ts` and `shortcut-settings.spec.ts` with shared `provider-server-fixture.ts`; new `settings-shell.spec.ts` and `settings-layout.spec.ts` cover the UI.
5. Source size: 163 handwritten TS/TSX/JS/CSS files; zero >300, zero >500, no entrypoint >100. P7-06 closed. No new review archive, commit, push or release was issued.

Next: review this Settings refactor and continue the existing branded/live/accessibility release gates and archive refresh. Permission prompts and live Provider traffic were not used for this synthetic UI pass; screenshot copies had host grants to reproduce the prototype ready state.

## Universal notice auto-dismiss · 2026-12-15

Completed the owner-requested quick change: non-blocking Universal panel notices auto-close after 6s, while a placed Preview and in-flight work stay open. The applied success bubble now disappears without requiring Close; keyboard/browser Undo still works after it is gone because Undo state and the tab lease are preserved. New regression in `tests/e2e/universal-layout.spec.ts` covers appear → auto-hide → shortcut Undo. 194 unit, 84 integration and 290 E2E passed (145 per Chrome/Edge target, 2.1m); both builds and audits passed earlier in this tree. See [current state](CURRENT_STATE.md#universal-notice-auto-dismiss--2026-12-15) and [TESTING](../quality/TESTING.md#universal-notice-auto-dismiss--2026-12-15).

## Repeated IME translation readiness · 2026-12-15

Fixed the owner-reported issue where, after the first translation, another IME-typed draft needed a click outside/back before Translate worked. `composition-readiness.ts` now accepts the browser's real `compositionend` even when Chromium marks it untrusted (Windows Microsoft Pinyin behavior); active composition still blocks and a trusted key release remains a fallback. Added a packaged E2E regression that treats a later untrusted IME commit as ready without refocus while checking the mid-composition block. Final gates: 194 unit, 84 integration, 292 E2E (146 per target, 2.3m), format/lint/typecheck, both builds, audit. No new live IME/branded check for this follow-up. See [CURRENT_STATE](CURRENT_STATE.md#repeated-ime-translation-readiness--2026-12-15).

## Provider test latency · 2026-12-15

Added `latencyMs` to successful provider-test outcomes (measured around the fixed test request in the trusted worker) and show localized `Latency: N ms` / `延迟 N ms` beside the success feedback. Failed/cancelled outcomes stay latency-free and the display clears on the next test. Updated unit/service and provider-settings E2E (EN/ZH success, failure clears latency). Final gates: 194 unit, 84 integration, 292 E2E (2.0m), format/lint/typecheck, both builds, audit. No new live provider or branded screenshot run. See [CURRENT_STATE](CURRENT_STATE.md#provider-test-latency--2026-12-15).

## Instagram direct messages and settings v9 · 2026-12-15

Implemented the owner-requested Instagram DM site adapter and verified it live in Edge without sending. Read [CURRENT_STATE](CURRENT_STATE.md#instagram-direct-messages-and-settings-v9--2026-12-15), the [plan](INSTAGRAM_DM_ADAPTER_PLAN.md) and [ADR-011](../architecture/ADR/0011-instagram-direct-message-adapter.md) first.

- Settings schema v9 adds default-off `instagramEnabled` and migrates v1–v8; `siteGrants` replaces `discordGranted` in the Options view; exact Instagram host permission is requested from its own switch; ungranted enabling is refused; grant/revoke republishes and dedupes; config signature includes the flag.
- New pure `dedicated-sites.ts` matches exact Discord channel / Instagram `/direct/t/<numeric>/` routes; `site-access.ts` handles per-site grant requests and allowed paths; `universal-action.ts` dispatches dedicated surface, selection guard and binder by matched site.
- Instagram adapter (`dm-*`) handles one plain Lexical paragraph via shared EditorSession, one canceled beforeinput replacement with rendered-text + caret verification, shared transaction/Undo/Preview/shortcuts. It is single-line whole-draft only, draft-only (`context:omitted`, transcript never read), and selection fails closed. No manifest change. Removed the old Discord-only access files.
- Verification: 199 unit, 85 integration, 302 E2E (151/target, 2.0m), format/lint/typecheck, both builds, audit; source scan 171 files / 23,060 lines / 0 >300 / 0 >500. New fixture and `instagram-dm.spec.ts` cover both modes, context exclusion, Undo, no send, gating; Settings E2E covers Instagram permission denial and grant/revoke copy.
- Live Edge 159.0.4402.55 (after reloading final `.output/edge-mv3`): allowed only `https://www.instagram.com/*`, enabled site, pressed Ctrl+Shift+9 on owner-authorized 1:1 DM → English translation and `草稿已翻译。`; Ctrl+Shift+8 → exact original draft and `已恢复原稿。`; message list unchanged, no send. Instagram remains enabled/granted.
- Limits: one Edge 1:1 thread only live; no live Chrome, group, reply-active composer or thread switch; same-tab pushState reload limitation remains; no Instagram context/selection; single-paragraph only. Release listing/checklist still claim Discord-only and require an update before release prep. Dead unmounted `SupportedSites.tsx` remains.

## Live translation style check · 2026-12-15

Live Edge Instagram check of all six built-ins plus custom style (two synthetic drafts, no sends): custom pirate guidance clearly changed output; built-ins were weak/inconsistent (Natural = Friendly = Playful on draft A; Casual = Professional both drafts; draft B Playful = Casual, Literal mostly Natural). Save/selection path works; do not claim built-in styles reliably change voice. Original draft and Natural style restored; test custom guidance remains stored but inactive. No code change. Next owner decision: strengthen built-in style prompt wording and repeat this matrix (P7-19). See [TESTING](../quality/TESTING.md#live-translation-style-check--2026-12-15).

## Strengthened translation styles · 2026-12-15

Optimized built-in style prompts after the owner's live finding: six instructions rewritten to give clearer register/word-choice requirements, custom guidance instruction strengthened, prompt now labels `Requested style — <name>:` and requires style to be unmistakably visible; `stylePromptVersion` 2 and prompt-composer unit tests updated. Live Edge Instagram retest (two drafts, no sends) now gives distinct outputs for all six built-ins; pirate custom style still works. Original draft and Natural restored; test custom guidance retained inactive. See [TESTING](../quality/TESTING.md#strengthened-translation-styles--2026-12-15) and results-v2 JSON. P7-19 DONE. Single live sample per style/draft, Edge 159 1:1 DM only; no general model guarantee.

## GitHub publication and CI · 2026-12-16

Initial public upload is complete: [magicapple123/chatdraft-translator](https://github.com/magicapple123/chatdraft-translator), `main` at `271334e`, 286 files. README/README.zh-CN were rewritten for the public preview; CI adds pnpm cache, source-size gate, failure diagnostics, pinned actions and 30-minute timeout; GitHub metadata adds description/topics, CODEOWNERS, issue-template security links and GitHub-Actions-only Dependabot. First main `Verify extension` run 49586589618 passed in 3m30s. Dependabot's incompatible @types/node 26 PR was closed and npm Dependabot removed. No release/tag/store publish. Details: [GITHUB_PUBLICATION.md](GITHUB_PUBLICATION.md).

### Prototype cleanup · 2026-12-16

Owner review: eight `settings-*.html` design prototypes must stay local-only. Moved them to `local-reference/settings-prototypes/`, added `local-reference/` to `.gitignore`, removed them from tracked `main`, and updated docs to local-only wording. Other GitHub tree audit: no build output, dependencies, installers, logs or test artifacts uploaded; stale duplicate public/icon files were moved to local-reference/legacy-public-icons/ (the WXT publicDir is assets/brand/extension/icon). Prior commits in history still contain prototype blobs; purging history would require an authorized force-push rewrite.

### README site icons and About refresh · 2026-12-16

Added local Discord and Instagram SVGs under assets/sites/ and an icon-labelled Supported sites table in both READMEs. GitHub About description rewritten to a generic, search-friendly AI translation browser extension blurb; 20 broader topics now exclude discord, instagram and any site name. No release. See GITHUB_PUBLICATION.md.

## Release 0.1.0 and Edge submission · 2026-12-16

- Version 0.1.0 built and submitted to Microsoft Edge Add-ons; status **In review** on 2026-12-16. Store ID `0RDCKDT841TD`, CRX ID `phlakhfebbbpabdefcpgeabmpfnbdeej`, Product ID `8ee69f3d-9d4a-4eb3-bcd2-4cf25fedc1a4`. Partner Center accepted the submission after all five steps became Completed.
- Edge ZIP: 309,165 bytes, SHA-256 `bb24b3c59a059b006dda4b713c576800d89832d0d96569ea5a7f95821195837b`; Chrome ZIP: 309,165 bytes, SHA-256 `1ee84dfb3596450c54aefdbe7aefdd69a888fef35d47a08746f1fa80f2c6d1dc`. Git tag `v0.1.0` and the GitHub Release include both ZIPs and checksums. See [RELEASE_NOTES_0.1.0.md](../release/RELEASE_NOTES_0.1.0.md).
- Privacy policy is live at https://magicapple123.github.io/chatdraft-translator/privacy-policy/ (GitHub Pages from main/docs). Support contact is 1540796514@qq.com. Store listing (description 3,005 chars, seven search terms, logo, 3 screenshots, small/large tiles) and submission details are in [STORE_LISTING_0.1.0.md](../release/STORE_LISTING_0.1.0.md) and [EDGE_SUBMISSION_0.1.0.md](../release/EDGE_SUBMISSION_0.1.0.md).
- The temporary DeepSeek-compatible reviewer API key is only in the private Partner Center certification notes and nowhere in Git. Rotate it after the review.
- Next: wait up to 7 business days for Edge certification. If approved, add the store listing link to README, GitHub About and release notes. If changes are requested, fix in a new version. Chrome Web Store remains a separate future task. No release/tag or store submission was made before this one.

## Instagram conversation context · 2026-12-16

Implemented on local `feature/instagram-context` (not merged): `instagramDirectContext` reuses `ConversationResolver` and `captureConversation` to read only currently mounted visible Instagram message articles inside IGDMessagesList, bounded by the shared off-by-default context flag/limits. No scroll, quote, sender inference or selection context. `message-text` ancestor walk raised 32→64 after live DOM measured 37. UI/status copy now recognizes either enabled+granted site. README, privacy policy (branch only), PRD v1.5/FR-019, ADR-011 addendum, API contracts, interaction spec, testing and plan docs updated.

Verification: 203 unit / 85 integration / 306 E2E, format, lint, typecheck, source size (173 files, 23,288 lines), both builds, audit pass. Offline live-dom probe yielded 8 text bodies from 9 mounted articles; no real context egress, no message sent. 0.1.0 remains draft-only and in review. Next: after review outcome decide merge/version (likely 0.2.0), update public policy/store listing and submit; do not submit while 0.1.0 is pending. See [CURRENT_STATE](CURRENT_STATE.md#instagram-conversation-context--2026-12-16) and [INSTAGRAM_CONTEXT_PLAN.md](INSTAGRAM_CONTEXT_PLAN.md).

## Cloud acceptance and executable agent context · 2026-12-16

Current branch: `feature/cloud-acceptance-agent-audit`, based on `feature/instagram-context`. The 0.1.0 release, Edge review submission and live privacy policy remain frozen. Start with `pnpm agent:context`; it prints the generated checkout/release facts, gates and reading routes. The plan is [CLOUD_ACCEPTANCE_AND_AGENT_CONTEXT_PLAN.md](CLOUD_ACCEPTANCE_AND_AGENT_CONTEXT_PLAN.md) and the evidence is [AGENT_CONTEXT_AUDIT.md](AGENT_CONTEXT_AUDIT.md).

- **Cloud:** `.github/workflows/ci.yml` runs `verify` and `branded-installed`. The latter packages WZIPs, extracts them, installs Google Chrome + Microsoft Edge and runs all 310 E2E executions from extracted packages through CDP `Extensions.loadUnpacked` (`CHATDRAFT_TEST_BRANDED=1`, `CHATDRAFT_TEST_EXTENSION_ROOT`). `pnpm test:e2e:branded` is the local wrapper. `tests/scenario-manifest.json` accounts for 155 titles in 25 user-visible scenarios and all 19 FR requirements; the post-run verifier generates a 25-row report from Playwright JSON. `install-smoke` now proves worker boot, manifest version, popup and opening Options. Existing visible flows gained auth-failure preservation, too-long draft guidance and Instagram fail-closed selection coverage.
- **Executable agent context:** slim AGENTS (3,773 B) + generated context (2,390 B) = 6,163 B / 1,365 `cl100k_base` tokens, down from 303,856 B / 65,654 tokens. Code/types/tests now own size, import, link, scenario, release and content-budget checks; baseline/evidence and limits are in [AGENT_CONTEXT_AUDIT.md](AGENT_CONTEXT_AUDIT.md) and [ADR-012](../architecture/ADR/0012-executable-agent-contract.md).
- **Verification:** 234 unit / 24 files, 85 integration / 12 files, 310 Chromium E2E (2.3m), both builds, all static gates and 310 real Chrome + Edge E2E from zip-extracted packages (local Chrome 159 / Edge 159); `pnpm check:audit` reports no known vulnerabilities. Scenario report: 25/25 and 310/310 in both projects. Hosted CI run [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086) passed both jobs on commit f27bb47 (Verify extension 3m42s; Installed Chrome and Edge acceptance 3m03s), with 25/25 scenarios and 310/310 executions in each artifact (Chrome 159.0.8154.58; Edge 159.0.4402.55). The first hosted run (49635160520) had one transient Chromium failure in `translation-settings.spec.ts` (the Save Provider dialog stayed open); the same-commit rerun passed, and f27bb47 hardened `addProvider` to wait for the controlled base-URL endpoint preview before submit.

- **Limits and next:** cloud tests are synthetic fixture pages + loopback Provider; native permission prompts, real Commands keystrokes, live sites and live Providers remain manual. After the Edge review outcome, decide merge/new version (likely 0.2.0), deploy the updated privacy policy, refresh listing/artifacts and submit; do not submit while 0.1.0 is under review.

## Automation-sync owner rule · 2026-12-16

Owner direction: future AI-led development must update this automation alongside product changes, never let it lag. The standing rule is now in `AGENTS.md` (owner rule, 2026-12-16); [CONTEXT.md](../agent/CONTEXT.md#automation-stays-current) maps each change to its required updates; [CONTRIBUTING.md](../../CONTRIBUTING.md) and the PR template carry the same expectation for contributors. No production, version, release, store or privacy change was made; the branch remains unmerged.

- **New mechanical guards.** `check:agent` now requires every gate to occur in the CI job it declares, every `check:*` script to be registered in the gate registry, and both E2E jobs to invoke scenario verification. Three deliberate-drift tests prove the new failures. The scenario-manifest tests still compare every E2E title to Playwright and every PRD requirement to its scenario or documented exemption.
- **Context after rule.** `AGENTS.md` 4,213 B + generated `pnpm agent:context` 2,390 B = 6,603 B / 1,467 `cl100k_base` tokens; all 82 Markdown docs classified; budget 11,000 B. Full measurement and limits: [AGENT_CONTEXT_AUDIT.md](AGENT_CONTEXT_AUDIT.md).
- **Verification.** 237 unit / 24 files, 85 integration / 12 files, 310 Chromium E2E (1.7m), both builds, 310 branded Chrome + Edge E2E from extracted packages (2.5m), static gates and audit pass. Hosted CI run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) passed both jobs on commit 1d71f77: Verify extension 3m11s and Installed Chrome and Edge acceptance 4m07s; each artifact reports 25/25 scenarios and 310/310 executions (Chromium harness Chrome 160.0.8195.19; installed Chrome 159.0.8154.58 / Edge 159.0.4402.55).
- **Limit.** Structural guards cannot prove that new behavior received a meaningful assertion; that remains review judgment. Cloud evidence remains synthetic fixture sites + loopback Provider; native permission prompts, real Commands keystrokes, live sites/Providers and store installation remain manual.

## Issue batch Q-01–Q-09 handoff · 2026-12-17

All nine owner-confirmed checklist items are implemented in the working branch with one merged settings schema v10 migration. Product, architecture, interaction, UI, privacy, testing, README and changelog records were synchronized; `pnpm verify:agent` passes (290 unit, 81 integration, 320 fixture E2E, static and doc gates). Evidence, acceptance tables and the full final report live under untracked `.workbuddy/handoff/`.

- **Next bounded task.** Owner review of the local commits, then manual real-device checks that need a logged-in desktop: native optional-host permission prompt and real Provider translation, logged-in Discord/Instagram overlay visibility, physical shortcut capture and Edge `edge://extensions/shortcuts` opening. Before the next release submission, update the online privacy policy and store copy as noted in `docs/security/PRIVACY.md`.
- **Not done / out of scope.** No push, tag, release package, store update, live privacy-policy change or frozen 0.1.0 artifact modification. The 31 non-UI languages only supply device-language source sentences for style previews, not full UI localization.

## Audit rework handoff · 2026-12-17

An independent review after the batch commit covered four acceptance gaps (Popup style Save/Discard, model-list cancel on close, missing first-wave Provider icons, wrong custom-style helper note), aligned the API/interaction/PRD/changelog docs, and added live evidence that the earlier record listed as manual: real Discord and Instagram translations with visible panels, physical shortcut recognition in Options, real DeepSeek model discovery in the Options UI, and live Popup Save/Discard. Evidence is in `.workbuddy/handoff/evidence/live-audit/`; findings and results are in `.workbuddy/handoff/AUDIT_REPORT.md`.

- **Remaining owner actions:** review/commit results; decide push/release and update the live online privacy policy/store copy before the next submission; manually confirm the native optional-host permission prompt for a brand-new origin; delete or protect the out-of-repo settings backup `C:\Users\DELL\AppData\Local\Temp\chatdraft-edge-settings-backup-audit\` (contains secrets).

## Context reference notice handoff · 2026-12-17

- **Delivered:** applied success notice for referenced chat context (`contextCount` on translation protocol v2, applied result plumbing, overlay UI/CSS, en/zh copy, README pair, contracts, changelog and test coverage). New plan record: [CONTEXT_REFERENCE_NOTICE_PLAN.md](CONTEXT_REFERENCE_NOTICE_PLAN.md).
- **Verification:** unit 295, integration 81, full fixture E2E 322 with `--workers=2`, static gates and both builds green. Local `pnpm verify:agent` default-parallel E2E step flaked on unrelated Edge settings startup timeouts; reruns passed.
- **Owner actions unchanged:** review/commit; decide push or later release; before any later store submission update the live privacy policy and listing copy. 0.1.0 artifacts and live policy remain frozen.

## Reply suggestions handoff · 2026-12-17

The experimental Reply suggestions feature (FR-021) is complete on `feature/cloud-acceptance-agent-audit` in local commits, verified by automated gates and a live Edge + real Discord/Instagram + real DeepSeek check. No push, tag, release edit or store change was made; the 0.1.0 package, GitHub Release and live privacy policy remain frozen.

- **Delivered:** `suggest-reply` browser command (default `Ctrl+Shift+7`, `Suggest a reply`); settings schema v11 with default-off `replySuggestionsEnabled` and `replySuggestionMode` (`choose-candidates` default / `direct-replace`); Options Experiments group with localized dependency guidance and a shared Supported sites icon row (Discord/Instagram marks) in its generic description; translation protocol v3 with `operation`, `request`, `previousSuggestion`, `suggestion-direct` / `suggestion-candidates` terminals and `NO_CONTEXT`; runtime `universal.suggest`; candidate panel and direct-replace/rephrase overlay behavior; shared verified write and single-use Undo. Only enabled, authorized Discord and Instagram dedicated composers with conversation context on and positive limits are eligible; Universal Mode, ordinary pages and other sites are refused. Reply suggestions always use the whole composer text and ignore any active text selection or selection-translation setting. Nothing is ever sent and suggestion state is not persisted.
- **Verification:** see [CURRENT_STATE](CURRENT_STATE.md#reply-suggestions--2026-12-17) and [TESTING](../quality/TESTING.md#reply-suggestions--2026-12-17). `pnpm verify:agent` passed with 334 unit, 88 integration and 346 packaged fixture E2E cases; `pnpm verify:scenarios` passed 29/29 scenarios (346/346 executions). Live evidence, screenshots, `NOTES.md`, `ACCEPTANCE.md` and the final report are untracked under `.workbuddy/handoff/evidence/reply-suggestions/` and `.workbuddy/handoff/REPLY_SUGGESTIONS_FINAL_REPORT.md`.
- **Limits:** the live run used one Discord server channel and one Instagram 1:1 thread with synthetic requests; request-body assertions, malformed/cancel/No context gates, Universal Mode exclusion and edit/rephrase invalidation are fixture E2E evidence. Chrome live, IME, zoom and screen-reader checks were not repeated.
- **Next bounded task:** owner review of the local commits and decision on whether/how to include this feature in a future version after the 0.1.0 Edge review outcome; before any such submission update the live privacy policy and store listing. The temporary local backups outside the repository (`%TEMP%\chatdraft-reply-suggestions-backup`, `%TEMP%\chatdraft-original-settings-backup.json`, `%TEMP%\chatdraft-reply-suggestions-edge-profile`) contain device settings and should be removed after review; none is tracked by Git.

## 2026-12-18 batch docs-sync handoff

Branch `feature/cloud-acceptance-agent-audit`, HEAD `ccdd1ee`. The docs-sync pass synchronized the owner-approved 2026-12-18 batch (Q-01 through Q-09) into product, architecture, design, privacy, quality, README, release and development records. The 0.1.0 package, tag, GitHub Release, Edge submission and live privacy policy remain frozen; no code, test, manifest, package or release file was changed by this pass.

- **What landed in the docs:** PRD addendum with FR-022…FR-031; protocol v4 `find-emoji`; ADR-013 adapter registry and ADR-014 emoji finder protocol/data boundary; design rules for the emoji panel, companion button, ten-site rows/marks and the IG comment selection exception; privacy record for the ten-site exact-origin model, three companion origins, description-only emoji boundary and fixture-only status; testing evidence boundary; README pair with the ten-site status table; CHANGELOG/CURRENT_STATE/TASK_BOARD/THIRD_PARTY_NOTICES records.
- **Verification boundary recorded:** eight new adapters in progress; real-site live verification pending. WhatsApp Web, TikTok and Facebook are fixture-only until accounts exist. Fixture evidence must not be cited as live verification.
- **Next bounded tasks for the main coordinator:**
  1. Update `tests/scenario-manifest.json` requirements for the new scenarios and reconcile the hardcoded `requirementIds.length === 25` gate after FR-022…FR-031 are mapped; see the docs-sync report for the proposed mapping.
  2. Continue per-site adapter implementation, fixtures and E2E registration; collect live Edge + real-Provider acceptance for the expanded Discord/Instagram surfaces and each new site after the owner has the required accounts.
  3. Before any next-version submission, refresh the online privacy policy and store listing with the expanded host list, companion origins, emoji finder boundary and fixture-only status.
- **Out of scope / no-go retained:** Discord voice-channel text chat, editing already-sent messages, search/quick-switch/settings/profile forms; Instagram Story replies, Live comments, post/Reels caption composers, profile editing, search/login forms; LinkedIn, Slack, Teams, Bluesky, Twitch, Snapchat and Google Chat remain recorded candidates only.


## Instagram comment live-DOM adaptation · 2026-12-19

Owner-directed Instagram-only follow-up. The live post comment composer (textarea, 添加评论...) and Reels comment dialog input are now discovered and bound through native text-control access; see [INSTAGRAM_COMMENT_LIVE_FIELD_PLAN.md](INSTAGRAM_COMMENT_LIVE_FIELD_PLAN.md). New packaged E2E spec covers both live field shapes; scenario manifest updated.

