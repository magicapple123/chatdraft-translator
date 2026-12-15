# Implementation Plan

Phase 0 establishes the decision and evidence baseline. Subsequent work proceeds through the approval gates below. The [task board](TASK_BOARD.md) owns task status. The [risk audit](PROJECT_RISK_AUDIT.md) owns open approval questions. The [PRD](../product/PRD.md) owns product scope and links requirements to verification.

## Phase 0 — Takeover and risk audit

- **Goal and prerequisites.** Inspect the supplied local folder, GitHub repository, owner handoff, tooling, and icon.
- **Work and delivery.** Complete P0-01 through P0-04. Produce the intake and risk reports, traceable product baseline, proposed technical decisions, documentation and handoff.
- **Verification and exit.** Check the complete file inventory, local document links and trace IDs, approved license, and source icon integrity. Report the absence of application test entry points. Product owner receives the audit and the choices that affect the next stage.
- **Risk.** Reconstructing the absent PRD requires explicit provenance. Technical proposals and unverified compatibility retain their status.

## Phase 1 — Resolve design prerequisites

- **Goal and prerequisites.** Review the audit with the owner. Obtain approval for affected experiments and product decisions Q-01 through Q-04 as applicable. Propose a scoped module plan before qualifying prototype code.
- **Work and delivery.** Run P1-01 through P1-06. Probe browser security and task routing in parallel with DOM study once read access and test prerequisites are available. Compare regular, truncated, and incompatible Provider streams. Exercise a storage upgrade and corruption recovery. Measure multilingual context and output budgets. Validate localization switching across extension contexts, bundle choice and browser feature floor. Record reproducible, sanitized observations in ADRs and the compatibility matrix.
- **Verification and exit.** Produce a React/editor write-and-undo evidence set for each site, a Chrome and Edge permission/worker smoke, actual Provider contract observations, a deterministic migration and budget test plan, and an exact dependency lock candidate. A site-specific uncertainty can stay open only if the affected implementation is held and its next probe is tracked. Owner review of the Phase 2 plan is required.
- **Risk.** Live accounts or compatible-provider test credentials may be unavailable. Record the affected cells as pending and continue independent design work.

## Phase 2 — Extension scaffold and verification

- **Goal and prerequisites.** Approve a file-level module plan, dependency list, browser target approach and any relevant permission decisions. Establish the local Git baseline as appropriate, then use WXT and pnpm to create the reproducible Chrome and Edge MV3 builds.
- **Work and delivery.** P2-01 pins the compatible toolchain and creates strict TypeScript, React, WXT/Vite, Tailwind, lint and formatting, package commands and CI. P2-02 adds Vitest and Playwright harnesses, trusted settings infrastructure, two locale resources, locale key/fallback checks and development diagnostics boundaries. Start persisted locale wiring at the settings boundary. Product surfaces and interactive preference controls follow in Phase 6.
- **Verification and exit.** Run frozen install, type checking, lint, unit and browser harness smoke, and both production builds. Inspect output manifests, permission declarations and bundles. Load each built artifact in the named real browser and record results.
- **Risk.** Vite or TypeScript major changes may conflict with WXT's generated types and tooling. Prove peer and build compatibility before locking versions.

## Phase 3 — Provider and translation core

- **Goal and prerequisites.** Use the Phase 1 completion, timeout, budget and security evidence and the Phase 2 test harness.
- **Work and delivery.** P3-01 implements request construction and Provider contracts, full-result validation, SSE processing and cancellation. P3-02 implements task orchestration, six built-in styles, custom styles, context budgeting/composition, and stable errors. Keep the domain independent of the DOM.
- **Verification and exit.** Deterministic streams, Unicode chunk boundaries, interrupted terminal events, concurrency, cancellation and prompt/role separation pass. Record real Provider runs separately from mock coverage.
- **Risk.** A provider variant may omit required completion information. Track its supported transport and explicit retry behavior, and retain the completion guarantee.

## Phase 4 — Draft and context integration primitives

- **Goal and prerequisites.** Use the reviewed runtime contracts and Phase 1 editor findings. Exercise the core with controlled fixtures before live website writes.
- **Work and delivery.** P4-01 adds focused editor identity, textarea/contenteditable reads and writes, IME and revision handling, snapshot validation and guarded Undo. P4-02 adds container-scoped context extraction, reply and quote support, and failure downgrade.
- **Verification and exit.** Browser fixture tests cover controlled re-render, native edit/selection, independent editors, same-node chat changes, element replacement, stale results, failed write, Undo after edits and user-only send.
- **Risk.** The DOM can show a transitional value that a framework later reverts. Verify the authoritative composer state and supported write path.

## Phase 5 — Dedicated site integrations

- **Goal and prerequisites.** Apply the generic fixture results and resolve the relevant platform-surface decisions. Prefer one adapter at a time.
- **Current release.** P5-01 covers Discord server channels. Discord direct messages and threads are deferred. P5-02 Telegram Web, P5-03 Reddit, P5-04 X and P5-05 WhatsApp Web are future roadmap work.
- **Verification and exit.** For the current release, verify server-channel context ownership, the active editor, controlled writes, stale rejection, continued editing, Undo, IME, navigation and zero sends in Chrome and Edge. Run each deferred site's separate matrix when its milestone is authorized.
- **Risk.** Account variants, redesigned routes, iframe boundaries and virtualized content may require scoped adapter changes or revisiting the writer contract.

## Phase 6 — Product experience

- **Goal and prerequisites.** Connect the approved product flows to verified runtime and site integration contracts.
- **Work and delivery.** P6-01 builds first run, popup, options, Provider management, settings, permission and Commands guidance, and the persisted locale switch. P6-02 builds in-page feedback, preview, confirmation, cancellation, errors and Undo, with keyboard access and reduced-motion support.
- **Verification and exit.** Capture actual English and zh-CN screenshots for agreed states and viewport sizes. Verify keyboard access, screen reader announcements, focus, reduced motion, IME, state localization, and live locale switching during an active task.
- **Risk.** The popup can steal DOM focus. Require proven routing to the matching active editor. Keep overlays scoped and operable alongside each site's UI.

## Phase 7 — Integration, security and quality gates

- **Goal and prerequisites.** Test complete Chrome and Edge candidates with the agreed site scope and compatible Provider evidence.
- **Work and delivery.** P7-01 runs the Discord server-channel/browser acceptance, live Provider compatibility, malformed and interrupted responses, concurrent work, navigation and worker failure. P7-02 reviews credential isolation, permission denial/revocation, privacy, absence of automatic sending, i18n, and performance baselines. Deferred sites are excluded from current release claims.
- **Verification and exit.** Record the requirement-to-test results, build and artifact metadata, visual evidence and benchmark measurements. Correct launch-blocking failures and rerun affected suites before release prep exits. P7-01 remains blocked until the owner reviews P7-04 and the real Chrome and Edge command paths pass.
- **Risk.** Passing synthetic tests can conceal production adapter, browser and network behavior. Keep evidence separated by environment and configuration.

## Phase 8 — Release preparation

- **Goal and prerequisites.** Use the recorded compatibility, privacy, license and launch evidence.
- **Work and delivery.** P8-01 creates reproducible packages, finalizes the privacy and permission disclosures, audits dependencies/licenses and manifests, derives permitted raster icon sizes, and prepares store materials and aligned English and Chinese README guides. P8-02 sets up versioning, support, vulnerability reporting and release validation workflow.
- **Verification and exit.** Load and inspect release artifacts in both target browsers, reconcile store declarations against permissions and requests, validate installation and removal guidance, and obtain release authorization before public distribution.
- **Risk.** Store review may impose disclosures or changes to permission design. Reassess changes to scope or privacy with the owner.

## Approved scope update · 2026-12-14

Use the [PRD version 1.1 addendum](../product/PRD.md) and [updated task board](TASK_BOARD.md) as the current scope for the earlier phase descriptions.

1. **Phase 1.** Align P1-01 with separate site and Provider grants. Extend P1-03 with explicit local HTTP, including real permission behavior on configured custom ports, endpoint normalization, IPv6 feasibility and rejected remote/ambiguous HTTP before egress. Use synthetic data with local endpoint fixtures. Keep P1-02 focused on the five dedicated launch surfaces. Add P1-07 for Universal Mode. Verify that a real Command or toolbar trigger grants and reaches the exact focused editor, and observe frame limits, same-origin navigation, permission loss and mode-off behavior separately for Chrome and Edge. Confirm P1-07 results in the P1-06 plan review.
2. **Phases 2–3.** Include the off-by-default persisted preference and live, redacted updates in settings scope. Implement the approved HTTPS and local HTTP boundary and destination disclosure check in the trusted Provider path after the relevant file-level plan is approved.
3. **Phases 4–5.** Add P4-03 to prove the generic field API, sensitivity filtering, draft-only behavior and safe change/Undo contracts. Preserve each dedicated adapter and the accepted Reddit/X scope.
4. **Phase 6.** Add P6-03 for the localized opt-in toggle, eligible generic invocation, shared Preview/Undo and access guidance. Confirm the first-transfer disclosure covers each newly configured or changed endpoint, including loopback.
5. **Phases 7–8.** Include TC-20 and TC-21 in integration, privacy and release verification. Validate both browser artifacts, exact permission predicates and safe default behavior. Limit compatibility claims to observed launch surfaces and supported generic editor types.

Phase 1 sources and bounded read-only experiments can be collected under the planning scope. Where a branded-browser probe requires qualifying coding work, supply the concrete file-level plan first. Feature implementation and dependency introduction remain gated.

## Discord server-channel release candidate · 2026-12-14

The owner narrowed the current release candidate to Discord server channels. Keep Discord direct messages and threads, and dedicated Telegram Web, Reddit, X and WhatsApp Web integrations, in the future roadmap. Finish the current server-channel acceptance and local release materials without adding those site adapters. Universal Mode remains a separate opt-in feature. [PRD scope](../product/PRD.md#owner-approved-release-scope--version-12--2026-12-14)

## Phase 1 handover and Phase 2 prerequisites - 2026-12-14

The [Phase 1 validation record](PHASE_1_VALIDATION.md) documents observed behavior and gaps. Submit the [file-level Phase 2 plan](PHASE_2_MODULE_PLAN.md) for P1-06 review. The proposed sequencing brings a minimal Options language control and read-only popup forward to verify FR-013 in a built extension. Full settings, onboarding, the Universal Mode control and in-page interaction remain Phase 6 deliverables.

- **Scaffold approval.** P2-01/P2-02 request only storage. Verify the application-dependent portions of P1-04/P1-05 as the approved scaffold becomes available. Keep their respective acceptance gates open until verified.
- **Independent probes.** Continue branded Commands, interactive grants and temporary access in P1-01/P1-07. P1-02 holds authenticated site contracts and P1-03 holds endpoint and model evidence. These remain prerequisites of affected editor, dispatch and Provider work. They can stay open during review of the independent scaffold, subject to approval of this sequencing.
- **Acceptance.** Use the updated [task board](TASK_BOARD.md) and [compatibility matrix](../quality/COMPATIBILITY.md). Keep separate gates for complete results, scoped permissions, editable writes, safe Undo and manual submission.

## Phase 2 exit and bounded Provider review - 2026-12-14

The owner-approved [Phase 2 scaffold](PHASE_2_MODULE_PLAN.md) met its scoped local acceptance. [Verification](PHASE_2_VERIFICATION.md) records the two production artifacts, settings and locale tests, branded browser observations and outstanding tasks.

P3-01 delivered the standalone transport and scoped local/hosted verification. The [P3-02 module plan](PHASE_3_CORE_PLAN.md) proposes the task lifecycle, style instructions, prompt boundaries and budgets using the observed corpus. Approve that bounded source plan before implementation. Run exact browser grant, disclosure and active-task tests after their scoped integration. Track the remaining site sessions, browser floor, setting update and build reproducibility checks in the [task board](TASK_BOARD.md). [P3-01 verification](PHASE_3_VERIFICATION.md)

## Phase 3 exit and P4-01 review - 2026-12-14

P3-02 delivered task ownership, prompt composition, the six built-in styles, custom guidance and context allocation. The reproduction sequence and measured prompt budgets are recorded in [Phase 3 verification](PHASE_3_VERIFICATION.md#p3-02-translation-core-verification).

The [P4-01 file-level plan](PHASE_4_EDITOR_PLAN.md) is ready for owner review. It bounds editing and Undo to verified native and controlled fixtures and requires text-shape tests for plaintext contenteditable. Authenticated site sessions remain prerequisites for adapter acceptance and are independent of the synthetic P4-01 slice. P4-02 and P4-03 depend on the verified editor boundaries. Continue P1-01 and P1-07 browser access and native gesture validation and P1-05 final browser floor through the corresponding integration work.

## Phase 4 editor exit - 2026-12-14

P4-01 passed native and controlled textarea, qualified plaintext, scoped mutation, IME and guarded Undo fixture checks. Both MV3 settings packages were rebuilt and matched P3-02. The [verification record](PHASE_4_EDITOR_PLAN.md#implementation-and-verification) covers the checks and known limits.

The [next Phase 4 review](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md) contains independent file-level proposals for P4-02 conversation capture and the P4-03 local Universal Mode boundary. The latter can validate metadata screening, focus and draft-only routing with synthetic inputs. Native consent, shortcut and browser invocation work in P1-01 and P1-07 remains required for integrated Universal Mode and dedicated-site acceptance.

## Phase 4 context and Universal Mode exit · 2026-12-14

P4-02 and the local P4-03 slice passed their approved fixture checks and the existing regression suites. The standalone engines and local editing operations are ready to exercise across an MV3 worker/document boundary. [Verification](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

Review [P4-04](PHASE_4_RUNTIME_BRIDGE_PLAN.md) for a test-only MV3 vertical slice with a synthetic Provider. It can establish document identity, credential separation, disconnect cancellation and current-result validation before wiring a production route. Continue P1-01 and P1-07 for desktop entry-point and grant behavior. Start P5-01 once the consented Discord fixture and authenticated editor evidence are available. P6 owns the actual enablement controls and production invocation. Use the [task board](TASK_BOARD.md) for the separate acceptance gates.

## P4-04 delivery and translation settings review · 2026-12-14

The isolated extension now runs the worker/document translation round trip in both installed browsers. [Verification](PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

Review the [translation settings file plan](PHASE_6_TRANSLATION_SETTINGS_PLAN.md) for the independent settings portion of P6-01 and P6-03. It makes explicit target choice, BYOK configuration and the default-off Universal switch available before production invocation. Keep the native Commands, interactive grant/disclosure and site validation work tracked separately. A consented authenticated session is still required for each site.

## Provider access and composition readiness · 2026-12-14

P6-04A delivered migrated destination confirmations and optional Provider grants. The [approved file plan](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#approved-activation-workflow) records the composition-safe retry and alternatives that preceded packaged implementation. Dedicated authenticated website work remains independently scoped.

## Packaged Universal Mode and remaining gates · 2026-12-14

The approved route connects native Translate to a focused editor in frame 0, the exact Provider gate, and a localized guarded editor transaction. Both target builds and full automated regressions passed. Actual browser revocation and a Provider path edit interrupted a streaming request in both installed browsers. Windows native commands woke naturally stopped workers. [Verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

1. P6-04's native same-editor Windows Pinyin check is complete. Both brands verified initial refusal, a committed native candidate, the approved refocus and explicit retry in the same document, a single exact draft and guarded Undo. The browser input protocol result remains separate evidence. [Desktop verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback)
2. Continue P1-02 and P5-01 with a consented authenticated Discord session and synthetic messages. Observe composer ownership, quotes, rendering and framework state before requesting review of the first adapter's file-level implementation plan. Repeat the same evidence sequence independently for the remaining four sites.
3. Complete P6-01 through P6-03 for onboarding, shortcut guidance, dedicated precedence, scope expansion and the full interaction and visual matrix. Popup activation and embedded frames require measured access and focus behavior before they are wired. Preserve current permissions and ephemeral draft state.
4. Finish the branded browser floor, live Provider, performance, permissions, release assets and store checks under P7 and P8. Rebuild from pinned dependencies and obtain separate authorization for outbound distribution.

## Desktop follow-up and next module review

Complete TC-07 in an actual upgraded Chrome worker, including a new v3 write and endpoint confirmation. Continue candidate version validation through the complete native workflow. The current branded builds passed active worker interruption, native menu launch and two approved real Provider samples. Icon packaging is complete at development-build scope. [Evidence](PHASE_7_DESKTOP_VERIFICATION.md)

Review the [P6-01 and P6-02 file plan](PHASE_6_SETUP_AND_OVERLAY_PLAN.md) for the independent setup and shortcut guidance and the measured Preview placement defect. Style, context settings, P5 site delivery and toolbar or frame translation continue under their respective file plans. Use the first consented Discord observations to establish the actual adapter contract. Repeat the five site, privacy, visual, accessibility and store gates before distribution. [Current tasks](TASK_BOARD.md#desktop-follow-up-checkpoint)

Release validation and store preparation now have a [candidate checklist](RELEASE_CHECKLIST.md) for P8-01 and P8-02. The current packages are development builds. Public distribution requires the outstanding acceptance evidence and the owner's authorization.

## Setup, toolbar and next settings review

P6-01A and P6-02A passed the owner-approved module plan. The current packages include guided setup, live browser shortcut assignments, non-overlapping Universal Mode Preview in the accepted synthetic geometry matrix, and the transparent icon derivatives. [Delivery](PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md)

Review the [file-level style and context settings plan](PHASE_6_STYLE_AND_CONTEXT_PLAN.md) for the next preferences and trusted worker slice. Resolve the native update procedure and continue the minimum version evaluation. Start the dedicated adapters with the consented Discord test session. The release checklist retains the remaining browser, site and distribution requirements.

## Style settings delivery and Discord observation

P6-01B delivered validated schema-v4 preferences, bilingual Options and style selection in the trusted worker. P1-04 retains in-place update acceptance. P6-02 and P6-03 retain dedicated Preview, site precedence and frame scope. [Settings verification](PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md)

P1-02 has authenticated Edge server-channel structure evidence. For P5-01, repeat the scoped editor and transcript checks in synthetic channel, DM and thread fixtures and live sessions. Verify authoritative Slate replacement, continued editing and Undo before finalizing the first adapter's writer and file plan. [Discord observation](DISCORD_CHANNEL_OBSERVATION.md)

## Discord server-channel writer review

Review [P5-01A](PHASE_5_DISCORD_CHANNEL_PLAN.md) after the [live native edit probe](DISCORD_LIVE_DRAFT_VERIFICATION.md). A native write emits its own trusted input events, so the proposed editor receipt must preserve existing behavior and support accurate draft revisions. Verify quote ownership, browser and surface variants, and packaged runtime before the dedicated site support claim.

## Discord guarded asynchronous writer prerequisite

December 14, 2026. The P5-01B experiment identified a host-managed single-line edit with asynchronous reconciliation. Record the [P5-01B trial](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment), including inverse persistence and diagnostic cleanup when verified. Review [P5-01C](PHASE_5_DISCORD_WRITER_PLAN.md) before changing the local editor receipt and transaction, then run fixture and independent live checks for host persistence, editing and route races, IME, Unicode and multiline, and one-use Undo. The dedicated route, authenticated Chrome/Edge site matrix and packaged acceptance retain their separate exit conditions.

## Current Discord-only delivery

December 14, 2026. The owner directed the current milestone to finish Discord and then close out the local project deliverables. The current release candidate supports server channels only. Defer Discord direct messages and threads, as well as P5-02 through P5-05. Keep the existing Universal Mode as a separate optional workflow. Finish the [dedicated site admission and Preview](PHASE_5_DISCORD_PACKAGED_PLAN.md), packaged server-channel acceptance in Chrome and Edge, and local release preparation. [Current status](CURRENT_STATE.md#discord-only-delivery-checkpoint)

## P5-01D implementation checkpoint

The owner approved and the implementation is complete for the planned Discord settings and server-channel runtime slice. The automated gates passed on a fresh Node.js 24.24.0 and pnpm 12.29.0 mirror: strict types, lint, formatting, 175 unit, 67 integration, 36 focused E2E, 214 full E2E, and Chrome and Edge MV3 builds. The 129-file handwritten source scan reported no warnings.

P5-01D implementation and synthetic package verification are complete. A read-only investigation found that `.output/edge-mv3` and `.output/chrome-mv3` were stale Phase 2 builds. The current package at `.output/discord-local-2026-12-14-4f48fd/edge-mv3` opened the full Options page in Edge 159.0.4402.55, saved the interface language, and reported no page errors. The default build directories still need rebuilding from current source. No live Discord permission, Provider request or packaged server-channel translation was tested. Keep Discord direct messages and threads deferred under the approved release scope. Chrome and Edge server-channel acceptance and release closeout remain open. [Verification details](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Settings test controls · 2026-12-15

The owner-approved settings plan is implemented for schema v6, per-Provider synthetic connection checks and persisted page-local shortcuts. The packaged TC-25 route now passes in Chrome and Edge after the test waits for the injected document panel host before sending the shortcut. Preserve composition/readiness and permission boundaries. [Plan and evidence](SETTINGS_TEST_CONTROLS_PLAN.md)

## Page shortcut route completion · 2026-12-15

The TC-25 route is complete in both browser targets. The test now waits for the injected document panel host after the explicit invocation before sending the page shortcut. The route reaches the controlled Provider, applies only a complete result, restores the original through one-use Undo and records zero form submissions. No production behavior or permission scope changed. [Plan and evidence](SETTINGS_TEST_CONTROLS_PLAN.md)

## Settings test controls · 2026-12-15

The owner-approved settings plan is implemented for schema v6, per-Provider synthetic connection checks and persisted page-local shortcuts. The packaged TC-25 route now passes in Chrome and Edge after the test waits for the injected document panel host before sending the shortcut. Preserve composition/readiness and permission boundaries. [Plan and evidence](SETTINGS_TEST_CONTROLS_PLAN.md)
