# Changelog

## Experimental reply suggestions · 2026-12-17

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Reply suggestions (FR-021): experimental, default-off `Reply suggestions` group in Experiments with immediate-save toggle and `Show 3 suggestions` / `Replace the draft directly` presentation; new browser command `suggest-reply` (default `Ctrl+Shift+7`) listed read-only in Shortcuts with the existing test control; schema v11 with lazy v10→v11 migration. | Users can ask for reply ideas from Discord/Instagram conversation context without leaving the composer; settings stay explicit and backward compatible. | FR-021, FR-021 settings UI; PRD, API contracts, TDD | Owner-requested execution prompt 2026-12-17 |
| Suggestion engine and protocol v3: dedicated prompt/parse with target language, style as default tone, untrusted-data rules, strict three-candidate or one-direct-reply output; `translation.start` `operation`/`request`/`previousSuggestion`; `suggestion-direct`/`suggestion-candidates` terminals; `NO_CONTEXT` failure; `universal.suggest`; editor task candidate pick and verified commit with one-use Undo. | Reuse translation trust boundary, single-flight tasks, verified writes and Undo while keeping the draft intact until a pick or direct replacement. | FR-021, FR-006, FR-008–FR-010, FR-012; API contracts v3, TDD | Owner-requested 2026-12-17 |
| Overlay suggestion panel: working status with Cancel, three real suggestion buttons plus Cancel/Escape, inserted notice with Undo/Close, localized status/error/timeout/stale/empty/off messages; rephrase only for an unchanged direct replacement, cleared on trusted edit, undo or conversation change; dedicated Discord/Instagram visit identity made stable per document route. | Deliver the in-composer experience without sending anything and make rephrase work across repeated shortcut presses. | FR-021, FR-010, NFR-002; INTERACTION_SPEC, UI_GUIDELINES, PRIVACY | Owner-requested 2026-12-17 |
| Tests and docs: 4 new unit suites, new settings integration suite and popup rejection cases, 3 new packaged fixture E2E specs (settings, Discord/Instagram happy paths, refusals/failures), scenario manifest 29 scenarios / 173 selectors, PRD FR-021, README pair, API/TDD/interaction/UI/privacy/testing records. | Keep automation, contracts and evidence current with the behavior change. | NFR-003; TESTING, scenario manifest | Owner-requested 2026-12-17 |
| Reply suggestions supported-sites row: shared `SiteSupport` label plus Discord/Instagram `SiteMark` icons replaces site names in the reply-suggestions description, matching Conversation context; E2E asserts the accessible row and icon titles in en-US and zh-CN. | Keep supported-site presentation consistent across experimental settings and keep generic copy free of hardcoded site names. | FR-021; INTERACTION_SPEC, UI_GUIDELINES, TESTING | Owner-requested 2026-12-17 |

| Verification | Unit, integration, packaged fixture E2E on Chrome and Edge targets, static gates, both builds and live Edge checks are recorded in `docs/quality/TESTING.md` and `.workbuddy/handoff/REPLY_SUGGESTIONS_FINAL_REPORT.md`; 0.1.0 release artifacts, tag, live privacy policy and store listing unchanged. | NFR-003 | Local evidence; next-version release actions require owner decision. |

## Issue batch Q-01 – Q-09 · 2026-12-17

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Popup quick settings (Q-01): 360px read/write surface for target language, style and default Provider selection with read-only access state; routes to Options `#providers` and `#custom-style`; Popup write allowlist and redacted view in settings worker. | Let users configure common choices without opening Settings while keeping API keys, guidance and permissions in Options. | FR-013, FR-016; ADR-006, API contracts, PRIVACY | Approved 2026-12-17 |
| Named custom styles (Q-02): schema v10 with up to 20 named styles, lazy migration of legacy guidance, Options list/dialog CRUD, atomic fallback to Natural, Popup select without guidance. | Multiple reusable named styles with lossless migration and no prompt-name leakage. | FR-005; settings schema v10, API contracts, PRD | Approved 2026-12-17 |
| Provider page and model discovery (Q-03): redesigned cards, badge-only default, placeholders, host-based inline brand icons with notices, Options-only `settings.model-list.*` fetch with exact-origin permission and temporary-permission cleanup. | Denser multi-Provider management, brand recognition and controlled model discovery without new permission declarations. | FR-007, FR-020; ADR-004/ADR-008 notes, PRIVACY, THIRD_PARTY_NOTICES | Approved 2026-12-17 |
| Browser shortcut settings and page-local removal (Q-04): removed page-local shortcuts, prefs and runtime wiring; read-only browser Commands rows, browser detection, open/copy entry points and three-second inline test with Options-only test port. | Remove overlapping second shortcut system and provide reliable browser-settings guidance and recognition testing. | FR-011, FR-017 superseded, TC-24/TC-25; schema v10 migration | Approved 2026-12-17 |
| Context copy and unified site marks (Q-05/Q-06): generic context description, labeled supported-sites icon row, shared 24px SiteMark in Sites & permissions and Context settings. | Remove hardcoded site names from explanatory copy and unify site icon treatment. | FR-006 UI copy; INTERACTION_SPEC, UI_GUIDELINES | Approved 2026-12-17 |
| Universal Mode new default (Q-07): new profiles default on, explicit saved values and v1 missing-field fallback (off) preserved; runtime unchanged. | New users can invoke Universal Mode immediately; next release must refresh live privacy/store text. | FR-015; ADR-0010 addendum, PRIVACY | Approved 2026-12-17 |
| Universal overlay isolation and Instagram hidden-panel fix (Q-08): host mounted on `document.documentElement` with `!important` isolation, opaque isolated panel, translate-only entry, focus ownership preserved. | Panels must never be translucent, clipped or hidden by host ancestors, including Instagram DMs. | NFR-001/FR-009 UI overlay; INTERACTION_SPEC, TDD | Approved 2026-12-17 |
| Device-language style samples (Q-09): shared 39-language list, device-language source sentence resolution and safe fallback, `lang`/`dir="auto"`, same-language note in Options and Popup. | Source samples match the user's device language and RTL text renders correctly. | FR-005; TDD, PRD, UI_GUIDELINES | Approved 2026-12-17 |
| Audit rework after independent review: Popup restores pending style selection with Save style / Undo changes (custom styles still save on selection); Options custom-style helper note restored; model-list fetch aborts on dialog close; provider icons add Groq, SiliconFlow, Zhipu/BigModel and Tencent Hunyuan with host-boundary tests and updated notices; API/interaction docs realigned. | Close acceptance gaps against the owner-approved Q-01/Q-03 checklist without widening permissions or scope. | FR-005, FR-007, FR-020; Q-01/Q-03 checklist, INTERACTION_SPEC, API_CONTRACTS, THIRD_PARTY_NOTICES | Owner approved Q-01–Q-09 on 2026-12-17; audit rework follows checklist |
| Compact toolbar popup (follow-up): tighter popup padding/sections, underline style tabs, inline Add a service link beside the provider heading, 32px selects, compact preview/note/actions, no reserved scrollbar gutter, and no inherited `100dvh` root min-height. | The owner asked for the whole popup to be visible without scrolling and, when content shrinks, without trailing blank space; the action popup now shrink-wraps Chinese and English content inside the 600px limit with white-space regressions for root/body height. | FR-013, NFR-002; INTERACTION_SPEC, UI_GUIDELINES | Owner requested 2026-12-17 |

| Verification | Fixture E2E, unit, integration, static gates and real Edge device checks recorded in `.workbuddy/handoff/FINAL_REPORT.md` and `docs/quality/TESTING.md`; 0.1.0 release artifacts, tags, live privacy policy and store listing unchanged. | NFR-003 | Local evidence; next-version release actions require owner decision. |


This is an append-only chronological log: it includes both pre-release history and changes after 0.1.0. Current release facts are in [RELEASE_STATUS.json](RELEASE_STATUS.json) and `pnpm agent:context`; the dated headings below name the delivered state.

## Unreleased

### 2026-12-14

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Narrowed the current release candidate to Discord server channels and deferred Discord private conversations and the other dedicated sites. | Keep support claims and release checks aligned with the owner's scope. | FR-001, P5-01, P5-01E, P5-02–P5-05 | Owner approved. |
| Reproduced the incomplete Edge Settings page from stale default build output and verified the current package in Edge 159.0.4402.55. | Identify the package path causing the limited Settings screen before rebuilding the default artifacts. | P5-01D, P7-01 | Owner requested Edge repair. |
| Reproduced the toolbar popup collapsing to a 126 px body and added the approved width fix and regression test. | Keep the product name, language and Settings action readable. | TC-18, TC-22 | Owner approved. |
| Prepared concise bilingual README and draft store, privacy, contribution and issue materials. | Align project scope, defaults and privacy wording across user and developer entry points. | FR-001, FR-013–FR-015, NFR-001, NFR-004 | Owner approved. |
| Added manual CI dispatch, cancellation of superseded runs and a high-severity dependency audit. | Make checks easier to run and catch known dependency advisories before merging. | NFR-003, P8-02 | Owner approved. |
| Recorded empty local and GitHub baselines and reconstructed the English PRD from the owner handoff. | Give incoming agents recoverable requirements and independent repository evidence. | FR-001–FR-014, NFR-001–NFR-004 | Frozen handoff carried forward. Four remaining decisions are in the risk audit. |
| Added the A–N audit, implementation plan, task board, architecture contracts and ADR proposals. | Set boundaries for privileges, evolving settings, DOM ownership, state, Provider compatibility, context and future changes. | ADR-001 through ADR-009 | Proposed. Phase 1 experiments and qualifying coding plans remain gated. |
| Added design, i18n, privacy and test specifications, benchmark definitions and handoff records. | Support English-default / zh-CN UI, site-specific verification and reproducible cross-agent work. | FR-001, FR-012–FR-014, NFR-001–NFR-004, ADR-006, ADR-008, ADR-009 | English default and supported locales came from the owner. Design and implementation remain proposed. |
| Established file-size and module governance in AGENTS.md. | Make modular planning, verification and report rules portable across Agent tools. | NFR-003, ADR-001 | Required by the owner. |
| Recorded the license and retained the byte-for-byte brand icon source. | Preserve release inputs and expose the correct license in the bilingual README. | NFR-004 | Apache-2.0 and the icon source were explicitly selected by the owner. |

### 2026-12-14 · Owner decision update

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Resolved site and Provider grant timing, local HTTP, dedicated Reddit/X coverage and pre-transfer disclosure. | Clarify privileges, calls to local model servers, site coverage and user-visible readiness. | FR-001, FR-007, FR-014, Q-01–Q-04, ADR-003/004/008 | Owner approved the recommended choices except Q-02, for which the owner selected explicit local HTTP. |
| Added off-by-default, explicitly enabled Universal Mode to the PRD and roadmap. | Extend draft translation to eligible focused web fields with browser access and no generic context collection. | FR-015, ADR-010, R-22, P1-07, P4-03, P6-03, TC-20, TC-21 | Owner approved the feature for the roadmap. Implementation details and actual browser tests remain pending. |

## Unreleased checkpoint - 2026-12-14

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Recorded Phase 1 browser, endpoint, model, route and dependency observations. | Track evidence, reproduction steps and remaining validation. | P1-01 through P1-05, P1-07 and ADR-001 through ADR-010 | Continued Phase 1 evidence work. |
| Submitted the storage-only Phase 2 module, dependency and verification plan. | Make trusted settings and independent locale behavior verifiable in both browser builds. | P1-06, P2-01, P2-02, FR-013, NFR-001 and NFR-003 | Proposed. P1-06 awaits approval. |

## Phase 2 - 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added a reproducible WXT, strict TypeScript and React toolchain, two MV3 build targets and a read-only CI workflow. | P2-01 and NFR-003. Frozen install, local checks and both branded browser builds verified. |
| Added protected v1 settings, an English-default popup and an Options locale control that persists Simplified Chinese. | P2-02 and FR-013. Stored Universal Mode defaults to off for FR-015. Localized disconnect recovery and unknown settings preservation passed. |
| Recorded artifact sizes, independent browser evidence and the next Provider proposal. | P1-01, P1-04, P1-05 and P3-01. [Phase 2 verification](PHASE_2_VERIFICATION.md) · [Provider module plan](PHASE_3_MODULE_PLAN.md) |

## Phase 3 transport - 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added the standalone OpenAI-compatible Provider with exact endpoint authorization, bounded SSE framing, typed errors and cancellation. | P3-01, ADR-004, FR-004, FR-007 and FR-008. Both finish markers are required for a complete result. The current packages expose the Phase 2 settings surfaces. |
| Verified transport through DeepSeek HTTPS, local Ollama HTTP, and additional loopback listeners. | Scoped live and fixture evidence for TC-03, TC-04, TC-08, TC-16 and TC-21. [Commands and results](PHASE_3_VERIFICATION.md) |
| Measured multilingual context usage and submitted the task, style and context module plan for review. | P1-03, P3-02, ADR-005 and FR-005–FR-006. [Core module plan](PHASE_3_CORE_PLAN.md) |
| Verified settings continuity during an unpacked version update in installed Chrome and Edge. | P1-04, TC-07 and TC-15. The next save normalized a missing default. [Update procedure](PHASE_3_VERIFICATION.md#repeat-the-settings-update-check) |
| Verified isolated Provider streams and forced worker interruption in installed Chrome and Edge. | P1-01, TC-03, TC-04 and TC-15. The old port disconnected and a new worker completed a fresh request. Desktop permission confirmation is pending. [Worker evidence](PHASE_3_VERIFICATION.md#isolated-mv3-worker-and-optional-access-checks) |
| Limited Tailwind discovery to UI and extension entrypoints and added a package regression for both targets. | P7-02 and NFR-003. Required layout utilities are present, the test-only utility is absent and repeated builds matched. [CSS regression](PHASE_3_VERIFICATION.md#tailwind-source-scope-and-repeat-builds) |

## Phase 3 Translation Core - 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Implemented per-editor task ownership, cancellation, deadlines and complete-result routing. | P3-02, FR-008, FR-009 and ADR-002. Concurrency and real loopback stream handling passed. |
| Implemented six versioned built-in styles, isolated custom guidance, a role-separated prompt and context budgets with quote priority. | FR-003, FR-005, FR-006 and ADR-005. [Tests and live probes](PHASE_3_VERIFICATION.md#p3-02-translation-core-verification) |
| Verified the settings compatibility candidate and prepared the bounded editor plan. | P1-05, P1-07 and P4-01. Chrome for Testing 138/139 fail closed and 140 passes in the measured set. Branded React and plaintext experiments inform the [P4-01 review](PHASE_4_EDITOR_PLAN.md). |

## Phase 4 editor primitives - 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added local editor revisions, guarded Instant and Preview writes, and one-use Undo. | P4-01, FR-002, FR-008 through FR-010 and FR-012. Branded Chrome and Edge each passed 19 focus, native/controlled editing, IME and write-integrity fixture checks. [Results](PHASE_4_EDITOR_PLAN.md#implementation-and-verification) |
| Verified browser-managed site access removal in fresh Chrome and Edge profiles. | P1-01, TC-08 and TC-15. Grant membership and new injection changed together. [Access check](PHASE_4_EDITOR_PLAN.md#browser-managed-access-check) |
| Prepared the scoped conversation-capture and Universal Mode editor plans. | P4-02, P4-03, FR-006 and FR-015. [Phase 4 proposals](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md) |

## Phase 4 scoped context and Universal Mode · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added bounded local conversation and quote extraction with ownership revalidation and draft-only fallback. | P4-02, FR-006, TC-02 and TC-05. The context passes through the real prompt composer in the fixture. |
| Shared the native text writer and added authorized, focused draft-only capture with sensitive-field refusal and invalidation. | P4-03, FR-015 and TC-20. Both branded browsers passed the Universal Mode and original editor checks. |
| Verified exact document targeting from an isolated headless popup and proposed the test-only MV3 translation channel. | P1-01, P1-07 and P4-04. [Verification](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification) · [Runtime plan](PHASE_4_RUNTIME_BRIDGE_PLAN.md) |

## Phase 4 translation runtime · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added a validated translation port, one-use browser-scoped invitations and local editor-task ownership. | P4-04, ADR-002, FR-002 and FR-008 through FR-010. |
| Verified isolated MV3 dispatch, credential separation, scoped cancellation, stale results and worker restart in both installed browsers. | TC-04 through TC-06, TC-08, TC-15, TC-20 and TC-21 at fixture scope. [Verification](PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification) |
| Prepared the file-level plan for target language, BYOK and Universal Mode settings. | P6-01 and P6-03. [Settings plan](PHASE_6_TRANSLATION_SETTINGS_PLAN.md) |

## Packaged translation settings · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added localized target, mode and explicit Universal Mode settings, plus multiple Provider configurations and default selection. | FR-002, FR-003, FR-007, FR-013 and FR-015 at settings scope. |
| Added the v2 settings migration, protected Provider persistence, redacted page views and exact receiving-endpoint guidance. | TC-07, TC-08, TC-17 and TC-20. Both installed browsers passed same-ID update and restart checks. [Evidence](PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification) |
| Proposed the packaged Universal Mode runtime plan. | P6-04 and the existing authorization and disclosure requirements. [Module plan](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md) |

## Provider access and Universal Mode activation review · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added exact endpoint confirmation, safe v3 migration, localized optional Provider grants and a revision-bound authorization gate. | P6-04A, FR-007, TC-07, TC-08, TC-15 and TC-21. Both installed browsers confirmed destination setup, refusal, revocation, restoration and repeat disclosure. [Verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification) |
| Observed native Commands and exact document targeting. Recorded a fresh-editor composition blocker and proposed the bounded retry workflow. | P1-01, P1-07 and P6-04. The packaged browser-to-editor translation route awaits review. [Native evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#native-activation-evidence) |

## Packaged Universal Mode · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Wired the approved metadata-only retry and draft-only Translate and Undo Commands into both MV3 builds. | FR-015, TC-20, P6-04. Native activation, natural wake, Preview and Undo verified in Windows Chrome and Edge. |
| Connected localized in-page progress, Preview, cancellation, feedback and Undo to the guarded editor task. | FR-002, FR-008–FR-010, FR-013. Keyboard cancellation returns focus to the originating editor. Locale changes preserve the active request. |
| Connected mode-off, navigation, Provider revocation and endpoint-change invalidation to active tasks. | TC-04, TC-08, TC-15, TC-20 and TC-21. Both native grants and exact destination confirmation govern requests. [Verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification) |

## Windows desktop acceptance · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Completed the approved top-level Commands acceptance in installed Windows Chrome and Edge. | P6-04 and TC-20. Native Microsoft Pinyin recovery used the original editor and document, followed by one explicit request, Preview confirmation and Undo. |
| Corrected localized guidance for empty and whitespace-only drafts before dispatch. | FR-008 and TC-04. Both native browsers confirmed actionable empty-draft feedback and zero Provider requests. The full regression passed 138 end-to-end cases. [Desktop acceptance](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback) |

## Desktop follow-up · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Packaged the four approved product icon sizes. | P8-01A and TC-19. Both MV3 manifests contain the raster paths. The two fresh builds reproduced all files. |
| Verified native menu access, active worker interruption and real Providers. | P1-01, P1-03, P1-07, TC-04, TC-09, TC-15, TC-16 and TC-21. Both installed brands supplied evidence. |
| Recorded bilingual narrow Preview measurements and a placement correction plan. | P6-02 and TC-18. The fixed-corner overlay can cover a docked field. [Follow-up results](PHASE_7_DESKTOP_VERIFICATION.md) |

## Setup, Preview placement and toolbar artwork · 2026-12-14

| Change | Requirement and evidence |
| --- | --- |
| Added localized setup guidance and the browser's Translate and Undo assignments to Options. | P6-01A, FR-003, FR-007, FR-011, FR-013 and TC-07, TC-09, TC-17. Both desktop browsers refreshed on return after a native shortcut change. |
| Positioned Universal Mode Preview around its editor, with bounded scrolling and safe insufficient-space guidance. | P6-02A, FR-002, FR-008–FR-010 and TC-05, TC-06, TC-18, TC-20. Compact, zoom and keyboard validation passed. |
| Packaged a transparent cutout of the owner-selected mark, enlarged for the toolbar. | P8-01A and TC-19. Four raster sizes and native display in both toolbar interfaces. [Verification](PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md) |

## Style and context settings and Discord observation

December 14, 2026.

| Change | Requirement and evidence |
| --- | --- |
| Added style and context settings in both locales and the version-four migration. | P6-01B, FR-005, FR-006, TC-07 and TC-17. Universal Mode applies the saved style and keeps conversation context empty. [Verification](PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md) |
| Observed one authenticated Discord server channel in Edge. | P1-02 and TC-10. Identified the live Slate composer and separate transcript. Dedicated translation acceptance remains open. [Observation](DISCORD_CHANNEL_OBSERVATION.md) |

## Discord live draft probe

December 14, 2026. Verified guarded native editing for synthetic single-line and multilingual multiline drafts in one authorized Edge Discord server channel. Recorded trusted input events and zero probe form submissions, and proposed the first [Discord adapter slice](PHASE_5_DISCORD_CHANNEL_PLAN.md). [Evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md)

## Discord draft acceptance correction

December 14, 2026. Reclassified the live console write as DOM-only after the owner's manual submit attempt failed. Re-entered the test notice by OS keyboard and verified that the placeholder disappeared. Added the authoritative host-state acceptance case to P5-01A. [Evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission)

## Discord reply verification

December 14, 2026. Recorded the owner's manual post and the native Reply and Cancel results for the exact message in one Edge server channel. Both empty and nonempty draft preservation passed. Related Chrome and Edge fixtures passed 62 cases. [Evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#owner-submission-and-native-reply-verification)

## Discord channel adapter candidate

December 14, 2026. The approved P5-01A slice adds a channel-scoped composer and transcript resolver, a guarded native write candidate, and exact accounting of already-delivered browser input events. Added 36 branded fixture cases. The complete Playwright suite passed 190 cases and both MV3 builds passed. The isolated Edge trial exposed a visible-text-only write and the dedicated route remains gated. [Verification](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)

## Discord beforeinput experiment

December 14, 2026. Recorded single-line forward persistence, continued native typing and exact guarded restoration in one Edge server channel. The host asynchronously handled a scoped canceled `beforeinput` without an accompanying `input` event. Verified stale expected-text and replay refusal, and ran six branded fixture cases. Documented the pending final reload/cleanup and proposed the file-level P5-01C writer. [Verification](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment)

## Discord asynchronous draft writer

December 14, 2026. Added the prepared host event, per-editor document lease, bounded proof and asynchronous revision/Undo integration. Updated Discord Slate selection and expanded the branded regressions for a delayed host render, user edits, lost access, composition, route changes and replay. Chrome and Edge builds passed and the full 206-case browser suite passed. Desktop diagnostic cleanup completed. Authenticated writer acceptance and product routing retain separate gates. [Evidence](PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification)

## Discord packaged integration · 2026-12-14

The approved P5-01D slice adds persisted off-by-default Discord enablement, exact optional Discord site access, trusted worker admission, scoped server-channel context, Preview and default Instant Replace paths, and integration with the existing host writer and Undo. Universal Mode retains its independent opt-in and draft-only route. Automated verification passed 175 unit, 67 integration, 36 focused browser and 214 full Playwright tests with both MV3 builds, strict typing, lint and formatting. The Provider access integration case was moved into its own test file to keep settings test modules under the repository's 300-line warning threshold. Authenticated Edge setup could not keep Options settings connected, so no live package route, site grant, Provider transfer or Discord draft acceptance is claimed. The other four dedicated adapters remain deferred. [Verification](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Pre-release validation and package preparation · 2026-12-14

| Change | Evidence |
| --- | --- |
| Rebuilt the default Chrome and Edge MV3 outputs with the pinned Node.js and pnpm versions. | Both production builds passed. |
| Fixed formatting for the narrow-popup regression test and reran the repository checks. | Prettier, ESLint, strict TypeScript, 175 unit tests, 67 integration tests, 216 Playwright cases and `pnpm audit --audit-level=high` passed. The file-size scan covered 130 files with no threshold violations. |
| Rechecked Options in branded Chrome and Edge. | Isolated profiles passed English/Chinese switching, persistence after reload and 360 px layout checks with no page errors. These checks do not represent live Discord acceptance. |
| Added bundled dependency notices and local review archives. | Six bundled components were identified, all MIT. Both ZIPs include the extension, `LICENSE` and third-party notices. Hashes are in [pre-release verification](PRE_RELEASE_VERIFICATION.md#local-review-archives). |
| Enabled private vulnerability reporting in the public GitHub repository. | The repository API confirmed the route is active, and [SECURITY.md](../../SECURITY.md) documents its Security-tab entry point. |
| Updated release status and the task board. | Live Discord acceptance, minimum browser version, final store screenshots, public privacy/support details, hosted CI and public release remain open. No commit, push or store submission occurred. |

## Provider testing and page shortcut settings · 2026-12-15

Added schema v6 migration with unset page-local Translate and Undo shortcuts, direct saved-Provider testing through a fixed synthetic request, per-Provider access status, localized failure/cancellation feedback, and in-Settings shortcut capture and testing. The unit/integration suites, strict TypeScript, lint, formatting, and Chrome/Edge MV3 builds pass. Targeted packaged Settings cases pass in both browser targets. Translation through the armed page shortcut was initially unresolved in TC-25 because the test raced document injection. The follow-up verification waits for the injected panel host and passes the full route without production behavior changes.

## Provider testing and page shortcut settings · 2026-12-15

Added schema v6 migration with unset page-local Translate and Undo shortcuts, direct saved-Provider testing through a fixed synthetic request, per-Provider access status, localized failure/cancellation feedback, and in-Settings shortcut capture and testing. The complete unit/integration suites, strict TypeScript, lint, formatting, and Chrome/Edge MV3 builds pass. Targeted packaged Settings cases pass in both browser targets. Translation through the armed page shortcut was initially unresolved in TC-25 because the test raced document injection. The follow-up verification waits for the injected panel host and passes the full route without production behavior changes.

## Page shortcut route verification · 2026-12-15

Fixed the TC-25 E2E timing race by waiting for the injected document panel host before sending a configured page shortcut. Chrome and Edge now pass the complete route through the controlled Provider, complete replacement, one-use Undo, draft preservation and zero form submissions. Production runtime behavior and permissions were unchanged.

## Verification and browser floor · 2026-12-15

The pinned toolchain passed 193 unit, 83 integration and 222 Playwright E2E cases across Chrome and Edge targets, along with strict TypeScript, ESLint, Prettier, dependency audit and both MV3 builds. The recommended browser floor is Chrome 140 and Edge 140. Chrome for Testing 140 passed the current settings path, while 138 and 139 failed trusted storage setup. One file-size warning remains in the 312-line Provider and shortcut E2E file. Live Discord acceptance remains open because this workspace cannot attach to the authenticated Edge window.

## December 15, 2026 · Edge live acceptance follow-up

| Change | Evidence and remaining work |
| --- | --- |
| Added bounded Settings port reconnection after MV3 worker disconnects. | The focused locale suite passed all 8 Chrome and Edge cases. TypeScript, ESLint, Prettier and both builds passed. |
| Rechecked saved Provider and in-Settings shortcuts in the authenticated Edge profile. | DeepSeek fixed-sample test succeeded. Translate and Undo page chords were saved and recognized. |
| Attempted the real Discord command without sending a message. | Edge delivered the native command but omitted the active tab URL from the command event and `tabs.get`. The current router stopped before Provider egress. The test draft was cleared. Optional `tabs` permission remains an owner decision in P7-04. |
| Checked Edge 159 Options with keyboard focus at 200% zoom. | Fourteen focus stops reached the primary settings and shortcut controls. Zoom returned to 100%. Edge 140, screen-reader review and resource measurement remain open. |

## Edge Discord live verification and Settings status fix · 2026-12-15

| Change | Evidence |
| --- | --- |
| Validated the installed Edge 159 server-channel workflow with the existing site grant. | Real DeepSeek replacement and Undo, Preview, cancellation, continued editing, reload persistence and Windows IME passed. The loopback run verified read-only scoped context and failure preservation. Optional `tabs` was unnecessary in the tested profile. |
| Fixed Discord grant changes being discarded as duplicate views in an open Settings page. | The focused regression failed before the fix and passed afterward. Native Edge denial, grant, revocation and recovery passed in the rebuilt package. |
| Prepared fresh local Chrome and Edge builds. | 193 unit, 84 integration and 222 Playwright cases passed, along with Prettier, ESLint, strict TypeScript and both builds. [Live record](DISCORD_LIVE_DRAFT_VERIFICATION.md#installed-edge-discord-server-channel-acceptance--2026-12-15) |

## Discord replies and local 0.0.1 candidate · 2026-12-15

- Recognize the observed Discord reply highlight inside a grouped message that includes an empty, hidden flash decoration. The adapter requires the active reply bar, the current channel and a matching mounted message identity. [Live evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15)
- Verify the authenticated Chrome draft flow with DeepSeek, the Edge quote Preview and the absence of a quote after cancellation and reload. Confirm original draft preservation and zero message submissions.
- Verify Chrome and Edge 140 Settings, 360 px layout, persisted locale after restart, native Provider permission, Translate and Undo. Record bilingual Narrator Settings, keyboard and 200% zoom evidence in the [compatibility matrix](../quality/COMPATIBILITY.md).
- Produce local review packages, 11 synthetic screenshots, performance measurements and a [versioned reviewer guide](../release/RELEASE_NOTES_0.0.1.md). The automated suite passed 193 unit, 84 integration, 240 end-to-end and 34 targeted branded fixture cases.

### Selection translation and one-step invocation · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Added default-off Settings switch `selectionTranslation` in schema v7, with selection-only capture, verified range replacement and range-only Undo for native text controls, the standalone plaintext editor and the Discord composer. Selection mode omits context; no selection keeps whole-field behavior. | Allow translating just the chosen part of a draft without changing surrounding text or sending chat context. | FR-015, FR-017; settings, runtime, website integration, UI | Owner approved after the competitor review. |
| Expanded whole-field native eligibility to email, URL and telephone inputs and made first-invocation Translate work without a refocus step; observed composition still blocks. | The owner asked to open all ordinary text inputs and remove the first-shortcut friction. Sensitive fields remain excluded. | FR-015; input eligibility, composition readiness, E2E flows | Owner approved. |
| Updated unit, integration, E2E and documentation evidence. | 193 unit, 84 integration and 262 E2E cases passed in the rebuilt Chrome/Edge packages; typecheck, lint, formatting and builds passed. | NFR-003; P7-07, P7-08 | Local verification only; reissue candidate archives before distribution. |

### Selection hardening and experimental context · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Hardened Selection translation: unmappable non-collapsed ranges fail closed; changed selected ranges invalidate waiting tasks and Preview; the caret lands after the replaced span; claim focus/revision is checked before reading selection or draft bytes. | Close the review defects without widening permissions or fallback egress. | FR-015; selection safety, runtime, editor access, E2E | Owner directed the follow-up. |
| Added default-off experimental conversation context in settings schema v8 with v1-v7 migration and runtime gating; with it off the Discord binding reads no transcript and Preview is draft-only. | Make the context feature experimental and opt-in without losing existing settings or credentials. | FR-006 (candidate override), FR-015; settings, runtime, website integration, privacy, docs | Owner requested; plan recorded. |
| Added Settings Supported sites (Discord mark, server-channel scope) and a visibly Experimental Conversation context section with disabled limits until enabled; split style-only settings and guarded delayed shortcut focus restoration. | Make adapted sites and the experimental context control understandable; fix the focus race exposed by the closeout test. | FR-013-FR-015, NFR-002; UI, i18n, tests | Owner requested. |
| Extracted result presentation to `universal-result-renderer.ts`; updated tests, source-size record, privacy/contracts/interaction docs and both READMEs. | Keep `universal-document` at the 300-line threshold and align public wording with the data boundary. | NFR-001, NFR-003, NFR-004; docs, modularity | Follow-up scope. |
| Verification | Pinned Node 24.24.0 and pnpm 12.29.0: 194 unit, 84 integration, 276 Playwright E2E; format, lint, strict types, both MV3 builds and audit passed. Synthetic only; branded/live/a11y and archive reissue remain. | NFR-003; P7-09, P7-10 | Local only. |

### Settings prototype refactor · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Rebuilt Settings as the approved five-category prototype shell with a 60px header, fixed sidebar (mobile top nav), 760px centred column and footer. | Align Settings with the final design while keeping one accessible page. | NFR-002; UI/foundation | Owner approved. |
| Reworked Language & translation (target/mode/selection notes, style tabs, local preview, custom guidance byte count, Interface) and moved Universal Mode into Sites & permissions. | Match the prototype without inventing a seventh category or losing selection/style behavior. | FR-013-FR-015; UI/i18n | Owner approved. |
| Added linked Sites/Experiments status, Discord switch with real permission feedback, bounded context and site link, plus a setup-guidance status strip that switches category and focuses its target. | Keep real permission and context state truthful while matching the simplified prototype. | FR-006, FR-013-FR-015, NFR-002; UI | Owner approved. |
| Kept full Provider CRUD/default/access/test and page-shortcut capture/test/clear behind native modals; kept per-page pending dots, Save/Discard, conflict-retaining drafts, locale switching and success/error feedback. | Preserve real functionality and unsaved state without copying prototype demo handlers. | FR-007, FR-013-FR-017; UI/runtime boundary | Owner approved. |
| Isolated Settings styling from Popup (`settings.css` family only loaded by Options), restored the header brand with a 48px prototype mark, and split the 312-line Provider/shortcut E2E spec. | Prevent visual regressions in Popup and clear the existing source-size warning. | NFR-001, NFR-003; UI/tests/docs | Owner approved. |
| Verification | 194 unit, 84 integration, 288 Playwright (Chrome + Edge), format, lint, strict typecheck, both MV3 builds and audit passed. Installed Chrome 158/Edge 159 screenshot review: 32 images, all five categories, EN/ZH and six sizes; no page errors. | NFR-002, NFR-003; P7-06, P7-11 | Local synthetic and branded screenshot evidence; no new archive/commit. |

### Universal notice auto-dismiss · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Universal notice panels now auto-close after 6 seconds; placed Preview and working states remain. Close stays available and browser-level Undo still works after the applied bubble hides. | Remove the need to click Close after every completed translation while preserving explicit Preview decisions. | NFR-002; in-page UI, accessibility, E2E | Owner requested quick fix. |
| Verification | 194 unit, 84 integration, 290 Playwright E2E (Chrome+Edge), format/lint/typecheck, both builds; new auto-dismiss + shortcut Undo regression in `universal-layout.spec.ts`. | NFR-003; P7-13 | Synthetic packaged tests only. |

### Repeated IME translation readiness · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Accept the browser's real untrusted `compositionend` as the composition end signal; keep trusted-start gating and the trusted key-release fallback. | After the first translation, subsequent IME input could stay blocked until a blur/refocus. | NFR-002; content composition readiness, E2E | Owner reported the bug and requested immediate retranslation. |
| Verification | New regression fails before the fix and passes after: first translation → later untrusted IME commit without blur → blocked during composition → immediate retranslation. 194 unit, 84 integration, 292 E2E (146 per Chrome/Edge target, 2.3m), format/lint/typecheck, both builds, audit. | NFR-003; P7-14 | Synthetic CDP IME only; no new live IME run. |

### Provider test latency · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Successful connection tests report measured `latencyMs`; UI appends localized `Latency: N ms` / `延迟 N ms`; failures and cancellation stay latency-free. | Owner requested visible connection latency. | FR-016; provider-test protocol, Provider settings UI | Owner requested. |
| Verification | Unit + settings E2E in EN/ZH and failure clearing; 194 unit, 84 integration, 292 E2E (2.0m), format/lint/typecheck, both builds, audit. | NFR-003; P7-15 | Synthetic loopback test only. |

### Instagram direct messages · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Added Instagram Direct Message support on exact `/direct/t/<id>/` routes with its own default-off switch and exact host grant; per-site siteGrants replace Discord-only view grant; settings schema v9 migration. | Owner asked to add Instagram to adapted sites. Generalizes site access and Settings without a new translation path or manifest permission. | FR-018; settings, runtime, website integration, UI | Owner requested and authorized live Edge testing with no message sent. |
| Added Lexical Instagram composer binder with single-paragraph draft only, `context:omitted`, selection fail-closed, beforeinput host edit + rendered/caret verification, shared Undo/shortcuts; never reads transcript or sends. | Safe first slice from live DOM evidence (windowed un-IDed history; no form; Send is a div). | FR-012, NFR-001; ADR-011 | Approved within owner request; v1 limits recorded. |
| Verification | 199 unit, 85 integration, 302 E2E across Chrome/Edge, builds/audit/format/lint/typecheck, source scan 171 files/23,060 lines/0 >300. Live Edge 159 translation + Undo without sending. | NFR-003; P7-16–P7-18 | Synthetic Chrome/Edge plus one Edge live thread only. |

### Live translation style validation · 2026-12-15

| Check | Result | Follow-up |
| --- | --- | --- |
| Owner-requested live Instagram style matrix on two synthetic drafts, six built-ins + custom (Edge 159, no sends). | Custom guidance clearly changes output. Built-in effects are weak/inconsistent: Natural=Friendly=Playful on draft A; Casual=Professional on both drafts; Playful=Casual on draft B; Literal mostly resembles Natural. | P7-19 REVIEW: owner decision to strengthen built-in prompt wording and re-run. No code change in this check; original draft and Natural restored; test custom guidance retained inactive. |

### Strengthened translation style prompts · 2026-12-15

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Rewrote six built-in style instructions, strengthened custom-guidance instruction, added style label and mandatory-style framing in the translation system prompt; `stylePromptVersion` 1→2 and prompt tests updated. | Live style matrix showed built-in labels produced identical/weakly different outputs while custom worked. | FR-005; Translation Core prompt composition | Owner asked to optimize so every built-in and custom style reliably takes effect. |
| Verification | Live Edge 159 Instagram retest on two drafts: all six built-ins now visibly distinct; custom pirate guidance still clearly works; no send; original draft/Natural restored. `pnpm test` 199, typecheck, both builds; full gates re-run after this change. | NFR-003; P7-19 | One live sample per style/draft; no guarantee across all models/drafts. |

### GitHub publication and CI · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Rewrote README pair with badges, current site scope, privacy, setup and CI instructions; published public repo initial commit 271334e. | Prepare the repository for public GitHub review. | Repository documentation | Owner requested GitHub upload, CI and README update. |
| CI: pnpm cache, source-size gate, failure artifacts, pinned actions, 30-minute timeout; plus CODEOWNERS, Dependabot, templates, description/topics, secret scanning. | Stronger, consistent verification and repository hygiene. | CI / non-release publication only | Owner requested; no release, tag or store submission. |
| Verification | First main Verify extension run 49586589618 success (3m30s); local 199 unit / 85 integration / 302 E2E. | — | Dependabot's incompatible @types/node major PR closed; actions-only automation remains. |

### Local-only prototype cleanup · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Moved the eight root `settings-*.html` Settings prototypes to `local-reference/settings-prototypes/`, ignored the folder and removed them from tracked `main`; replaced repository links with local-reference wording. | Owner review: reference prototypes must not be on GitHub. | Public repository hygiene | Owner request. No other unnecessary files found in the GitHub tree; prior git history not rewritten. |
| Removed four stale unused `public/icon/` duplicates superseded by `assets/brand/extension/icon/`; moved to `local-reference/legacy-public-icons/`. | Owner-requested repository audit | No functional change; build still uses `assets/brand/extension`. | Owner review cleanup. |

### README site icons and About refresh · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Added local Discord/Instagram SVGs to the Supported sites tables in both READMEs. Rewrote GitHub About to a generic AI-translation description and 20 broader topics without site names. | Owner request: make supported sites visually obvious and make About generic for discovery. | assets/sites/, README pair, repo metadata | Owner approved. |

### Release 0.1.0 and Microsoft Edge Add-ons submission · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Bumped package/manifest to 0.1.0; manifest description set to a descriptive short line. | Prepare the first public release. | Release 0.1.0 | Owner approved version 0.1.0. |
| Built Edge and Chrome ZIPs (309,165 bytes each); published GitHub Release v0.1.0 with checksums and release notes. | Public release distribution. | Release artifacts | Owner approved GitHub release. |
| Enabled GitHub Pages; finalized bilingual privacy policy updated for Instagram and support contact; uploaded logo, 3 screenshots, small/large tiles and finalized listing to Partner Center. | Edge Add-ons submission. | Edge listing/privacy | Owner provided support email and reviewer API key. |
| Submitted ChatDraft Translator 0.1.0 to Microsoft Edge Add-ons; status In review. | Store publication. | Edge submission | Owner instructed direct operation of the Partner Center form. Reviewer key only in private notes. |

### Instagram conversation context · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Added Instagram conversation context through existing ConversationResolver/captureConversation: new `dm-context.ts`, binding `messageLimit`, visible message article extraction, shared reader ancestor cap 32→64. | Owner request to read chat context on Instagram. | PRD v1.5 FR-019; ADR-011 addendum | Owner requested implementation on 2026-12-16. |
| Generalized context settings status/copy for either enabled+granted site; updated fixture/E2E and context-status unit tests; updated README, privacy policy (branch only), contracts, interaction spec and plan/testing docs. | Make opt-in context consistent for both dedicated sites. | API contracts, UX, privacy | Owner approved feature; 0.1.0 submission unchanged. |
| Verification | 203 unit / 85 integration / 306 E2E; format, lint, typecheck, source size, both builds, audit pass. Offline saved-live-DOM probe read 8 text bodies from 9 articles; no context egress yet. | On `feature/instagram-context`, not merged. | Release handling waits for 0.1.0 Edge review. |

### Cloud acceptance and executable agent context · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Added a `branded-installed` GitHub Actions job that packages and extracts WZIPs, installs Google Chrome and Microsoft Edge, and runs all 310 E2E executions from extracted packages via CDP `Extensions.loadUnpacked`; the `verify` job now emits JSON scenario proof. | Demonstrate installation and all current user-visible flows in real brands in the cloud, not only bundled Chromium. | NFR-003; CI workflow, fixtures, scenario ledger | Owner requested cloud automation. |
| Added `tests/scenario-manifest.json` (155 titles, 25 scenarios, all 19 FR IDs plus NFR-001–003), `scripts/verify-scenario-results.ts`, install smoke, popup Settings open, auth-failure preservation, too-long draft guidance and Instagram selection fail-closed coverage. | Replace an undifferentiated pass count with traceable per-scenario, per-browser evidence and close the highest-value user-visible evidence gaps. | FR-002, FR-008, FR-014, FR-015, FR-018, NFR-001–003 | Owner requested all supported scenarios. |
| Replaced AGENTS mandatory reading with `pnpm agent:context`, machine-readable context map and release status; added import boundary, docs-link, agent-contract, source-size and scenario-manifest checks plus tests and lint guards. | Replace unstructured instructions with executable enforcement and reduce always-loaded context from 303,856 B / 65,654 tokens to 6,163 B / 1,365 tokens. | NFR-003, NFR-004; AGENTS, ADR-012, docs/agent, scripts, tests | Owner requested the audit and context proof. |
| Updated README pair, TESTING, COMPATIBILITY, TDD, PRD status note, SECURITY, issue template and state/handoff records; fixed the stale TASK_BOARD anchor and README link parity. | Keep live documentation aligned with the new gates and remove the highest-value contradictions found by the audit. | NFR-004; docs | Owner-requested audit. |

| Verification | 234 unit / 24 files, 85 integration / 12 files, 310 Chromium E2E, both builds, 310 real Chrome+Edge E2E from extracted ZIPs, static gates and audit pass; scenario report 25/25 scenarios and 310/310 executions. Hosted CI run [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086) passed both jobs on commit f27bb47 (Verify extension 3m42s; Installed Chrome and Edge acceptance 3m03s), with 25/25 scenarios and 310/310 executions in each artifact (Chrome 159.0.8154.58; Edge 159.0.4402.55). | NFR-003 | Local and pending hosted CI evidence; 0.1.0 remains unchanged. |

### Automation-sync owner rule · 2026-12-16

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Recorded the owner's standing rule that future AI-led changes keep acceptance and agent-context automation in step: `AGENTS.md` rule, change map in `docs/agent/CONTEXT.md`, CONTRIBUTING and PR-template guidance. | Prevent automation from lagging product behavior; make sync part of the definition of done. | NFR-003, NFR-004; AGENTS, context model, contributor guidance | Owner requested this rule on 2026-12-16. |
| Extended `check:agent` to require gate invocation in its declared CI job, every `check:*` script in the gate registry, and scenario verification in both E2E CI jobs; added three deliberate-drift unit tests. | Turn the rule into structural checks where possible and fail visibly when automation wiring drifts. | NFR-003; `scripts/check-agent-contract.ts`, `tests/unit/agent-contract.test.ts`, ADR-012 addendum | Owner-requested automation-sync rule. |
| Verification | 237 unit / 24 files; 85 integration; 310 Chromium E2E; both builds and 310 branded Chrome+Edge E2E from extracted ZIPs; static gates and audit pass. Context after rule: 6,603 B / 1,467 tokens. Hosted CI run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) passed both jobs on commit 1d71f77 with 25/25 scenarios and 310/310 executions per artifact. | NFR-003 | Local and hosted CI evidence; 0.1.0 remains unchanged. |

## Context reference notice follow-up · 2026-12-17

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Applied success notice adds `Chat context referenced ({count} messages).` / `已参考聊天上下文（{count} 条消息）。` only when conversation context was enabled and the effective prompt included at least one message. Instant-replace complete outcomes carry `contextCount` on translation protocol v2; Preview keeps its full effective context. | Owner requested visibility of whether chat context was actually referenced after a translation succeeds, without showing anything when the feature is off or unused. Affects Translation Core task outcome, translation wire protocol, EditorTask/result renderer, overlay UI/CSS, both i18n catalogs and both READMEs. | FR-006, FR-014; API contracts, TDD, INTERACTION_SPEC, UI_GUIDELINES | Owner requested 2026-12-17 |

## 2026-12-18 batch: Emoji finder, ten-site registry and contract sync

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Emoji finder (experimental, default off): `find-emoji` command (default `Ctrl+Shift+6`), companion 😊 button, panel with description-only Provider request, strict parser, up to six candidates, caret insertion through the verified write and one-use Undo. | Q-01 owner-approved Emoji lookup. Adds Translation Core, runtime, panel/companion, settings, protocol v4, unit `emoji-finder-*` suites and E2E `emoji-finder.spec.ts`; scenario `emoji-finder` registered. | FR-022; ADR-014; API_CONTRACTS, TDD, INTERACTION_SPEC, UI_GUIDELINES, PRIVACY, TESTING | Owner-approved batch 2026-12-18 |
| Ten-site dedicated registry: routes Discord, Instagram, Telegram, X, Reddit, TikTok, Facebook, WhatsApp Web, YouTube and Threads; settings rows, site marks and context supported-sites icon row landed. | Q-02 through Q-09 dedicated surfaces behind the shared adapter contract. | FR-023…FR-031; ADR-013; API_CONTRACTS, TDD, INTERACTION_SPEC, UI_GUIDELINES, PRIVACY, TESTING, READMEs | Owner-approved batch 2026-12-18 |
| Approved companion origins: Reddit `chat.reddit.com`, Facebook `messenger.com`, Threads `threads.com`, requested together with the primary origin per site in one grant gesture. | Owner-approved host permissions recorded in the registry and privacy boundary; no manifest pattern change. | Registry contract; PRIVACY, dedicated-sites, site-access | Owner-approved batch 2026-12-18 |
| Evidence boundary: new-site adapters in progress; real-site live verification pending. WhatsApp Web, TikTok and Facebook are fixture-only until accounts exist. | Keep claims honest; fixture evidence is not live verification. | TESTING, PRIVACY, READMEs, PRD addendum | Owner-approved batch 2026-12-18 |

### 2026-12-18 recovery hardening (first live pass follow-up)

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Emoji panel keys are owned by a window-capture guard before any site document listener sees them; Enter/Escape and IME composition stay inside the panel and never reach a chat site's send handler. | Live Telegram Web A showed that a document-capture Enter-to-send listener treats the retargeted closed-shadow host as a plain element and sends the draft. Affects `src/ui/emoji-panel-key-guard.ts` and the panel; the E2E fixture page now models that hostile capture listener. | FR-022; INTERACTION_SPEC; TESTING | Owner-approved batch 2026-12-18 (P0 rework) |
| Rich editors that ignore the synthetic `beforeinput` get one verified native fallback (`document.execCommand('insertText')`) after the host edit is not accepted: the session waits for a quiet render window, reads back the text, requires the caret inside the composer, then accepts the write. | Telegram Web A ProseMirror ignores synthetic `insertReplacementText`, so translation and emoji insertion stayed fail-closed. Affects `src/website-integration/editor/native-edit.ts`, `editor-contract.ts`, `editor-session.ts`, `draft-transaction.ts` and `telegram/access.ts`. | FR-006, FR-022, FR-025; TDD; API_CONTRACTS | Owner-approved batch 2026-12-18 (live rework) |
| Draft revision no longer changes for host re-renders that keep the draft text identical, or for cosmetic `class`/`style` attribute updates; a failed host edit releases its edit lease; Telegram reads emoji decoration image `alt` text and accepts any collapsed caret inside the composer after an edit. | These prevented Undo after a native write and dropped Telegram emoji spans from the draft text. Affects `editor-session.ts`, `telegram/access.ts`; unit and E2E invariants for real user input invalidation are unchanged. | FR-006, FR-022, FR-025, NFR-001 | Owner-approved batch 2026-12-18 (live rework) |
| New contract test: Telegram Web A ignores synthetic beforeinput → native fallback writes and restores; fixture page mirrors a document-capture Enter send handler. | Lock the two live-found failures into automation. Scenario `telegram-web` gains one test title; selector count 203→204. | NFR-003; TESTING, scenario manifest | Owner-approved batch 2026-12-18 |
| Live evidence (real Edge profile · real DeepSeek `deepseek-flash`): Telegram Web A translation → Undo, and Emoji finder description → 5–6 candidates → caret insertion → notice Undo all passed after the fixes; earlier P0 accidental send and the cookie-login loss incident are recorded in the evidence and final report. | Only Telegram Web A and Discord/Universal remained reachable with the available login state; the rest stays explicitly unverified. | TESTING, PRIVACY; FINAL_REPORT | Owner-approved batch 2026-12-18 |


### 2026-12-19 Instagram comment live-DOM field adaptation

| Change | Reason and affected areas | Requirements / decisions | Owner approval |
| --- | --- | --- | --- |
| Instagram comment discovery now also accepts the live post `textarea[aria-label="添加评论..."]` and the Reels dialog `input[placeholder="添加评论..."]` (locale-labelled), alongside the existing Lexical composer. Native fields bind through `textareaAccess`/`textInputAccess` (and `selectedTextAccess` for a selection) with host-value verification; the one-line guard remains only on the Lexical path. | Live Instagram post pages render a plain textarea, not Lexical; without this the comment surface reported unsupported. Affects `instagram/comment-surface.ts`, new `instagram/comment-textarea-access.ts`, `instagram/comment-draft.ts`. | FR-024, NFR-001; TDD; TESTING | Owner-directed 2026-12-19 (Instagram only) |
| New packaged E2E spec `tests/e2e/instagram-comments-field.spec.ts` covers the textarea post field and the Reels input field (translate, omitted context, no submit, Undo); scenario `instagram-comments` gains two test titles. | Lock the live-DOM field shape into automation. | TESTING; scenario-manifest | Owner-directed 2026-12-19 |

