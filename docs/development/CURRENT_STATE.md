# Current State

> **Branch snapshot (2026-12-17):** This is the `feature/cloud-acceptance-agent-audit` working branch, based on `feature/instagram-context`. Its newest change is the experimental Reply suggestions feature (FR-021, settings schema v11, translation protocol v3, default `Ctrl+Shift+7`) for dedicated Discord and Instagram composers, verified by fixture E2E and a live Edge + Discord/Instagram + DeepSeek run. Earlier work on the branch added GitHub installed Chrome/Edge acceptance and the executable agent-context audit. The submitted 0.1.0 package in Microsoft Edge Add-ons review, its GitHub Release/tag and the live GitHub Pages privacy policy remain unchanged. See the newest [Reply suggestions](#reply-suggestions--2026-12-17) checkpoint; run `pnpm agent:context` for live facts. This record is append-only history.

ChatDraft Translator is at version 0.1.0, submitted to Microsoft Edge Add-ons for certification and currently In review, with GitHub Release v0.1.0. The Chrome and Edge builds include opt-in Universal Mode through the native Translate command. See the [Release 0.1.0 and Edge submission checkpoint](#release-010-and-edge-submission--2026-12-16) for the latest release state, the [GitHub publication and CI checkpoint](#github-publication-and-ci--2026-12-16) for the publication setup, the [strengthened translation styles checkpoint](#strengthened-translation-styles--2026-12-15) for the latest prompt fix, the [Instagram direct messages and settings v9 checkpoint](#instagram-direct-messages-and-settings-v9--2026-12-15) for the latest feature, the [provider test latency](#provider-test-latency--2026-12-15), [repeated IME translation readiness](#repeated-ime-translation-readiness--2026-12-15) and [Settings prototype refactor](#settings-prototype-refactor--2026-12-15) for recent fixes, and the [selection hardening snapshot](#selection-hardening-and-experimental-context--2026-12-15) for the broader behavior baseline.

## Initial audit snapshot (historical)

| Surface | Actual state |
| --- | --- |
| Project version | Unreleased. The reconstructed PRD is version 1.0. There is no application package version or build. |
| Git | Local branch `main` is unborn, with no HEAD commit. `origin` points to [the designated repository](https://github.com/magicapple123/chatdraft-translator). The audit deliverables are new untracked files awaiting review. No commits were created and the remote advertised zero HEAD, branch or tag refs at verification. |
| Technology | Candidate WXT, Chromium MV3, React, strict TypeScript, Vite, Tailwind, Zod, pnpm, Vitest and Playwright. No project dependencies or application configuration are installed. Candidate versions are in [ADR-001](../architecture/ADR/0001-stack-and-boundaries.md). |
| Completed | Read-only baseline, reconstructed product requirements, A–N risk audit, phased plan, task board, proposed architecture and test/design/privacy specifications, permanent modular policy in AGENTS.md, bilingual README, approved Apache-2.0 license and verified source PNG. |
| In progress | Awaiting P0-04 review. There is no in-flight product implementation. |
| Blocked | P1-01 through P1-06 require scoped authorization and relevant owner decisions Q-01 through Q-04. Phase 2 also requires the approved file-level coding and dependency plan. |
| Pending | Extension scaffold, storage and app-localization code and catalogs, Provider, translation core, draft/Undo primitives, five adapters, product UI, release and measurements. See the [task board](TASK_BOARD.md). |
| Known issues and debt | No inherited code or known runtime bugs. Launch-critical risks remain open for composer or task identity, credential boundaries and stream completion. Browser support floor, compat variants, context safety cap and real Provider behavior await experiments. The absent historic PRD draft is tracked in the intake record. |
| Tests and build | No project type-check, lint, unit, integration, E2E, site, Provider or build runs. The project has no scripts, dependencies, or runtime source. No product screenshots. The risk and [compatibility](../quality/COMPATIBILITY.md) records distinguish plans from evidence. |
| Next task | Review P0-04 and authorize the exact Phase 1 validation scope. Start approved independent probes from [P1-01–P1-05](TASK_BOARD.md), then reconcile findings and submit the Phase 2 module plan in P1-06. |

## Verified at this stage

- `git status --short --branch --untracked-files=all`, `git branch --show-current`, and `git rev-parse --verify --quiet HEAD` established the local unborn branch and untracked handoff files. `git ls-remote --symref origin HEAD 'refs/heads/*' 'refs/tags/*'` succeeded with zero matching refs.
- A read-only UTF-8, local-link and traceability check validated the deliverable inventory, all 18 requirement IDs, 19 planned test IDs, 27 task IDs, 9 proposed ADRs, and 21 findings covering A–N with 4 open approval questions. It checked both README structures, the modular policy, and SHA-256 of the license and source PNG.
- `git diff --check` and `git diff --cached --check` completed against the empty tracked and staged diffs. New documents were checked independently because Git diffs omit untracked files.
- The preferred file-size scanner reported no scannable files, exit 2. A separate inventory confirmed zero handwritten source files. There is no applicable source-size pass or failure.

See the [handoff](HANDOFF.md) for artifacts, approval choices and the next verification steps.

## Latest snapshot · Owner decisions adopted · 2026-12-14

This snapshot supersedes the product approval and next-step status above. The project remains Unreleased, with PRD version 1.1 and planned Phase 1 technical validation. The local `main` branch has no commit and the deliverables remain untracked. Source, application, dependency and release status remain at the intake baseline.

| Surface | Actual state |
| --- | --- |
| Product decisions | Q-01, Q-03 and Q-04 use the recommended options. Q-02 permits explicit local HTTP loopback alongside HTTPS. The owner added the opt-in Universal Mode as FR-015. The [PRD addendum](../product/PRD.md) governs. |
| Completed | The decision record, related design/contracts, security, testing, roadmap, risk and handoff updates, plus a proposed [ADR-010](../architecture/ADR/0010-universal-input-translation.md). |
| Verified | Read-only official Chrome and Edge documentation for temporary tab access and permission entry points. A Node URL example showed that noncanonical IPv4 spellings can normalize to a canonical address. Synchronized documents and stable IDs were checked locally. Neither check is real extension or Provider validation. |
| Pending | Chrome/Edge verification of temporary tab access and focus boundaries, native/controlled editor safety and local Provider grants. No project build, browser extension run, UI screenshots, or Provider call exists. |
| Next | Continue P1-01, P1-03 and P1-07. Plan any qualifying probe before coding and record actual results. See the [current task-board section](TASK_BOARD.md). |

## Current snapshot - Phase 1 evidence and Phase 2 review - 2026-12-14

This snapshot is current. Earlier sections record the project history.

| Surface | Current state |
| --- | --- |
| Product and version | Unreleased. PRD 1.1 governs. Q-01 through Q-04 are resolved. Q-02 permits explicit local HTTP loopback alongside HTTPS. FR-015 requires an explicitly enabled Universal Mode, off by default. |
| Workspace | Local main and origin remain configured. The 34 original handoff files and two new validation and planning files are untracked. Local main has no commit. Project source, project dependencies and release artifacts are pending. |
| Delivered | [Phase 1 validation](PHASE_1_VALIDATION.md), [Phase 2 module plan](PHASE_2_MODULE_PLAN.md), and updates to the design decisions, [compatibility matrix](../quality/COMPATIBILITY.md), roadmap and continuity records. |
| Observed | Disposable branded MV3 probes, protected storage and worker lifecycle, focused native textarea writes, local HTTP/SSE, Ollama, one token comparison, anonymous site routes, scratch dependency resolution and Node locale fallback. |
| Open | Native browser entry points and interactive grants, Edge natural idle wake, five authenticated site editors, hosted Provider behavior, migrations and failed writes, built artifacts and browser floor, React locale propagation and a measured hard context ceiling. |
| Verification | No application type check, lint, build, test suite or product screenshot exists yet. Fixture observations are in the Phase 1 record. |
| Approval and next action | P1-06 is REVIEW. P2-01/P2-02 await explicit approval of the named storage-only files, dependency pins and verification. Future work and blockers are in the [task board](TASK_BOARD.md). |

## Current snapshot - Phase 2 delivered - 2026-12-14

This snapshot supersedes the earlier Phase 2 review status. PRD 1.1 and Q-01 through Q-04 govern the unreleased project.

| Surface | Current state |
| --- | --- |
| Workspace and version | Local main is unborn and points to the designated origin. The 0.0.1 scaffold, documents and original icon are local and untracked. No hosted CI run or public artifact has been published. |
| Delivered | P2-01/P2-02 provide storage-only Chrome and Edge MV3 builds, first-party settings messages, revision-checked v1 writes and two localized pages. Universal Mode defaults to false in settings. Translation, site access and opt-in controls are later work. |
| Verified | Frozen install, strict typing, lint, formatting, 16 unit cases, 25 integration cases and 8 packaged browser cases passed. Installed Chrome and Edge loaded their builds and reread the saved locale after natural worker wake. See [Phase 2 verification](PHASE_2_VERIFICATION.md). |
| Open | P1-02 needs five authenticated editor sessions. P1-03 needs hosted Provider and additional endpoint/model evidence. P1-04 retains update and credential-boundary tests. P1-05 retains a common browser floor and active-task locale validation. P1-01 and P1-07 retain browser shortcuts, grant lifecycle and focus routing. |
| Next | Review the [P3-01 Provider module plan](PHASE_3_MODULE_PLAN.md). Its code awaits the file-level plan approval. Continue independent verification using the [task board](TASK_BOARD.md). |

## Current snapshot - P3-01 delivered - 2026-12-14

| Surface | Current state |
| --- | --- |
| Workspace and version | Local `main` is unborn. Version 0.0.1 remains a local development scaffold with untracked files. Both Chrome and Edge packages currently expose the storage-only settings surfaces. |
| Delivered | [Standalone Provider transport](PHASE_3_MODULE_PLAN.md) with validated exact-destination authorization, bounded UTF-8 and SSE, terminal completion, deadline and cancellation. |
| Verified | 111 unit, 54 integration and eight packaged settings checks. Both MV3 builds, installed-browser settings smoke and same-ID unpacked settings updates passed. Tailwind source scope has a regression for each target, and two clean builds matched by path and SHA-256. Isolated Provider workers in both browsers passed stream, cancellation and forced-stop checks. DeepSeek HTTPS and local Ollama HTTP completed synthetic translations. Context measurements cover four text types and a forced small local window. [Evidence](PHASE_3_VERIFICATION.md) |
| Open | Packaged Provider egress, interactive browser grants and disclosure, native Commands dispatch and popup focus, branded browser floor, store or schema-changing updates, lower-trust credential access checks, all five authenticated editors and hosted CI. |
| Approval and next step | Review the [P3-02 file-level plan](PHASE_3_CORE_PLAN.md). Its implementation needs approval under the repository's modular policy. Continue independent evidence with the [task board](TASK_BOARD.md). |

## Current snapshot - P3-02 delivered - 2026-12-14

| Area | Current state |
| --- | --- |
| Implementation | P3-02 is complete under its approved core plan. Pure TypeScript modules own context, prompts, styles and per-editor work. Provider transport remains the P3-01 implementation. |
| Package | Both 0.0.1 MV3 targets still deliver settings with storage permission. Their eight generated files per target matched the previous build baseline by path and SHA-256. |
| Verification | 145 unit, 57 integration and eight packaged settings checks, strict type checking, lint, format and both builds passed. Synthetic DeepSeek and Ollama runs completed. The source scan covered 58 files and found no threshold violation. [Phase 3 verification](PHASE_3_VERIFICATION.md#p3-02-translation-core-verification) |
| Browser and editor risk | Chrome for Testing 138 and 139 fail closed with missing trusted local storage and 140 passed packaged locale checks. Branded probes verified React textarea state and IME. Multiline plaintext editing needs exact normalization and round-trip proof. [Compatibility](../quality/COMPATIBILITY.md) |
| Git and pending work | Local main has no commits. The workspace contains the development baseline and audit trail. Complete native permission and Commands evidence, browser runtime wiring and five authenticated site tests before support claims. [Task board](TASK_BOARD.md) |
| Approval and next step | Review the [P4-01 file-level plan](PHASE_4_EDITOR_PLAN.md) for fixture-based editor ownership, writes and Undo. |

## P4-01 current snapshot

December 14, 2026.

| Area | Current state |
| --- | --- |
| Delivery | P4-01 approved and complete. Six Website Integration modules and four test files cover local editor identity, revision, guarded replacement, authoritative verification and one-use Undo. [File plan](PHASE_4_EDITOR_PLAN.md#file-level-plan) |
| Verification | 145 unit, 57 integration and 46 browser checks, authoring checks and both builds passed. An extra 19 fixture checks passed in each installed browser. Both browser-managed revoke tests passed. [Results](PHASE_4_EDITOR_PLAN.md#implementation-and-verification) |
| Package and Git | 0.0.1 is the settings development build. The current outputs match the previous artifacts byte for byte. Local main has no commits. |
| Open acceptance | Authenticate and validate five dedicated sites. Verify isolated content routing, native Commands, native optional grants, disclosure, OS IME and active task invalidation before making release claims. Rich edit paths need separate proof. |
| Next review | Review the fixture-scoped P4-02 conversation capture and P4-03 Universal Mode editor plans together. Product runtime and permission wiring remain later milestones. [Phase 4 proposals](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md) |

## P4-02 and P4-03 current snapshot

December 14, 2026.

| Area | Current state |
| --- | --- |
| Delivery | The approved scoped conversation collector and focused Universal Mode boundary passed their fixture acceptance. They use the P4-01 draft and write guards. Generic capture requires explicit access evidence and supplies omitted context. |
| Verification | 145 unit, 57 integration and 96 bundled browser cases passed. Each installed browser passed 44 editor/context cases. Both production builds matched a clean rebuild of pre-change source by path and hash. [Tests and commands](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification) |
| Package and Git | Development version 0.0.1 exposes settings and locale switching. Both production artifacts declare storage only. Local main still has no commits. |
| Open acceptance | Connect the validated browser port and worker task path. Real desktop popup/Commands, interactive grants, credential isolation, destination disclosure and all five authenticated site editors need their remaining checks. |
| Next review | [P4-04 runtime bridge](PHASE_4_RUNTIME_BRIDGE_PLAN.md) awaits file-level approval. The separate fixture build can verify the document-to-worker translation round trip without a live account. |

## P4-04 current snapshot · 2026-12-14

| Area | Current state |
| --- | --- |
| Delivery | The verified test package connects an invited editor to the worker and a synthetic Provider. It supports current-result replacement, Preview, Undo and fail-closed cancellation. |
| Verification | 145 unit, 57 integration and 118 bundled browser checks passed. Chrome and Edge each separately passed 11 MV3 runtime cases. Both production builds matched the preceding clean artifacts. [Commands and limits](PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification) |
| Package and Git | The application build exposes Settings and localization with storage permission. Local main has no commit. |
| Open acceptance | Native Commands, desktop popup routing, production grants and disclosure, and five authenticated sites. |
| Next review | [Translation settings file plan](PHASE_6_TRANSLATION_SETTINGS_PLAN.md) for persisted target, BYOK and the explicit off-by-default Universal Mode switch. Qualifying implementation starts after file-level approval. |

## Translation settings current snapshot · 2026-12-14

| Area | Current state |
| --- | --- |
| Packaged delivery | Options supports an explicit target language, both modes, default-off Universal Mode and multiple BYOK Providers with one explicit default. The setup form shows the exact destination and data types. |
| Storage | Valid v1 settings migrate on a verified write. Options exposes redacted summaries and the Popup receives locale and revision. Removing a default Provider leaves the default unset. |
| Verification | 152 unit, 60 integration and 124 browser checks passed. Installed Chrome and Edge each passed same-ID upgrade, restart and redacted reply checks. [Commands and observed limits](PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification) |
| Production scope | Both builds request storage only. The packaged translation command, native permissions, first-transfer confirmation, in-page feedback and live sites remain open. |
| Next review | [Packaged Universal Mode runtime](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md). Review the bounded browser capability and egress scope before writing the production entry path. |

## P6-04 setup checkpoint

December 14, 2026.

| Area | Current state |
| --- | --- |
| Delivered | v3 migration and exact destination confirmation. Options requests separate optional Provider access and shows denial and restoration guidance in English and Simplified Chinese. Both target builds require storage and declare optional HTTPS and three HTTP loopback host patterns. |
| Verified | Frozen install, formatting, lint, strict types and both builds passed. 153 unit, 63 integration and 126 browser cases passed. Installed Chrome and Edge granted IPv4, IPv6, localhost and HTTPS access through Options. Both passed denial, revocation, restoration and fresh confirmation after a port/path change. [Evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification) |
| Open | Native Commands reached the correct disposable document. Initially composing editors can have ordinary-looking focus and selection while the command fires. First-invocation readiness, the current editor/worker route, live invalidation and user-facing Preview and Undo remain open. Desktop popup focus, the same-ID Chrome unpacked update and the five authenticated site integrations need further validation. |
| Approval at this checkpoint | The owner had approved the original P6-04 scope. The [composition-safe retry workflow](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#approved-activation-workflow) was still in review. |
| Git | Local main remains unborn. The working files are uncommitted and have local backups. Both packages were rebuilt in a fresh staging directory. |

## Packaged runtime current snapshot

December 14, 2026.

| Area | Current state |
| --- | --- |
| Delivered | Off-by-default Universal Mode runs through the top-level Translate command and exact Provider setup. The developer package supports safe retry, draft-only egress, Instant Replace, Preview, cancellation, localized status and guarded Undo on the proven fixture path. |
| Verified | Both MV3 builds, 153 unit tests, 63 integration tests and 134 end-to-end tests passed. The installed Chrome and Edge packages passed native shortcuts, natural worker wake, active permission and destination invalidation, and zero submissions. [Evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification) |
| Open | Real Windows Pinyin refused initial egress. Same-editor recovery after native composition ends still needs manual verification. Popup focus, frame paths, branded browser floor, settings/onboarding, the full visual matrix and release Provider tests remain open. The five dedicated adapters require consented authenticated site sessions and synthetic conversations. |
| Approval and next action | The retry workflow was approved and implemented. Reproduce same-editor Pinyin recovery on the unchanged builds, then use consented sessions to validate dedicated editors, starting with Discord. Follow the module-plan approval rule for qualifying new code. Outbound distribution requires separate authorization. |
| Git | Local `main` has no HEAD commit. The project files remain untracked and have local backups. Verified builds are based on a fresh staged copy. |

## Desktop acceptance current snapshot

December 14, 2026.

| Area | Current state |
| --- | --- |
| Delivered | P6-04 passed its approved top-level desktop scope. Real Windows Microsoft Pinyin recovery worked in the original editor after the approved refocus and retry in both browsers. Empty or whitespace-only drafts show the local `NO_DRAFT` guidance. |
| Verified | Strict types, lint, formatting, both builds, 153 unit, 63 integration and 138 end-to-end cases passed. The native acceptance covered both modes, input safety, errors, task isolation, cancellation and grant invalidation with the local test receiver. [Verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback) |
| Open | Dedicated site compatibility and authenticated sessions, popup dispatch, frames, the common browser floor, full UX and accessibility, release Provider checks and distribution remain in their separate tasks. |
| Next | Use a consented Discord test session and a synthetic conversation for the first P1-02 adapter observations. Continue the independently scoped P6 tasks per the [task board](TASK_BOARD.md). |
| Git | Local `main` remains unborn. The source, documentation and development packages remain local. |

## Desktop follow-up current snapshot

December 14, 2026.

| Area | Current result |
| --- | --- |
| Local package | Both development builds contain the approved 16, 32, 48 and 128 px icons. Thirteen files per target reproduced by SHA-256. |
| Verified | Both Windows browsers passed real DeepSeek and isolated Ollama delivery, popup arrival via the native extension menu, and active worker interruption followed by explicit recovery. 153 unit, 63 integration and 138 packaged E2E cases passed. [Evidence](PHASE_7_DESKTOP_VERIFICATION.md) |
| Known issues | Preview can obscure a docked editor. Chrome same-ID development update retained v2 settings but the observed mutation did not write v3. Chrome for Testing 140 still lacks native permission and route verification. |
| Next | Review the [setup and overlay file plan](PHASE_6_SETUP_AND_OVERLAY_PLAN.md). Begin dedicated Discord observation using a consented authenticated test session with synthetic content. See the [new task-board checkpoint](TASK_BOARD.md#desktop-follow-up-checkpoint) for the remaining independent checks. |
| Git | Local `main` has no HEAD commit. Work and the verified developer packages remain in the local workspace. |

## Setup and toolbar current snapshot

December 14, 2026. [Delivery and verification](PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md)

| Area | Current result |
| --- | --- |
| Setup and Chrome/Edge shortcut settings | English and Simplified Chinese setup guidance and browser assignment reads are delivered. Both browsers refreshed after a native settings change and unassignment. |
| Universal Mode Preview | Active-editor placement and bounded long text passed compact and 200% zoom checks. Insufficient room shows retry guidance and preserves the draft. |
| Icon and package | The Windows developer builds show the transparent version of the approved mark in the browser toolbar. Both builds and 162 unit, 65 integration and 150 E2E cases passed. |
| Next product work | Review the [style and context file plan](PHASE_6_STYLE_AND_CONTEXT_PLAN.md). Begin Discord dedicated adapter observation once a consented session and synthetic chat are available. |
| Other verification | Toolbar Translate, frames, the shared browser floor, Chrome same-ID migration, full accessibility and store distribution remain open. [Current tasks](TASK_BOARD.md#setup-and-toolbar-checkpoint) |
| Git | Local main has no HEAD commit. The implementation, documentation and verified artifacts are local. |

## Style and Discord checkpoint

December 14, 2026.

| Area | Current result |
| --- | --- |
| Development build | Chrome and Edge include bilingual style and context settings, with 174 passing unit, 67 integration and 154 E2E cases. The two builds reproduced by file hash. [Verification](PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md) |
| Storage | Current schema is v4. Both installed browsers persisted a migrated pre-existing record from v3. Edge passed a same-ID update after explicit reload. Chrome same-ID activation and store updates remain open. |
| Universal Mode | The chosen style is applied to the next admitted task. Requests carry the focused draft and empty conversation context. |
| Discord | A live Edge server channel yielded evidence of one Slate rich multiline chat editor and a separate transcript. Synthetic draft and quote acceptance, DM, thread and Chrome are open. [Observation](DISCORD_CHANNEL_OBSERVATION.md) |
| Other release gates | Dedicated adapters, production context Preview, toolbar Translate, frames, branded browser floor, complete accessibility and distribution remain tracked in the [task board](TASK_BOARD.md#style-preferences-and-first-authenticated-discord-observation). |
| Git | Local main has no HEAD commit. The changes and development packages are local. |

## Discord live draft checkpoint

December 14, 2026. The authorized Edge server channel passed guarded native draft replacement, refocus, continued editing, rejection of stale expected text and restoration with synthetic single-line and multiline drafts. The current package has no dedicated Discord route. Reply identity, Chrome, DM, thread, IME and packaged acceptance retain their gates. [Live evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md) · [Proposed adapter slice](PHASE_5_DISCORD_CHANNEL_PLAN.md)

## Discord composer state correction

December 14, 2026. The owner was unable to send the notice produced by the live console probe, which changed only the displayed text. An OS keyboard re-entry removed the overlapping placeholder and left the exact draft focused. Dedicated Discord writes still require proof of authoritative host state. [Correction and verification](DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission)

## Discord reply checkpoint

December 14, 2026. The owner manually posted the notice. The Edge server-channel reply from that exact row opened and cancelled successfully, preserving the same composer's value with and without a draft. Branded context and editor fixtures passed 62 cases. P1-02 is in progress. P5-01A awaits the file-level plan review. The extension's Discord quote resolution, host draft write and remaining authenticated matrix are pending. [Verification](DISCORD_LIVE_DRAFT_VERIFICATION.md#owner-submission-and-native-reply-verification)

## Discord isolated-writer checkpoint

December 14, 2026. P5-01A was approved and its source and fixture coverage are in the workspace. The new cases are part of 190 passing Playwright cases. Chrome and Edge MV3 builds passed. In the authorized Edge channel, the bound native write changed visible text and Discord restored the original synthetic draft on reload. The dedicated path remains unavailable and P5-01A is blocked on host-state proof. The site reply had no resolvable identity. [Verification and proposed experiment](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)

## Discord beforeinput checkpoint

December 14, 2026. The owner-approved P5-01B trial in one Edge server channel demonstrated a durable single-line replacement, continued native typing, refusal after a later edit and an exact guarded inverse with replay refusal. Discord rendered asynchronously after a canceled `beforeinput` and emitted zero corresponding `input` events. Six branded fixture regressions passed. The final reload/cleanup guard stopped after the original route was lost. Reopen that channel to verify inverse persistence and close the diagnostics. Production source, dependencies and routing retain the existing baseline. P5-01C awaits approval of the revised writer contract and file plan. [Verification](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment) · [Plan](PHASE_5_DISCORD_WRITER_PLAN.md)

## Discord-only delivery checkpoint

At the P5-01C checkpoint on December 14, 2026, the owner directed Discord adaptation and project wrap-up, deferring the other dedicated integrations. P5-01C implements the host-event writer, scoped lease, revision and Undo. Full verification in a pinned fresh mirror passed 174 unit, 67 integration and 206 E2E tests along with strict type checks, lint, formatting and both MV3 development builds. The actual Edge writer probe did not arm, so no live synthetic draft was typed during that attempt. All three dedicated diagnostic extensions used across the two slices were disabled and the original Edge channel was restored to an empty draft with no reply. At that checkpoint, the production package still shipped the prior Universal Mode path. [Writer verification](PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification) · [Packaged route plan](PHASE_5_DISCORD_PACKAGED_PLAN.md)

## Discord packaged checkpoint

December 14, 2026.

| Area | Current state |
| --- | --- |
| P5-01D | Owner-approved implementation is present. Schema v5 adds discordEnabled false by default and the worker requires both its saved choice and the exact Discord site grant. Dedicated server-channel routing, bounded context and read-only Preview use the existing task, writer and Undo guards. |
| Automated verification | A fresh pinned-toolchain mirror passed strict types, lint, formatting, 175 unit tests, 67 integration tests, Chrome and Edge MV3 builds, 36 focused Playwright cases and 214 full Playwright E2E cases. The source scan checked 129 files and found no size warnings or violations. [Detailed record](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md) |
| Local package | Version 0.0.1 Chrome and Edge developer archives were created with identical SHA-256 b38db6cba5f0d9c39d409e733e27d3402b974550802333c90beaedfbdbfac1b8. They are local verification artifacts and are not a store release. |
| Live acceptance | The installed Edge Options page did not maintain a usable settings connection during setup. No Discord permission was requested, site enablement was not confirmed, no Provider was added or changed, and no API-key value or model request was used. No Discord draft was edited or sent. Packaged live acceptance remains open for Edge and Chrome. |
| Other Discord surfaces | Direct messages and threads remain blocked pending an available, separately consented test surface. The current user-approved test scope remains the existing server channel. |
| Other sites and Universal Mode | Dedicated Telegram Web, Reddit, X and WhatsApp Web work is deferred for this milestone. Universal Mode remains independent, opt-in and draft-only. |
| Git and release | Local main is still unborn and the workspace is uncommitted. No public release or store submission occurred. The minimum browser version, full release and distribution gates remain open. |

## Pre-release closeout checkpoint · 2026-12-14

The current release candidate is limited to Discord server channels. Discord direct messages, threads and dedicated Telegram Web, Reddit, X and WhatsApp Web integrations are deferred. Universal Mode remains separate and off by default.

The default `.output/chrome-mv3` and `.output/edge-mv3` paths contained stale Phase 2 artifacts. Opening the stale Edge package in an isolated Edge profile reproduced the incomplete Settings page. The current packaged Edge build at `.output/discord-local-2026-12-14-4f48fd/edge-mv3` opened Settings from Popup, displayed all seven sections, saved `zh-CN`, and reported no page errors in Microsoft Edge 159.0.4402.55. The default Chrome and Edge output paths are scheduled for rebuild from current source.

The popup's 126 px initial width was reproduced. Its body collapsed to 126 px and wrapped the title, language label and button. A fixed 320 px width and a regression test are in progress.

The dependency audit reported no known vulnerabilities. The workflow is local only because the public GitHub repository has no commits or hosted runs. The current workspace's Node.js is 24.17.0, while the project requires 24.24.0. Final verification must use the pinned version.

No live Discord site permission was requested during this investigation. No Provider request or Discord draft edit or send occurred. Live packaged Discord server-channel acceptance, the browser version floor, full accessibility and zoom review, dependency-license inventory, public privacy and support URLs, release screenshots and store review remain open.

## Latest pre-release validation · 2026-12-14

This snapshot supersedes the earlier pre-release closeout status above. Product scope remains Discord server channels. Discord direct messages, threads and dedicated adapters for Telegram Web, Reddit, X and WhatsApp Web remain deferred. Universal Mode remains off by default.

| Area | Current state |
| --- | --- |
| Build | The default Chrome and Edge output directories were rebuilt with Node.js 24.24.0 and pnpm 12.29.0. Both MV3 builds passed. |
| Automated checks | Formatting, ESLint, strict TypeScript, 175 unit tests, 67 integration tests, 216 Playwright cases, dependency audit and file-size scan passed. |
| Native browser UI | Chrome 158.0.8127.109 and Edge 159.0.4402.55 passed isolated Settings page checks for English/Chinese switching, persistence and 360 px layout. These tests do not validate Discord translation. |
| Popup and Options | The 320 px popup regression passes in both package targets. English and Chinese Options screenshots were reviewed at 360 px with no horizontal overflow. |
| Local review packages | Chrome and Edge version 0.0.1 development archives include `LICENSE` and the [third-party notices](../release/THIRD_PARTY_NOTICES.md). SHA-256 values are in the [pre-release record](PRE_RELEASE_VERIFICATION.md#local-review-archives). |
| Live Discord acceptance | The authenticated Edge window could not be attached through an available browser-control connection. No live packaged request, draft edit or send occurred in this closeout. Chrome and Edge live server-channel acceptance remains open. |
| Git and hosted CI | The local `main` branch has no commit. The public GitHub repository is empty. The CI workflow is present locally but has no hosted run. No push or store submission occurred. |
| GitHub security | Private vulnerability reporting is enabled for the public repository. The route is described in [SECURITY.md](../../SECURITY.md). |
| Remaining release gates | Minimum browser versions, full accessibility/zoom/keyboard review, store screenshots, public privacy URL, support contact and final versioned release artifacts remain open. |

See the [latest handoff](HANDOFF.md#latest-pre-release-handoff--2026-12-14), [task board](TASK_BOARD.md#pre-release-closeout-checkpoint), and [release checklist](RELEASE_CHECKLIST.md).

## Settings test controls checkpoint · 2026-12-15

The owner-approved Settings feature plan is implemented for Provider connection tests and page-local Translate/Undo shortcut settings. Settings schema v6 migrates v5 records with both new shortcuts unset. The Provider test uses a fixed synthetic request through the trusted worker and returns sanitized outcomes. Shortcuts are stored separately from browser-managed Commands and do not add website permissions.

| Area | Current state |
| --- | --- |
| Automated verification | 193 unit and 83 integration tests pass. TypeScript, lint, formatting and Chrome/Edge MV3 builds pass. Four targeted Settings E2E cases pass across Chrome and Edge Playwright targets. |
| Provider test | A controlled local service verified success, authentication failure, cancellation and no draft/context data in the request. No user API key was used for this work. |
| Page shortcuts | Both locales pass Settings capture, recognition, duplicate rejection and timeout feedback. |
| Packaged page route | TC-25 now passes in Chrome and Edge after the test waits for the injected document panel host. The route reaches the controlled Provider, verifies complete replacement and one-use Undo, preserves the draft during the request and records zero form submissions. |
| Discord and release | Previously recorded Discord live acceptance and release gates remain open. No store submission, public push or commit occurred. |

See [settings test controls](SETTINGS_TEST_CONTROLS_PLAN.md), [task board](TASK_BOARD.md), and [handoff](HANDOFF.md).

## Edge Settings and live Discord check · 2026-12-15

The authenticated Edge 159 Settings page intermittently lost its Settings port after worker suspension. The page now reconnects with bounded backoff. The targeted locale suite passed all 8 Chrome and Edge packaged cases, including automatic recovery and persisted `zh-CN`. TypeScript, lint, formatting and both MV3 builds passed.

The owner reopened the authenticated Discord server-channel tab. The current synthetic draft was `Sorry to bother you. I am testing a translation extension.` The Provider connection test succeeded with its fixed sample. Translate and Undo page shortcuts were set to `Ctrl + Alt + Shift + T` and `Ctrl + Alt + Shift + U`, and each passed the Settings recognition test.

The real Edge `Ctrl+Shift+9` command reached the extension worker while the authorized Discord channel was active. Edge supplied an active tab ID and window ID, but an empty URL in the command event and `tabs.get`. The granted Discord origin was confirmed. The application therefore stopped before Provider egress, and the draft did not change during the command attempt. The synthetic draft was cleared with native keyboard input and no message was sent. [Detailed evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#edge-159-packaged-command-observation--2026-12-15).

This attempt paused P7-01 while the optional `tabs` plan was reviewed. The later [installed Edge recheck](#installed-edge-discord-acceptance--2026-12-15) supersedes that block.

The installed Edge 159 Options page also passed a manual 200% zoom keyboard check. Fourteen Tab stops reached the main Settings and page-shortcut controls without an offscreen focus result. Zoom was reset to 100%. Edge 140 is not installed locally, and the manual screen-reader and resource checks remain open.

## Page shortcut route correction · 2026-12-15

TC-25 is now complete. The earlier failure was caused by a test race. The test sent the page shortcut before the injected document had mounted the document-bound panel after the first extension invocation. The test now waits for that panel host, then exercises the configured Translate shortcut, the controlled Provider request, complete replacement, one-use Undo and a second translation. Chrome and Edge both pass, with the draft preserved until the complete result and zero form submissions. The production route and permission boundaries were unchanged.

## Current verification snapshot · 2026-12-15

The pinned toolchain passed 193 unit tests, 83 integration tests, 222 Playwright E2E cases across Chrome and Edge targets, strict TypeScript, ESLint, Prettier, dependency audit and both MV3 builds. The file-size scan covered 135 TypeScript files. One existing warning remains at 312 lines in `tests/e2e/provider-and-shortcut-settings.spec.ts`, with no file above 500 lines and no entrypoint above 100 lines. Splitting that test is a separate modular refactor task.

The recommended browser floor is Chrome 140 and Microsoft Edge 140. Chrome for Testing 140 passed the current Options and locale path. Chrome for Testing 138 and 139 failed the required trusted storage setup. Branded Chrome 158.0.8127.109 and Edge 159.0.4402.55 passed the current package checks. Edge 140 still needs a branded smoke run.

## Settings test controls checkpoint · 2026-12-15

The owner-approved Settings feature plan is implemented for Provider connection tests and page-local Translate/Undo shortcut settings. Settings schema v6 migrates v5 records with both new shortcuts unset. The Provider test uses a fixed synthetic request through the trusted worker and returns sanitized outcomes. Shortcuts are stored separately from browser-managed Commands and do not add website permissions.

| Area | Current state |
| --- | --- |
| Automated verification | 193 unit and 83 integration tests pass. TypeScript, lint, formatting and Chrome/Edge MV3 builds pass. Four targeted Settings E2E cases pass across Chrome and Edge Playwright targets. |
| Provider test | A controlled local service verified success, authentication failure, cancellation and no draft/context data in the request. No user API key was used for this work. |
| Page shortcuts | Both locales pass Settings capture, recognition, duplicate rejection and timeout feedback. |
| Packaged page route | TC-25 now passes in Chrome and Edge after the test waits for the injected document panel host. The route reaches the controlled Provider, verifies complete replacement and one-use Undo, preserves the draft during the request and records zero form submissions. |
| Discord and release | Previously recorded Discord live acceptance and release gates remain open. No store submission, public push or commit occurred. |

See [settings test controls](SETTINGS_TEST_CONTROLS_PLAN.md), [task board](TASK_BOARD.md), and [handoff](HANDOFF.md).

## Installed Edge Discord acceptance · 2026-12-15

The authenticated Edge 159 server-channel workflow passed for plain single-line drafts. The real DeepSeek run used synthetic draft text. The loopback tests covered scoped context, stream interruption and authentication failure. Native Windows Pinyin, both replacement modes, cancellation, Undo and continued editing passed. The existing Discord grant supplies the active tab URL. P7-04 is deferred and both manifests retain their permission sets.

P7-05 fixes live Settings status updates when Discord permission changes at the same configuration revision. The rebuilt package verified that behavior in an isolated Edge profile. Both browser builds are available under `.output/discord-edge-verified-2026-12-15/`. The original installation and its settings were preserved in the authenticated profile.

The later [candidate closeout](#candidate-closeout--2026-12-15) supersedes this checkpoint.

## Candidate closeout · 2026-12-15

Signed-in Chrome 158 and Edge 159 verified draft translation in the authorized Discord server channel. The Edge candidate recognized the owner's synthetic reply, preserved the original, and removed the quote from the next Preview after the reply was cancelled and the channel reloaded. Real DeepSeek requests used synthetic drafts with no chat context. The quote test used a local receiver. No message was sent. [Live evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15)

The candidate support floor is documented as Chrome 140 and Edge 140. Both branded 140 packages passed isolated Settings, restart and native Translate and Undo with a local synthetic editor. The final package folder is `.output/discord-0.0.1-verified-2026-12-15/`. It includes local install archives, checksums and synthetic screenshots. The test and compatibility records give authenticated site and accessibility coverage separately. [Compatibility](../quality/COMPATIBILITY.md) · [Release readiness](RELEASE_CHECKLIST.md)

Strict types, lint, formatting, 193 unit tests, 84 integration tests, 240 E2E cases, 34 targeted branded fixtures, both builds and the dependency audit passed. Raw build and local latency evidence are recorded. The local `main` and public repository still have no commits. Hosted CI, public release and browser-store submission remain outside local candidate delivery. Discord direct messages, threads and other dedicated sites remain deferred. [Test runs](../quality/TESTING.md#candidate-closeout-evidence--2026-12-15) · [Benchmark](../quality/BENCHMARK.md#development-candidate-baseline--2026-12-15)

## Selection translation and one-step invocation · 2026-12-15

The owner approved opening all ordinary text inputs and simple plaintext editors, keeping sensitive fields blocked, removing the first-invocation focus round trip, and adding an opt-in selection mode that also covers the Discord composer. Settings schema v7 adds a default-off `selectionTranslation` switch. The Chrome and Edge outputs were rebuilt for local testing; the earlier 0.0.1 review archives and their hashes do not include this follow-up and must be reissued before they are presented as current candidate evidence.

| Area | Current state |
| --- | --- |
| One-step Translate | A newly injected composition observer starts ready, so a typed draft can be translated on the first shortcut without refocusing. An observed composition still blocks and shows the retry hint. Windows Microsoft Pinyin reports an untrusted `compositionend`; the tracker now also accepts a trusted non-composing key release and a non-composing input as the commit signal. In the installed Edge live check, Ctrl+Shift+9 translated immediately after the IME commit and trusted key release without refocusing. The residual edge is a composition already active before the first observer attaches. |
| Native fields | Whole-field translation now accepts text, search, email, URL, telephone and textarea fields plus the existing standalone plaintext contenteditable shape. Sensitive/authentication/payment screening is unchanged. |
| Selection translation | When the new switch is on and a non-empty selection exists, only that substring is sent and replaced. Undo restores only the replaced range; selection mode omits context and works with Instant Replace and Preview. Supported in text/search/URL/telephone inputs, textareas, the standalone plaintext editor and the dedicated Discord composer. Email has no selection offsets so it remains whole-field only; complex rich editors, embedded frames and browser pages remain unsupported. |
| Verification | 193 unit, 84 integration and 262 Playwright E2E cases passed across the Chrome and Edge package targets. TypeScript, ESLint, Prettier, both MV3 builds and the workspace configuration passed with Node.js 24.24.0 and pnpm 12.29.0. An installed Edge 159 live recheck on the authenticated Discord server-channel composer translated the typed Chinese draft with Ctrl+Shift+9, showed the retry hint while composition was active, and translated after clearing composition plus a trusted non-composing key release (End) without refocusing; Undo restored the original draft. This is one diagnostic recheck, not the full branded acceptance matrix. |
| Source size | Post-follow-up physical-line scan: 138 handwritten TS/TSX/JS/CSS files; two >300 warnings — `tests/e2e/provider-and-shortcut-settings.spec.ts` (310 lines) and `src/runtime/universal-document.ts` (307 lines); no file >500 and no entrypoint >100. Split plan: extract selection/readiness helpers from `universal-document` and split the Provider/shortcut E2E suite; recorded in the task board. |
| Known limit | After same-origin `history.pushState`, Chromium reports the original document URL as `MessageSender.url`, so the existing exact-URL sender check refuses a new invitation. The navigation test aborts the in-flight task and preserves the draft; it does not claim translation works on the new visit. This is a pre-existing limitation exposed by one-step invocation. A mouse-only IME commit without a trusted non-composing key release may still show the retry hint; an additional key or click clears it. Untrusted `compositionend` is still not accepted. |
| Git | Still no commits, branches, tags or hosted CI. All files are untracked. |

See [the handoff](HANDOFF.md#selection-translation-and-one-step-invocation--2026-12-15), [task board](TASK_BOARD.md#selection-translation-and-one-step-invocation--2026-12-15) and [testing record](../quality/TESTING.md#selection-translation-and-one-step-invocation--2026-12-15).

## Selection hardening and experimental context · 2026-12-15

The owner directed this follow-up on 2026-12-15 and expanded it with a default-off experimental conversation-context setting plus a visible adapted-site list. The implementation and synthetic verification are complete; no new branded Chrome/Edge, live Discord or accessibility run was made for this follow-up. Plan and file-level scope: [EXPERIMENTAL_CONTEXT_AND_SELECTION_FIX_PLAN.md](EXPERIMENTAL_CONTEXT_AND_SELECTION_FIX_PLAN.md).

| Area | Current state |
| --- | --- |
| Selection safety | Selection translation now fails closed for a non-collapsed range that cannot be mapped: it shows localized selection guidance and sends no request. A changed range invalidates a waiting task or Preview confirmation. The selected span is still verified before any write; the caret lands after the replaced span in native text controls and the plaintext editor. The claim focus/revision is rechecked before selection or draft bytes are read. [Selection tests](../quality/TESTING.md#selection-hardening-and-experimental-context--2026-12-15) |
| Experimental context | Settings schema v8 adds `experimentalContextEnabled`, default false. v7 and older records migrate with it off and retain all prior settings. With the flag off (or a zero limit), the worker passes a zero context limit and the Discord binding reads no transcript; Preview reports draft-only egress. Explicit opt-in restores the bounded recent-message/quote context for non-selection Discord requests. Selection mode always omits context. |
| Settings UX | A Supported sites section lists Discord server channels with its mark. Conversation context has a visible Experimental badge, a default-off switch and disabled limit inputs until enabled. The style-only section is now `Style settings`; context limits live in the new section. `PageShortcutCapture` now ignores a delayed focus restoration after focus has moved to another group, fixing a real capture race exposed during this closeout. |
| Verification | Pinned Node 24.24.0 / pnpm 12.29.0: format, lint, strict typecheck, 194 unit, 84 integration and 276 Playwright E2E cases passed; Chrome and Edge builds and the high-severity dependency audit passed. The shortcut race fix was repeated five times before the full suite passed. Synthetic package verification only. |
| Source size | Physical scan: 142 handwritten TS/TSX/JS/CSS files under src/entrypoints/tests (146 including root configs); one >300 warning remains: `tests/e2e/provider-and-shortcut-settings.spec.ts` (312 lines). `src/runtime/universal-document.ts` is 299 lines after its result presentation moved to `src/runtime/universal-result-renderer.ts`. No file exceeds 500; the largest entrypoint is 33 lines. P7-06 remains open for the Provider/shortcut suite split. |
| Artifacts | `.output/chrome-mv3` and `.output/edge-mv3` were rebuilt for this follow-up. The `.output/discord-0.0.1-verified-2026-12-15/` folder, its ZIPs and its SHA-256 values remain the earlier review candidate and do not include these changes. No new archive was issued and no Git commit or push occurred. |
| Known limits | A composition already active before the first injected observer cannot be detected; a mouse-only IME commit without a trusted non-composing key release may still show the retry hint until another key or click. Same-origin `history.pushState` still leaves Chromium's sender URL at the original URL, so a new invitation after navigation remains refused. No new branded or live run validates the changed UI or selection paths yet. |
| Next | Run branded Chrome/Edge checks for selection off/on, unmappable and changed selections, caret placement, the new experimental switch, site icon/badge at 360 px and 200% zoom, and an actual Windows IME path; then reissue the review archives and hashes and close P7-09/P7-10. The broader release gates remain as listed above. |

## Settings prototype refactor · 2026-12-15

The owner approved and completed a UI-only refactor of Settings against the local `settings-polished.html` prototype (kept outside Git in `local-reference/settings-prototypes/`). The implementation record and full file-level plan are in [SETTINGS_UI_REFACTOR_PLAN.md](SETTINGS_UI_REFACTOR_PLAN.md).

| Area | Current state |
| --- | --- |
| Shell and navigation | The Settings shell matches the prototype: 60px sticky brand/GitHub header, sticky 190–216px sidebar, 760px-centred main column, desktop footer, and a sticky horizontal top navigation below 840px. Exactly five categories exist: Language & translation, Sites & permissions, Model service, Shortcuts, and Experiments. Active state, page `h1`, pending markers and the 0–4 category panels remain in sync. Nav icons and labels start at the prototype's left padding. |
| Content | Language & translation contains the target/mode/selection rows with dynamic notes, style tabs with local preview samples, custom-guidance byte validation and dirty Save/Discard, then Interface. Sites & permissions combines the Discord switch, Universal Mode and the dynamic protective note. Model service presents summary rows and uses a real management dialog for add/edit/confirm-remove, default selection, destination access and connection tests. Shortcuts presents keycaps plus the real page-shortcut dialog. Experiments contains the context switch, linked status/site link, bounded limits and Save/Discard. |
| State and error feedback | All five panels stay mounted while hidden. Unsaved style/context-limit drafts survive category, target-language and locale changes and show pending dots until saved or discarded. Successful saves show a toast; a real conflict keeps the draft and a retry succeeds. Context status follows actual Discord enablement, browser grant, context flag and saved limits; revoking the grant updates status and the site link remains safe. Permission denial stays inline and does not persist access. SetupGuidance is now a prototype `.status` strip shown only while setup is incomplete; each action switches category and focuses its target. |
| Dialog and a11y | Provider and page-shortcut management use native modal dialogs with labelled titles, an initial focus target, internal scroll, body scroll lock, Escape/backdrop close and explicit focus return. The mobile 390x480 modal is scrollable; six viewport sizes (2560×1440 through 390×844) have no horizontal overflow and keep the sticky chrome. |
| Isolation and compatibility | Only Options imports the six new `src/ui/settings/*.css` files. `extension.css` is untouched and Popup still uses it. No settings schema, runtime, permissions, manifest, Provider protocol or dependency was changed. The header uses a new 48px 1,579-byte copy of the prototype mark; the original large cut-out asset remains. `SupportedSites.tsx` remains in place but is no longer mounted. |
| Verification | Pinned Node 24.24.0 / pnpm 12.29.0: format, lint, strict typecheck passed; 194 unit, 84 integration and 288 Playwright E2E cases passed (144 per Chrome/Edge target, 1.8–2.1m); `build:chrome`, `build:edge` and the high-severity audit passed. Installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 loaded the packages via CDP and produced 32 clean screenshots under `.output/settings-review/branded/` for all five categories, both locales and all six sizes. Prototype/actual geometry was measured and matched (e.g. 1440 h1 x440.5 width760; sidebar 216). |
| Source size | 163 handwritten TS/TSX/JS/CSS files under src/entrypoints/tests; zero files above 300, zero above 500, no extension entrypoint above 100. P7-06 is closed by splitting the 312-line Provider/shortcut spec; CSS was split after Prettier expansion into six cohesive files (largest 281 lines). |
| Known limits | Browser permission prompts and a live Provider were not accepted during the screenshot pass. Denial is exercised with a mocked `permissions.request`; grant/revocation linked states use the packaged permission fixture; Provider access success uses the loopback permission fixture. Branded captures used screenshot-only extension copies with host permissions granted to reach the ready prototype state. No new archive, Git commit or push occurred. |
| Next | Accept/review this Settings refactor, then continue the existing release gates (branded/live matrix, accessibility and archive refresh) without redoing the UI. See [TESTING](../quality/TESTING.md#settings-prototype-refactor--2026-12-15). |

## Universal notice auto-dismiss · 2026-12-15

The owner asked for non-blocking translation notices to close automatically instead of always requiring Close. `src/ui/UniversalControls.tsx` now schedules the same close path after 6,000ms (`universalNoticeLifetimeMs`) for notice states: the post-apply `Draft translated.` bubble, general status guidance/errors, and the no-room Preview notice. A placed Preview and working state still wait for the user. Close remains usable for immediate dismissal; after the applied bubble disappears, the browser-level Undo command still restores the draft because field Undo state and the tab lease are untouched. Verified by a new packaged browser test: applied notice appears, disappears, field remains focused, then `undo-translation` restores the draft. Final suite: 194 unit, 84 integration and 290 Playwright E2E cases (145 per target, 2.1m). No runtime contract, permission or schema change.

## Repeated IME translation readiness · 2026-12-15

The owner reported that after the first successful translation, typing another draft with a Chinese IME and pressing Translate showed `请完成输入或重新聚焦此输入框，再触发翻译。` until they clicked outside and back. Root cause: Chromium/Windows reports the browser's real `compositionend` with `isTrusted === false`; the composition observer had only cleared its composing flag on trusted end/key/input events, so after the observer was attached on the first invocation, a later IME commit could stay stuck until focus transition.

`src/website-integration/universal/composition-readiness.ts` now clears composing on a targeted `compositionend` regardless of the event's trust flag. A trusted start/update is still required to enter composing, so a composition in progress still blocks with the existing hint; the trusted key-release fallback remains. No invocation, claim, focus, revision or Undo boundary changed.

Verification: new packaged E2E reproduces first translation → later untrusted IME commit without blur → blocked while composing → immediate second translation after end; it failed before the fix and passes now. Full suite: 194 unit, 84 integration and 292 Playwright cases (146 per Chrome/Edge target, 2.3m); format, lint, strict typecheck, both MV3 builds and audit. No live IME rerun was performed for this change; synthetic CDP compositionend (isTrusted false) matches the recorded Windows behavior. Limit: a page script dispatching a synthetic compositionend during real composition could clear the flag; explicit shortcut/claim and user-driven invocation still gate egress.

## Provider test latency · 2026-12-15

The owner asked for the Provider connection test to show latency. A successful `settings.provider-test.result` now includes `latencyMs`, a non-negative integer measured in the trusted worker around `provider.translate` for the existing fixed synthetic test request. The outcome schema requires it for `succeeded`; failed/cancelled outcomes do not show latency. `ProviderConnectionTest` displays `Latency: N ms` / `延迟 N ms` beside the localized success message; it clears on a new test, failure or cancel. No response content or credential is added; the value is not persisted.

Verification: unit service assertion checks the numeric field; Provider settings E2E asserts English and Chinese latency text after success, no latency after an authentication failure, and a fresh Chinese success after locale switch. Full gates: 194 unit, 84 integration, 292 Playwright E2E (146/target, 2.0m), format, lint, typecheck, both MV3 builds and audit. No live Provider or new branded screenshot run was required for this additive display change.

## Instagram direct messages and settings v9 · 2026-12-15

Owner request: add Instagram to the adapted sites and authorized operation of their signed-in Edge window for testing with no message sent. This is an explicit extension of the previous Discord-only candidate scope. The bounded, file-level plan is [INSTAGRAM_DM_ADAPTER_PLAN.md](INSTAGRAM_DM_ADAPTER_PLAN.md); the decision is [ADR-011](../architecture/ADR/0011-instagram-direct-message-adapter.md).

### Shipped behavior

- Supported Instagram surface: exact `https://www.instagram.com/direct/t/<numeric-thread-id>/` only. Inbox, requests, other paths/hosts and HTTP are rejected. Universal Mode remains independent and still excludes the rich Lexical contenteditable.
- Settings schema v9 adds default-off `instagramEnabled`; v1–v8 records migrate without changing Providers, credentials, context or shortcut choices. The Options view now carries `siteGrants: {discord, instagram}` instead of the old Discord-only grant field; Settings publishes/dedupes exact-host grant changes at the same revision. Enabling a site without its current grant is refused. Toggling Instagram changes the private configuration signature and invalidates old leases.
- Sites & permissions has a generic per-site access row plus an Instagram mark: `instagram-access`/`instagram-restore`; enabling requests only `https://www.instagram.com/*`. Copy is paired in English/Chinese. The site note is generalized for both enabled sites and the empty-state Chinese copy no longer assumes two entrances. Context settings remain Discord-only.
- Instagram adapter: `dm-surface.ts` binds exactly one visible `[data-pagelet=IGDComposerForCannes] [contenteditable=true][role=textbox][data-lexical-editor=true]` with a visible `IGDMessagesList` pagelet as thread witness and revalidates route/nodes/uniqueness; `dm-access.ts` validates one plain `<p><span data-lexical-text=true>` paragraph, reads the draft, holds a full selection and uses the existing shared EditorSession host-edit path with one canceled `beforeinput insertReplacementText` DataTransfer event, text+caret-at-end verification and refusal restore; `dm-draft.ts` wires shared EditorSession/DraftTransaction/DraftUndo. `universal-action.ts` dispatches Discord or Instagram surface, selection guard and draft binder by matched URL; page shortcuts, Commands, Preview, Instant Replace, two-minute lease and Undo are shared unchanged.
- Instagram v1 is single-line whole-draft and draft-only: every capture returns `context:{kind:'omitted'}` and never reads or scrolls the message list. Non-collapsed selection fails closed with the existing selection-unavailable guidance. No Send click, Enter dispatch, submit or message-list mutation is issued. The old same-tab pushState sender-URL limit remains and may require a reload after switching threads.

### Files and removal

New: `src/dedicated-sites.ts`, `src/runtime/site-access.ts`, `src/website-integration/instagram/{dm-surface,dm-access,dm-draft}.ts`, `src/ui/SiteAccess.tsx`, `tests/unit/dedicated-sites.test.ts`, `tests/integration/site-grant-settings.test.ts`, `tests/e2e/instagram-dm.spec.ts`, `tests/fixtures/instagram-dm/{index.html,fixture.ts}`. Removed: `src/runtime/discord-access.ts`, `src/ui/DiscordAccess.tsx` (replaced). `SupportedSites.tsx` remains unmounted legacy. Source scan: 171 TS/TSX/JS/CSS files, 23,060 lines, 0 files >300, 0 >500, no entrypoint >100; two files exactly at 300. `settings-runtime.test.ts` was split (new grant test moved to `site-grant-settings.test.ts`) to stay under the threshold.

### Verification

`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (199 unit, 16 files), `pnpm test:integration` (85, 12 files), `pnpm exec playwright test --workers=2` (302 passed, 151 per Chrome/Edge target, 2.0m), `pnpm build:chrome`, `pnpm build:edge` and `pnpm audit --audit-level=high` passed. New E2E covers both replacement modes, context `[]` with experimental context on and no transcript sentinel, Undo, zero Send/Enter/submit counts, ungranted/disabled gating, Instagram permission request/denial and grant/revoke Settings copy.

Live Edge 159.0.4402.55 acceptance after reloading final `.output/edge-mv3`: enabled Instagram from Sites & permissions, allowed only `https://www.instagram.com/*`, and observed the draft-only description. In the owner's signed-in 1:1 DM with the composer focused, Ctrl+Shift+9 replaced the unsent draft with an English translation and showed `草稿已翻译。`; Ctrl+Shift+8 restored the original Chinese text and showed `已恢复原稿。`; the message list was unchanged and no Send/Enter was issued. Scope limits: one live 1:1 Edge thread only; no live Chrome; group-thread/reply-composer and same-tab thread switch not live-verified; no Instagram context capture or selection translation; single-paragraph drafts only. No manifest change, dependency, telemetry, history or auto-send. Release listing/checklist docs still describe the pre-Instagram candidate and need updating before any release submission.

## Live translation style check · 2026-12-15

The owner asked to verify built-in and custom styles live through the Instagram DM UI. Using the final Edge build, two synthetic drafts (a casual request and a neutral meeting/budget question), target English, Instant Replace and no selection, each of six built-ins plus a pirate-captain custom instruction was saved, selected, translated, read and undone. The custom instruction unmistakably changed the output. Built-in effects were weak and inconsistent: Natural/Friendly/Playful were identical on draft A; Casual and Professional were identical on both drafts; draft B Playful equalled Casual and Literal mostly matched Natural. The style save route is working (custom proves the pipeline); current built-in instruction wording does not reliably differentiate output on the live model. No prompt/style code changed. Original draft and Natural style restored; the test custom guidance remains stored/inactive. See [TESTING](../quality/TESTING.md#live-translation-style-check--2026-12-15) and `.output/instagram-style-review/results.json`. Follow-up P7-19 is in REVIEW pending owner decision to strengthen built-in instructions.

## Strengthened translation styles · 2026-12-15

After the live style check showed weak built-in distinction, the owner approved optimizing the prompts. `styles.ts` now uses stronger, directive instructions for all six built-ins and a stronger custom-guidance rule; `prompt-composer.ts` adds a `Requested style — <name>:` block and a mandatory-style requirement; `stylePromptVersion` bumped to 2. The unit prompt tests were updated to the new phrases and version.

Live retest on the same Edge Instagram DM after rebuilding/reloading `.output/edge-mv3`: two drafts × six built-ins plus custom were run through the real UI and Provider. All six built-ins now produce visibly distinct outputs on both drafts (casual uses contractions/‘wanna’, friendly uses warm phrases, playful adds a joke/emoji, professional uses full formal wording, literal preserves source order, natural is neutral) and pirate custom guidance still works. No messages sent; original draft and Natural restored. This is a single live sample per style/draft on one Edge 1:1 thread, not a guarantee across all models/drafts. Evidence is in [TESTING](../quality/TESTING.md#strengthened-translation-styles--2026-12-15) and `.output/instagram-style-review/results-v2.json`; P7-19 is DONE.

## GitHub publication and CI · 2026-12-16

The public repository [magicapple123/chatdraft-translator](https://github.com/magicapple123/chatdraft-translator) now has `main` with initial commit `271334e9dcdd9975e0af87cd8e3eb0d5423c3932` (286 files, 36,104 insertions). README pair rewritten with CI/license badges, current Discord and Instagram direct-message scope, privacy, setup, development checks and document links. CI (`Verify extension`) now has pnpm caching, pinned Node/pnpm, source-size gate (`scripts/check-file-sizes.mjs`), 30-minute timeout, failure-only Playwright diagnostics, and pinned actions; GitHub content adds CODEOWNERS, issue-template security/config links, Instagram issue options and GitHub-Actions-only Dependabot. Initial description and 12 topics, secret scanning and push protection are enabled; the About metadata was later refreshed (see below). First main run [49586589618](https://github.com/magicapple123/chatdraft-translator/actions/runs/49586589618) passed in 3m30s. Dependabot's initial @types/node 26 PR was closed (Node 24 pin) and npm Dependabot was narrowed to actions-only. No release, tag, npm package, store submission or website was published. Local installers/build output remain ignored; real thread ID and owner draft text were sanitized from public files. See [GITHUB_PUBLICATION.md](GITHUB_PUBLICATION.md).

### Prototype cleanup · 2026-12-16

Owner review confirmed the eight root-level `settings-*.html` files are local design references, not part of the shipped product. They were moved to `local-reference/settings-prototypes/` (ignored by Git, with a local README) and deleted from tracked `main`; documentation now refers to them as local-only instead of linking to a repository file. Audit of the remaining GitHub tree found no build outputs, dependencies, test artifacts, installers, logs, screenshots or other local-only references. Remaining brand assets are all referenced by the README, Settings header, docs or extension icons; four stale `public/icon/` duplicates were also identified as superseded by the `assets/brand/extension/icon/` publicDir and moved to `local-reference/legacy-public-icons/`. The earlier commits still contain the prototype blobs until a separately authorized history rewrite.

### README site icons and About refresh · 2026-12-16

The README pair now shows Discord and Instagram SVG icons in the Supported sites table (assets/sites/discord.svg and assets/sites/instagram.svg; source/trademark notes in assets/sites/README.md), with the scope limits still explicit. The GitHub About description is now generic and discovery-oriented: "Open-source AI translation browser extension for Chrome and Edge. Translate chat drafts in place with your own OpenAI-compatible provider — private, fast, no auto-send." The site-specific topics discord and instagram were removed; 20 broader translation/discovery topics are set. No site names remain in About.

## Release 0.1.0 and Edge submission · 2026-12-16

- Version 0.1.0: `package.json` and the built Edge/Chrome manifests both read `0.1.0`; manifest description is now the descriptive short line "AI draft translation in your chat composer. Use your own OpenAI-compatible provider, preview, replace, undo — you always send."
- Final ZIPs: `.output/release-0.1.0/chatdraft-translator-0.1.0-edge.zip` and `...-chrome.zip`, each 309,165 bytes. Edge SHA-256 `bb24b3c59a059b006dda4b713c576800d89832d0d96569ea5a7f95821195837b`; Chrome SHA-256 `1ee84dfb3596450c54aefdbe7aefdd69a888fef35d47a08746f1fa80f2c6d1dc`. Both contain manifest at root plus `LICENSE` and `THIRD_PARTY_NOTICES.md`. Checksums: [SHA256SUMS_0.1.0.txt](../release/SHA256SUMS_0.1.0.txt).
- Microsoft Edge Add-ons submission entered on 2026-12-16 (Asia/Shanghai) and accepted by Partner Center; Extension status is **In review**. Store ID `0RDCKDT841TD`; CRX ID `phlakhfebbbpabdefcpgeabmpfnbdeej`; Product ID `8ee69f3d-9d4a-4eb3-bcd2-4cf25fedc1a4`. Official expectation: feedback within 7 business days. Full fields and assets are in [EDGE_SUBMISSION_0.1.0.md](../release/EDGE_SUBMISSION_0.1.0.md) and [STORE_LISTING_0.1.0.md](../release/STORE_LISTING_0.1.0.md).
- Partner Center steps completed: Package validation (v0.1.0; languages in package blank; permissions storage, activeTab, scripting), Availability (Public, 241/241 markets and future markets), Properties (Productivity, GitHub website, support email 1540796514@qq.com, not mature), Privacy (single purpose, permission justifications, remote code No, data usage: Authentication information + Personal communications + Website content, all certifications, privacy policy URL), Store listing (3,005-character description, 7 search terms, logo, 3 screenshots, small and large tiles), and Notes for certification (temporary DeepSeek-compatible reviewer key only in the private Partner Center field, not in Git).
- Public privacy policy: https://magicapple123.github.io/chatdraft-translator/privacy-policy/ — GitHub Pages enabled from main `/docs`; `docs/privacy-policy.md` is the canonical updated bilingual policy, and `docs/index.md` is the landing page. Support contact: 1540796514@qq.com. The old privacy/store/release drafts are marked superseded.
- README pair now labels release 0.1.0, links the GitHub Release and public privacy policy, and names the Edge review status. [RELEASE_NOTES_0.1.0.md](../release/RELEASE_NOTES_0.1.0.md) and the rewritten [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) record artifacts, install steps and limits.
- GitHub Release v0.1.0 is published from the tagged commit with both ZIPs and `SHA256SUMS_0.1.0.txt`. CI passed for the 0.1.0 code commit (run 49602003623) and continues on main.
- Follow-up: wait for Edge certification; if approved add the public store URL to README/About/release notes. If changes requested, address and submit a new package version. Rotate the temporary reviewer API key after review. Chrome Web Store was not submitted. No message was sent in any live check.

## Instagram conversation context · 2026-12-16

Owner request: Instagram direct messages should also support reading conversation context. Implemented on local branch `feature/instagram-context`; not merged to `main` so the submitted 0.1.0 package and its live privacy policy remain consistent during Edge review. No version bump, tag, release or store update was issued for this branch.

- New `src/website-integration/instagram/dm-context.ts`: shared ConversationResolver scoped to the current visit and `IGDMessagesList`. It enumerates visible `[role="article"][aria-roledescription="message" i]` articles in current DOM order, assigns capture-local IDs, `role: unknown`, and no quote. `dm-draft.ts` now calls `captureConversation` with the existing `action.contextMessageLimit`; `universal-action.ts` passes that limit to the Instagram binder. Same flag, message/token limits, Preview and draft-only fallback as Discord.
- Enabled via the existing default-off experimental context setting; no new manifest permission, settings schema, dependency, storage, telemetry or network destination. With the switch off or a limit at zero, capture returns omitted before enumerating messages. No scroll/older-history loading; media-only, hidden, non-message and outside-list content is excluded; no quoted-reply resolution and no selection context.
- Live DOM evidence: the owner-authorized Edge 159 Instagram DM page saved to ignored `.output/instagram-live-dom.html` had 1 IGDMessagesList and 9 mounted message articles; a message article was 37 ancestors below html. `src/website-integration/context/message-text.ts` raised its bounded ancestor walk from 32 to 64 (still fail-closed). An offline resolver probe against that saved DOM yielded all 9 candidates, 8 text bodies and skipped the one media-only article; no egress, no message text recorded in docs.
- UI/copy: `context-status.ts`, `ContextSettings`, `SitesSettings` and `Options` now count either enabled+granted site; context status reflects Instagram, both-off/both-enabled-ungranted states, and the help link focuses the relevant site. Paired i18n copy updated; Sites descriptions now reflect shared context status. README pair states this is branch work, outside the 0.1.0 review package. Public `docs/privacy-policy.md` was updated on this branch only; it has not been merged/deployed.
- Verification: 203 unit / 17 files, 85 integration / 12 files, 306 E2E (Chrome + Edge, 2.2m), format, lint, typecheck, check:sizes (173 files, 23,288 lines, 0 >300), both builds and audit pass. See [TESTING](../quality/TESTING.md#instagram-conversation-context--2026-12-16) and [INSTAGRAM_CONTEXT_PLAN.md](INSTAGRAM_CONTEXT_PLAN.md).
- Next gate: after the 0.1.0 Microsoft Edge review outcome, decide whether to merge this branch as a new version (likely 0.2.0), deploy the updated privacy policy, refresh the store listing/screenshots and release artifacts, then submit. Do not submit while 0.1.0 is under review. No live context-bearing request was sent to a real Provider; live DOM was inspected offline only.

## Cloud acceptance and executable agent context · 2026-12-16

Owner request: use GitHub-hosted CI to verify supported usage scenarios and all current user-visible behavior, then audit agent-facing prose and replace enforceable text with code, types, lints and tests. Work is on local branch `feature/cloud-acceptance-agent-audit` (from `feature/instagram-context` at 5ab82aa); it is not merged. The 0.1.0 package, tag, GitHub Release, Edge submission and live privacy policy remain unchanged.

- **Cloud installed acceptance.** `.github/workflows/ci.yml` now has `verify` (all static gates, unit/integration, both builds, bundled-Chromium 310 E2E with JSON scenario report) and `branded-installed` (builds WZIP archives, extracts them, installs Google Chrome and Microsoft Edge, runs the full 310 E2E from the extracted packages). Fixtures select real brand channels in `CHATDRAFT_TEST_BRANDED=1` mode and install through CDP `Extensions.loadUnpacked`; `CHATDRAFT_TEST_EXTENSION_ROOT` points at the extracted archives. Added `tests/e2e/install-smoke.spec.ts` for boot, manifest version, popup -> Settings, and closed the visible gaps for auth-failure status with draft preservation, too-long draft guidance, and Instagram selection fail-closed. `tests/scenario-manifest.json` accounts for all 155 E2E titles in 25 capability scenarios, all 19 FR IDs and NFR-001–003 (NFR-004 is explicitly non-scenario); `scripts/verify-scenario-results.ts` proves per-project pass and records browser product annotations.
- **Executable agent context.** Baseline audit: mandatory start reading was 303,856 B / 65,654 `cl100k_base` tokens (24-file literal route 542,797 B / 113,267 tokens); 78 Markdown files totalled 1,081,071 B / 227,236 tokens. Now `AGENTS.md` is 3,773 B and always-loaded context is 3,773 B + 2,390 B generated = 6,163 B / 1,365 tokens (−97.9%). Added `docs/agent/context-map.json`, `docs/agent/CONTEXT.md`, `docs/development/RELEASE_STATUS.json`, generated `pnpm agent:context`, `scripts/agent-gates.ts`, `scripts/verify-agent.ts`, `scripts/check-agent-contract.ts`, AST `scripts/check-import-boundaries.ts`, `scripts/check-doc-links.ts`, source-size tests including scripts, scenario integrity tests, ESLint console/suppression guards, [ADR-012](../architecture/ADR/0012-executable-agent-contract.md) and [AGENT_CONTEXT_AUDIT.md](AGENT_CONTEXT_AUDIT.md).
- **Local verification.** Format, lint, typecheck, check:sizes (191 files, 26,023 lines, 0 >300, 0 entrypoint >100), check:imports, check:docs (82 files, 911 links, 283 anchors), check:agent, 234 unit (23 files), 85 integration (12 files), 310 Chromium E2E (2.3m) and both builds pass; 310 real Chrome 159 + Edge 159 E2E pass from zip-extracted packages; the dependency audit reports no known vulnerabilities. `verify:scenarios` reports 25/25 scenarios and 310/310 executions in both projects.
- **Hosted evidence.** Hosted CI run [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086) passed both jobs on commit f27bb47: `verify` 3m42s and `branded-installed` 3m03s; both scenario artifacts report 25/25 and 310/310. See [HANDOFF](HANDOFF.md#cloud-acceptance-and-executable-agent-context--2026-12-16) for the transient first-attempt note and limits. Cloud tests remain synthetic: fixture sites and a loopback Provider replace live accounts/sites/Providers; native permission prompts and real Commands keystrokes remain manual gates.

- **Next.** After the 0.1.0 Edge review outcome, decide whether to merge these branches as a new version (likely 0.2.0), deploy the updated privacy policy and refresh the listing/artifacts before submission. Do not submit while 0.1.0 is under review.

## Automation-sync owner rule · 2026-12-16

Owner direction: future AI-led development and updates must keep the acceptance automation and agent-context gates in step with product changes, never let them lag. Recorded in `AGENTS.md` as a standing owner rule; the concrete change map is in [CONTEXT.md](../agent/CONTEXT.md#automation-stays-current); the contributor guide and PR template carry the same expectation. No production behavior, permission, version, tag, release, submission or live privacy policy changed; still unmerged.

- **Mechanical guards.** `pnpm check:agent` now requires each registered gate in its declared CI job (`verify` or `branded-installed`), every `check:*` package script in `scripts/agent-gates.ts`, and `node scripts/verify-scenario-results.ts` in both E2E jobs. Three new deliberate-drift unit tests prove these failures. The scenario-manifest exact-title and PRD-coverage checks remain.
- **Post-rule context.** `AGENTS.md` 4,213 B + generated 2,390 B = 6,603 B / 1,467 `cl100k_base` tokens (−97.77% from 303,856 B / 65,654; 24-doc route 113,267 → 1,467, −98.70%); 82 docs classified; budget 11,000 B. Details: [AGENT_CONTEXT_AUDIT.md](AGENT_CONTEXT_AUDIT.md).
- **Verification.** 237 unit / 24 files (3 new), 85 integration / 12 files, 310 Chromium E2E, both builds, static gates (191 files, 26,114 lines; 0 >300; 0 entrypoint >100) and audit pass; 310 real Chrome+Edge E2E from extracted ZIPs pass. Hosted CI run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) passed both jobs on commit 1d71f77, with 25/25 scenarios and 310/310 executions in each artifact (Chrome 160.0.8195.19 harness; installed Chrome 159.0.8154.58 / Edge 159.0.4402.55).
- **Limit.** Structural guards catch wiring drift, not whether new behavior gained a meaningful assertion; that remains review judgment. Cloud evidence remains fixture pages + loopback Provider.

## Issue batch Q-01–Q-09 · 2026-12-17

Owner-confirmed batch implemented on `feature/cloud-acceptance-agent-audit` without touching the frozen 0.1.0 package, tag, GitHub Release, store submission or live privacy policy. Settings schema v10 is the single merged migration (named custom styles, removal of inline guidance and page shortcuts). Universal Mode now defaults on for new installs while explicit stored false and legacy v1 missing values remain off. The Options and Popup UI, Provider cards/icons/model discovery, browser-shortcut-only shortcuts page with inline 3-second recognition test, shared 24×24 site marks and neutral context copy, root-host overlay isolation for Instagram-like clipped hosts, and 39-language device-language style samples are implemented with matching tests and docs.

- **Verification.** `pnpm verify:agent` passes: 28 unit files / 290 tests, 13 integration files / 81 tests, 160 E2E tests per browser project (320 total), builds, static gates and docs/agent checks. Real DeepSeek `/models` (200) returned `deepseek-flash` and `deepseek-v4-pro`; a real DeepSeek chat completion returned a Chinese translation; Edge rendered the DeepSeek host icon on a saved real-endpoint card. Evidence and limits are recorded under `.workbuddy/handoff/evidence/` and `.workbuddy/handoff/FINAL_REPORT.md`.
- **Limits.** The interactive RDP desktop was locked (`SSL_ERR_ACCOUNT_LOCKED_OUT`), so GUI-only checks — logged-in Discord/Instagram live pages, native host permission prompts, real Edge `edge://` shortcut opening and physical keystrokes — are recorded as manual follow-ups rather than claimed as automated evidence. `docs/security/PRIVACY.md` notes the live online privacy policy must be updated before the next version's store submission.

## Audit rework and live re-verification · 2026-12-17

An independent audit of the batch commit found and fixed four acceptance gaps: Popup built-in style Save style / Undo changes (Q-01), model-list fetch cancellation on dialog close (Q-03), first-wave icon coverage for Groq/SiliconFlow/Zhipu/Tencent Hunyuan (Q-03) and the Options custom-style helper note (Q-02/Q-09). API/interaction/PRD docs were realigned, and Popup style controls were split into `PopupStyleSection.tsx` to stay within the 300-line gate.

- **Live evidence added (installed Edge profile, logged-in real sites, real DeepSeek API):** Discord and Instagram synthetic drafts were translated by the physical `Ctrl+Shift+9` shortcut and restored with `Ctrl+Shift+8`, with the overlay panel visible on both sites (Instagram hidden-panel fix confirmed); physical shortcut recognition succeeded in Options; real `/models` dropdown showed `deepseek-flash` and `deepseek-v4-pro`; Popup live Save/Discard was checked. Drafts were cleared, no messages were sent and no settings/Provider were saved. Detailed evidence: `.workbuddy/handoff/evidence/live-audit/` and `.workbuddy/handoff/AUDIT_REPORT.md`.
- **Verification.** Final `pnpm verify:agent` passed: 294 unit tests (28 files), 81 integration (13 files), 320 E2E (160 per project), format, lint, typecheck, sizes, imports, docs links, agent contract and both builds. Native optional-host permission prompt for a brand-new origin remains a manual check because the saved DeepSeek origin was already granted.

## Context reference notice follow-up · 2026-12-17

- **Behavior:** after a verified replacement (Instant Replace or confirmed Preview), the applied overlay shows a muted second line `Chat context referenced ({count} messages).` / `已参考聊天上下文（{count} 条消息）。` only when the context setting was enabled and the effective prompt contained at least one context message (quote included). It stays hidden for context off, Universal Mode, selection translation, empty/unavailable context or budget-filtered context.
- **Contracts:** `translationProtocolVersion` is 2; the strict `instant-replace` complete terminal carries `contextCount` 0–50. `EditorTask` returns applied `contextCount` for both paths. No permission, storage, retention or Provider destination change.
- **Verification:** 295 unit / 28 files, 81 integration / 13 files, 322 fixture E2E (Chrome + Edge, `--workers=2`), all static gates and both builds passed. Local `pnpm verify:agent` default-parallel E2E step hit Windows Edge startup timeouts on unrelated settings specs; reruns passed individually and with the CI worker count.
- **Limits:** fixture E2E evidence only for the notice; no live-site screenshot. Frozen 0.1.0 package, tag, Release, store submission and live privacy policy remain untouched.

## Reply suggestions · 2026-12-17

Owner-requested experimental feature (FR-021) on `feature/cloud-acceptance-agent-audit`: dedicated Discord server-channel and Instagram DM composers can turn an unsent draft into a reply request and generate suggestions from the current context, target language and style. The 0.1.0 package, tag, GitHub Release, Edge submission and live privacy policy remain untouched; no push or tag was made.

| Area | Current state |
| --- | --- |
| Settings and shortcut | Settings schema v11 adds `replySuggestionsEnabled` (default false) and `replySuggestionMode` (`choose-candidates` default, `direct-replace` alternative); v1–v10 records migrate with reply suggestions off. A new `suggest-reply` browser command defaults to `Ctrl+Shift+7` (`Suggest a reply`) and appears as the third row in Shortcuts and the setup guidance. The Options Experiments tab shows a localized Reply suggestions group whose switch stays disabled until conversation context is enabled with positive message/token limits and an enabled, authorized Discord or Instagram site; its generic description shows the shared muted Supported sites row with Discord and Instagram marks, matching Conversation context. |
| Engine and contracts | Translation protocol v3 requires `operation` (`translate` or `suggest-reply`), `request` and optional `previousSuggestion` on `translation.start`; suggestion terminals are `suggestion-direct` (one non-empty reply) and `suggestion-candidates` (exactly three distinct candidates); missing context fails with `NO_CONTEXT` before Provider egress. Prompt composition sends only the request, the active bounded context window, target language, current style guidance and, only for rephrase, the previous suggestion. `universal.suggest` and the shared runner carry the suggestion task; no message is ever sent and nothing suggestion-related is persisted. |
| Behavior | `choose-candidates` shows a three-option panel and changes the draft only after the user picks one (Cancel keeps the request). `direct-replace` replaces the request with the generated reply; pressing the command again on the unchanged suggestion rephrases it with the previous suggestion attached. Any edit, stale task, cancellation, malformed reply or gate failure preserves the draft. Undo keeps the single verified replacement rule, including restoring the previous suggestion after a rephrase. |
| Verification | `pnpm verify:agent` exit 0: format, lint, typecheck, sizes, imports, docs, agent contract, 334 unit tests (32 files), 88 integration tests (14 files), both builds and 346 packaged fixture E2E cases (173 per Chrome/Edge target). `pnpm verify:scenarios` reports 29/29 scenarios and 346/346 executions (173 selectors). See [TESTING](../quality/TESTING.md#reply-suggestions--2026-12-17) and `.workbuddy/handoff/evidence/reply-suggestions/verify-agent.log`. |
| Live evidence | Rebuilt `.output/edge-mv3` reloaded in installed Microsoft Edge 159.0.4402.55 with signed-in Discord and Instagram and the saved DeepSeek `deepseek-flash` Provider. Live checks covered zh-CN/en-US Options states and persistence, Discord candidate pick/replace/Undo (`Ctrl+Shift+7`/`Ctrl+Shift+8`), Discord direct replace and rephrase, Instagram DM candidate pick/replace/Undo, context-off and reply-off gate hints, and restoration of all original settings with empty composers and unchanged message counts. Evidence is untracked in `.workbuddy/handoff/evidence/reply-suggestions/` with `NOTES.md` and `ACCEPTANCE.md`; request-body assertions and failure/race gates remain fixture E2E. |
| Limits | Live evidence is one Discord server channel and one Instagram 1:1 thread with synthetic request drafts (no message content recorded in tracked docs). Universal Mode, ordinary pages and other dedicated sites are not eligible; reply suggestions use the entire focused composer text and ignore any active text selection or selection-translation setting. Chrome live, IME, zoom, screen-reader and release-artifact packaging were not repeated. The live privacy policy and store listing must be refreshed before any future submission that includes this feature. |
| Files | Plan and verification log: [REPLY_SUGGESTIONS_PLAN.md](REPLY_SUGGESTIONS_PLAN.md). Final report: `.workbuddy/handoff/REPLY_SUGGESTIONS_FINAL_REPORT.md` (untracked). |

## Docs-sync checkpoint · 2026-12-18

Branch `feature/cloud-acceptance-agent-audit`, HEAD `ccdd1ee`. This checkpoint records the documentation sync for the owner-approved 2026-12-18 issue batch (Q-01 through Q-09); the 0.1.0 package, tag, GitHub Release, Edge submission and live privacy policy remain frozen.

| Area | Current state |
| --- | --- |
| Emoji finder | Experimental, default off. `find-emoji` command (default `Ctrl+Shift+6`), companion 😊 button, description-only Provider request, strict parser, up to six candidates, caret insertion through verified write and one-use Undo. Unit `emoji-finder-*`; E2E `emoji-finder.spec.ts`; scenario `emoji-finder` registered. |
| Ten-site registry | Dedicated routes Discord, Instagram, Telegram, X, Reddit, TikTok, Facebook, WhatsApp Web, YouTube, Threads. Settings rows, site marks and context supported-sites icon row landed; eight new adapters are in progress and fail closed until each adapter and its fixtures land. |
| Approved companion origins | Reddit `chat.reddit.com`, Facebook `messenger.com`, Threads `threads.com`, granted together with the primary origin per site in one gesture. Manifest optional host pattern unchanged. |
| Contracts and ADRs | Protocol v4 admits `find-emoji`. New ADR-013 (adapter registry), ADR-014 (emoji finder protocol/data boundary). PRD adds FR-022 through FR-031. |
| Verification boundary | New-site real-site live verification pending. WhatsApp Web, TikTok and Facebook are fixture-only until accounts exist; fixture evidence must not be cited as live verification. |
| Open work | Per-site adapters, their fixture/E2E and live acceptance, scenario-manifest requirement mapping for FR-022…FR-031, and the next-version privacy/listing refresh. |


## Instagram comment live-DOM adaptation · 2026-12-19

Instagram comment discovery now also accepts the live post textarea (添加评论...) and the Reels dialog input; native fields use textareaAccess/textInputAccess with selectedTextAccess for selection. New E2E spec `tests/e2e/instagram-comments-field.spec.ts`. Detail: [INSTAGRAM_COMMENT_LIVE_FIELD_PLAN.md](INSTAGRAM_COMMENT_LIVE_FIELD_PLAN.md).

