# Task Board

> **Branch snapshot (2026-12-17):** `feature/cloud-acceptance-agent-audit` builds on `feature/instagram-context` with GitHub installed Chrome/Edge acceptance, the executable agent-context audit and the experimental Reply suggestions feature (FR-021, settings v11, protocol v3); the 0.1.0 review submission and release remain untouched. See the newest [Reply suggestions checkpoint](#reply-suggestions-checkpoint--2026-12-17).

Use the [Release 0.1.0 and Edge submission checkpoint](#release-010-and-edge-submission--2026-12-16) for the latest release status, the [GitHub publication and CI checkpoint](#github-publication-and-ci--2026-12-16) for the publication setup, the [strengthened translation styles checkpoint](#live-translation-style-check--2026-12-15) for the latest fix, the [Instagram direct messages checkpoint](#instagram-direct-messages--2026-12-15) for the latest feature, the [provider test latency checkpoint](#provider-test-latency--2026-12-15), the [repeated IME readiness checkpoint](#repeated-ime-translation-readiness--2026-12-15), and the [Settings prototype refactor checkpoint](#settings-prototype-refactor--2026-12-15) for recent status. The [selection hardening checkpoint](#selection-hardening-and-experimental-context--2026-12-15) remains the broader behavior baseline.

The initial table below is the Phase 0 plan retained as history; later dated checkpoints are the current record. `TODO` is queued, `IN_PROGRESS` is actively worked, `BLOCKED` has an unmet prerequisite, `REVIEW` awaits an explicitly named review, `DONE` meets the task's actual deliverable and verification, and `DEFERRED` is owner-approved postponement. Audit recommendations to postpone unapproved capabilities remain in the risk audit.

Priority P0 covers a blocking design, integrity, privacy, or launch requirement. P1 covers required delivery during the roadmap. PRD requirement and planned test IDs resolve in [PRD](../product/PRD.md) and [TESTING](../quality/TESTING.md). Gate IDs resolve in the [risk audit](PROJECT_RISK_AUDIT.md). All implementation tasks are unassigned until picked up under an approved scope.

| ID | Status | Priority | Owner | Requirements | Depends on | Module and task | Exit evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0-01 | DONE | P0 | Codex | Project intake | Supplied handoff | Repository, toolchain, asset and previous PRD inventory | Local commands and read-only GitHub and PNG checks recorded in [project audit](PROJECT_AUDIT.md). |
| P0-02 | DONE | P0 | Codex | FR-001–FR-014 / NFR-001–NFR-004 | P0-01 | Reconstruct product baseline and publish continuity, quality and governance rules | Local documentation, IDs, license and original icon verified. |
| P0-03 | DONE | P0 | Codex | FR-001–FR-014 / NFR-001–NFR-004 | P0-01 | Audit A–N, document proposed ADRs and create roadmap | Risk classifications, approvals, references, tests and dependencies trace to proposed work. |
| P0-04 | REVIEW | P0 | Product owner | FR-001, FR-007, FR-014, NFR-001 | P0-02, P0-03 | Review audit and authorize Phase 1 scope | Record answers to Q-01–Q-04 and the scope of authorized experiments. |
| P1-01 | BLOCKED | P0 | Unassigned | FR-001, FR-004, FR-008–FR-011, NFR-001 | P0-04, Q-01 | Runtime and permissions probe in Chrome and Edge | Verify grants, denial, revoke, browser commands, targeted registration and stale/disconnected tasks. TC-04, TC-08, TC-09, TC-15. |
| P1-02 | BLOCKED | P0 | Unassigned | FR-001, FR-008–FR-012 | P0-04, Q-03 | Compare five live site editors and route/chat boundaries | Separate browser and site observations, controlled writes and Undo, IME, chat changes, candidate scope. TC-05, TC-06, TC-10–TC-14. |
| P1-03 | BLOCKED | P0 | Unassigned | FR-004, FR-006–FR-008, NFR-001 | P0-04, Q-02 | Provider compatibility and token budget probes | Primary plus independent compatible endpoint runs when safely available, SSE completion table, proposed hard budget and timeout evidence. TC-02, TC-03, TC-16. |
| P1-04 | BLOCKED | P0 | Unassigned | FR-003, FR-006, FR-007, FR-013, NFR-001 | P0-04 | Storage versioning, migration and fail-closed test design | Verify trusted-context access, storage update recovery, concurrent revisions, downgrade and unknown schema handling. TC-07, TC-08, TC-15. |
| P1-05 | BLOCKED | P1 | Unassigned | FR-003, FR-013, NFR-002, NFR-003 | P0-04 | i18n, dependency and browser floor candidate | Catalog strategy, default and dynamic switch across contexts, actual candidate bundle/API/CSS and browser checks. TC-15, TC-17. |
| P1-06 | BLOCKED | P0 | Unassigned | NFR-001–NFR-004 | P1-01–P1-05, Q-04 | Review ADR evidence and Phase 2 module plan | Scope, file-level responsibilities/counts, dependencies and test gates approved. Product decisions recorded in PRD. |
| P2-01 | TODO | P0 | Unassigned | FR-001, NFR-002, NFR-003 | P1-06 | Extension scaffold, strict TS, React, CSS, lint, CI, pinned builds | Repeatable lockfile install, lint, type checking, Chrome and Edge MV3 artifacts, real browser smoke. TC-15. |
| P2-02 | TODO | P0 | Unassigned | FR-007, FR-013, NFR-001, NFR-003 | P2-01 | Test harnesses, trusted settings/migration boundaries and i18n core | Unit and browser harness run, validated persistence, English default, zh-CN resources, fallback/key parity. TC-07, TC-08, TC-17. |
| P3-01 | TODO | P0 | Unassigned | FR-004, FR-007, FR-008, NFR-001 | P1-03, P2-02 | Provider transport, SSE, errors, cancellation and validation | Mock transport and real Provider evidence distinguished. TC-03, TC-04, TC-16. |
| P3-02 | TODO | P0 | Unassigned | FR-002, FR-003, FR-005, FR-006, FR-008, FR-009 | P3-01 | Task lifecycle, styles, prompt and context processing | Deterministic state, budget, output and injection regression results. TC-01, TC-02, TC-04. |
| P4-01 | TODO | P0 | Unassigned | FR-002, FR-008–FR-010, FR-012 | P1-02, P3-02 | Generic draft identity, reader/writer, lifecycle and Undo | Controlled and native fixture checks, including edits, IME, stale tasks and all no-send assertions. TC-05, TC-06. |
| P4-02 | TODO | P0 | Unassigned | FR-002, FR-006, FR-008, NFR-001 | P3-02, P4-01 | Scoped message and quote collection with fallback | Fixture evidence for isolation, duplicates, ordering and quote priority. TC-02, TC-05. |
| P5-01 | TODO | P0 | Unassigned | FR-001, FR-006, FR-008–FR-012 | P4-02 | Discord adapter | Discord fixture and live Chrome/Edge evidence. TC-10. |
| P5-02 | TODO | P0 | Unassigned | FR-001, FR-006, FR-008–FR-012 | P4-02 | Telegram Web adapter | Telegram fixture and live Chrome/Edge evidence. TC-11. |
| P5-03 | TODO | P0 | Unassigned | FR-001, FR-006, FR-008–FR-012 | P4-02, Q-03 | Reddit adapter | Reddit fixture and live Chrome/Edge evidence. TC-12. |
| P5-04 | TODO | P0 | Unassigned | FR-001, FR-006, FR-008–FR-012 | P4-02, Q-03 | X adapter | X fixture and live Chrome/Edge evidence. TC-13. |
| P5-05 | TODO | P0 | Unassigned | FR-001, FR-006, FR-008–FR-012 | P4-02 | WhatsApp Web adapter | WhatsApp fixture and live Chrome/Edge evidence. TC-14. |
| P6-01 | TODO | P1 | Unassigned | FR-001–FR-007, FR-011, FR-013, FR-014, NFR-002 | P2-02, P3-02, Q-04 | Localized popup, onboarding and settings including Provider and Commands guidance | Both locales, persistence, permission and error flow, keyboard and screenshots. TC-07, TC-09, TC-17, TC-18. |
| P6-02 | TODO | P0 | Unassigned | FR-002, FR-006, FR-008–FR-014, NFR-002 | P4-01, P6-01, P5-01–P5-05 | Localized in-page translate, preview, cancel, errors and Undo | Verify both modes, feedback, focus, motion, permission revoke, localization and no automatic send. TC-05, TC-06, TC-17, TC-18. |
| P6-05 | DONE | P1 | Codex | FR-016, FR-017, NFR-001, NFR-002 | Approved SETTINGS_TEST_CONTROLS_PLAN.md | Provider connection test and page shortcut controls in Settings | Schema v6 migration, per-Provider access, fixed synthetic request, sanitized outcomes, bilingual UI, capture and recognition checks pass. TC-23, TC-24. |
| P7-01 | TODO | P0 | Unassigned | FR-001–FR-013, NFR-001, NFR-003 | P5-01–P5-05, P6-02 | Cross-browser functional and real Provider matrix | Live Chrome/Edge and Provider runs plus integration and failure gates. TC-03–TC-16. |
| P7-02 | TODO | P0 | Unassigned | FR-006, FR-007, FR-012–FR-014, NFR-001–NFR-003 | P7-01 | Privacy, performance, locale and visual release checks | Inspect packaged artifacts, capture visuals, measure benchmark, verify sanitization and egress. TC-08, TC-15, TC-17, TC-18. |
| P7-03 | DONE | P0 | Codex | FR-017, NFR-001–NFR-003 | P6-05 | Complete packaged page shortcut translation and Undo route | TC-25 passes in Chrome and Edge. The test waits for the injected document panel host before the shortcut, then verifies the controlled Provider request, complete replacement, one-use Undo, draft preservation and zero form submissions. |
| P7-04 | DEFERRED | P0 | Codex | FR-001, FR-011, FR-017, NFR-001–NFR-003 | P7-01 | Revisit optional tab URL access if the installed route fails | The owner allowed the grant if needed. The authenticated Edge route passed with its existing Discord grant. Retain [the permission and module plan](EDGE_TAB_METADATA_PLAN.md) for a repeatable redaction failure. |
| P7-05 | DONE | P1 | Codex | FR-001, NFR-002–NFR-003 | P5-01D | Refresh Discord access in an open Settings page | The regression verifies grant and revocation at the same storage revision. An isolated Edge 159 run on the rebuilt package passed denial, grant, revocation and restoration. |
| P8-01 | TODO | P0 | Unassigned | FR-001, FR-014, NFR-001–NFR-004 | P7-01, P7-02 | Release packages, store compliance, approved assets, license and docs | Two reproducible packages, permission/data review, smoke and artifact checks, localization and README parity. TC-15, TC-19. |
| P8-02 | TODO | P1 | Unassigned | NFR-004 | P8-01 | Versioning, release governance, templates and security reporting | Document release checklist, support route and private reporting. Get release authorization. TC-19. |

## Status changes and new tasks · 2026-12-14

This dated section supersedes earlier dependencies and status explanations for the listed tasks. The original matrix records the intake snapshot.

- **P0-04 · REVIEW.** Owner review of Q-01 through Q-04 is complete and FR-015 is approved for the roadmap. The open part of the task is review of the executable Phase 1 prototype scope where needed. Read-only evidence gathering can proceed.
- **P1-01 · TODO.** Research and design rider updated for the approved grants. Record both branded browser outcomes when there is an authorized probe.
- **P1-02 · TODO.** The Reddit and X scope is resolved. Continue with the agreed site surfaces and collect live evidence when accounts and test prerequisites are available.
- **P1-03 · TODO.** Incorporate HTTPS and explicit local HTTP, exact endpoint validation and first-transfer disclosure. TC-21 joins TC-02, TC-03 and TC-16. Live service testing needs consented credentials where applicable.
- **P1-04 and P1-05 · TODO.** Continue independent design. Storage includes the `false` Universal Mode default, and locale evaluation includes the new switch and guidance.
- **P1-06 · BLOCKED.** The four product choices are resolved. Review evidence from P1-01 through P1-05 and P1-07 before the Phase 2 file-level plan decision.
- **P3-01 · TODO.** Include TC-21 egress acceptance and the selected Provider transport policy in the approved implementation plan.
- **P7-01, P7-02 and P8-01 · TODO.** Include P6-03 and TC-20/21 in the full integration and release gates.

| ID | Status | Priority | Owner | Requirements | Depends on | Module and task | Exit evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1-07 | TODO | P0 | Unassigned | FR-015, FR-011, FR-012, NFR-001 | P1-01 | Evaluate minimal browser access and real focused-editor eligibility for Universal Mode | Chrome and Edge outcomes for command, toolbar focus, temporary grants, browser restrictions, reachable frames and disable behavior. Preliminarily checked official docs. TC-20. |
| P4-03 | TODO | P0 | Unassigned | FR-008–FR-012, FR-015, NFR-001 | P4-01, P1-07 | Build generic focused editor eligibility on shared lifecycle and writer primitives | Browser fixtures verify metadata screening, exact target, no context, normal edit/Undo, safe refusal and no submission. TC-05/06/08/20. |
| P6-03 | TODO | P1 | Unassigned | FR-013–FR-015, NFR-001–NFR-002 | P4-03, P6-01, P6-02 | Ship localized opt-in settings, temporary-tab invocation and fallback guidance | Off-by-default, explicit persistence, both locales, dedicated precedence, invalidation on disable and real Chrome/Edge generic flows. TC-07/08/15/17/18/20. |

## Phase 1 checkpoint and Phase 2 review - 2026-12-14

These rows govern current status and immediate prerequisites for the listed IDs. Earlier rows record intake and earlier checkpoints. Use the [observed evidence](PHASE_1_VALIDATION.md) and [scope submitted for approval](PHASE_2_MODULE_PLAN.md).

| ID | Current status | Evidence and next dependency |
| --- | --- | --- |
| P0-04 | DONE | Owner resolved Q-01 through Q-04 and approved FR-015. The continuation covered the bounded Phase 1 evidence work. |
| P1-01 | TODO | Temporary grant and worker termination observed in both fixtures. Native Commands, interactive grant/revoke, Edge natural wake and disconnection during active work remain open. |
| P1-02 | BLOCKED | Five public routes checked. Authenticated, consented synthetic sessions are needed to verify composers, scope, quotes, IME, writes and Undo. |
| P1-03 | TODO | Loopback, SSE truncation, local Ollama and one token comparison recorded. Continue optional endpoint grants and multi-model limits. Hosted tests require a consented test configuration. |
| P1-04 | BLOCKED | Fixture storage isolation observed in both browsers. Packaged settings migration, failed and uncertain writes, revision races and update behavior require the approved scaffold. |
| P1-05 | BLOCKED | Scratch peer resolution and Intl fallback recorded. Actual builds, locale propagation, bundle evidence and the browser floor require P2-01/P2-02. |
| P1-06 | REVIEW | Phase 1 evidence and the scoped P2-01/P2-02 file, dependency and verification plan are ready for owner review. Later validation remains tied to the relevant features. |
| P1-07 | TODO | Toolbar fixture behavior, frames, history and native textarea recorded. Native commands, popup focus, eligibility and mode-disable behavior remain open. |
| P2-01 | BLOCKED | Await explicit P1-06 approval of toolchain pins, CI, files and storage-only Chrome/Edge artifacts. |
| P2-02 | BLOCKED | Await P1-06 approval and the P2-01 foundation to verify trusted revision-aware settings, English default, zh-CN switching and the test harnesses. |

P1-04 and P1-05 retain their existing acceptance cases while runnable evidence is gathered under the proposed scaffold. The other Phase 1 gaps still gate affected feature and release work. Product implementation outcomes remain pending.

## Phase 2 delivery and next review - 2026-12-14

These rows supersede the earlier dispositions for the listed tasks. See [Phase 2 verification](PHASE_2_VERIFICATION.md) for commands and scoped results.

| ID | Current status | Evidence and next dependency |
| --- | --- | --- |
| P1-01 | TODO | Both branded scaffold workers naturally stopped and woke. Native Commands, user grants and revocation, and active task/channel invalidation need evidence. |
| P1-02 | BLOCKED | Five consented authenticated site sessions are required for the dedicated adapters. |
| P1-03 | TODO | Synthetic HTTP/SSE and one local model observed. Optional Provider grants, hosted compatibility and system context limits need further evidence. |
| P1-04 | TODO | Protected settings initialization, revision conflicts, uncertain writes, v1 normalization, future-version preservation and worker wake verified within Phase 2. Actual extension updates and credential-boundary checks when content contexts exist remain open. |
| P1-05 | TODO | Toolchain, builds, locale propagation and bundle sizes verified. Chrome for Testing 113 fails closed while 140 passes. Common branded minimums and locale switching during a translation remain open. |
| P1-06 | DONE | Owner approved the Phase 2 scope, files, dependencies and verification. |
| P1-07 | TODO | Native shortcut dispatch, popup-to-editor focus, sensitivity and invalidation remain open. |
| P2-01 | DONE | Frozen toolchain, CI definition, local checks, both storage-only builds and branded installs passed. Hosted CI execution remains open. |
| P2-02 | DONE | Trusted v1 settings, redacted views, both locales and default-off behavior passed their scoped independent checks. |
| P3-01 | DONE | Owner approved the file-level plan. Standalone transport passed scoped automated tests and synthetic translations through DeepSeek and Ollama. [Verification](PHASE_3_VERIFICATION.md) |
| P3-02 | REVIEW | [Core module plan](PHASE_3_CORE_PLAN.md) awaits file-level approval for task ownership, styles, scoped context and prompt composition. |

## P3-01 follow-through - 2026-12-14

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P1-01 | TODO | Both branded browsers passed a forced active-worker stop and port disconnect fixture. Optional localhost requests started on a gesture, with no access while pending. Native consent outcomes, revocation, Commands dispatch and packaged task/channel invalidation remain open. |
| P1-03 | TODO | DeepSeek HTTPS and Ollama HTTP confirmed the initial stream contract. Model usage informed proposed context and draft bounds. Real grants and disclosure, more deployment coverage and production prompt limit validation remain open. |
| P1-04 | TODO | Both installed browsers preserved the v1 settings record across a same-ID unpacked update and normalized an omitted default after the next save. Store delivery, schema-changing upgrades and credential-boundary checks with content contexts remain open. |
| P1-07 | TODO | Both fixtures reported their assigned shortcut. Verify a native shortcut invocation, exact focused-editor routing after popup interaction, eligible field screening and disable invalidation. |
| P7-02 | TODO | Scoped Tailwind source discovery and added one packaged CSS check per browser. Both final targets passed those checks and matched by file path and SHA-256 across two clean builds. Repeat them with the privacy, visual and performance checks for release candidates. |

The P3-01 result verifies transport in isolation. The current packaged extension delivers settings. Review P3-02 and keep browser, site and release tasks attached to their existing acceptance cases.

## P3-02 delivery and P4-01 review - 2026-12-14

| ID | Current status | Evidence and next dependency |
| --- | --- | --- |
| P1-01 | TODO | Native grant consent, revoke, Commands and packaged translation invalidation remain open. Existing installed-browser fixture and worker evidence still applies. |
| P1-02 | BLOCKED | Consented authenticated sessions remain necessary for the five dedicated site editors. Synthetic P4-01 work can proceed after its file-level approval. |
| P1-03 | TODO | DeepSeek and local Ollama confirmed the composed prompt budget on multilingual, near-cap and long-draft probes. Packaged grants, disclosure and broader deployment verification remain. |
| P1-05 | TODO | Chrome for Testing 138/139 fail closed and 140 passes the existing Options path. Validate the integrated application and final branded browser floor. [Matrix](../quality/COMPATIBILITY.md) |
| P1-07 | TODO | Chrome and Edge fixtures confirmed controlled textarea updates and IME. Native shortcut, popup focus, sensitive-field screening and disable invalidation remain. |
| P3-02 | DONE | The approved core implementation passed 34 new unit and three new real loopback HTTP cases, full regression, and synthetic DeepSeek and Ollama probes. [Verification](PHASE_3_VERIFICATION.md#p3-02-translation-core-verification) |
| P4-01 | REVIEW | [File-level plan](PHASE_4_EDITOR_PLAN.md) covers fixture-based editor binding, exact writes and verified Undo. Approval applies to this bounded ten-file implementation. Both browser probes found multiline plaintext handling needs additional safeguards. |
| P4-02 | TODO | Use the P4-01 ownership boundary for container-scoped messages and quotes. Site collectors require separate plans and validation. |
| P4-03 | TODO | Use the P4-01 ownership boundary and P1-07 browser evidence for generic focused editor eligibility. |

Production packages still expose settings. Browser dispatch, permission and data-transfer UI, website adapters, Universal Mode invocation and release remain in their owning tasks.

## P4-01 delivery and next review

December 14, 2026.

| ID | Current status | Evidence and next dependency |
| --- | --- | --- |
| P1-01 | TODO | Both installed browsers reported browser-managed host withholding, regrant and revoke with matching script access and permission events. Native optional consent, Commands and integrated invalidation remain open. |
| P1-02 | BLOCKED | Five consented authenticated sessions are required for dedicated editor and host-state proof. P4 fixtures do not require a live account. |
| P1-07 | TODO | Installed Chrome and Edge passed scoped textarea, plaintext and IME fixture tests. Native shortcuts, popup focus, first invocation and production mode-disable routing remain open. |
| P4-01 | DONE | The approved local editor and Undo scope passed all regressions and 19 fixture checks in each installed browser. [Evidence](PHASE_4_EDITOR_PLAN.md#implementation-and-verification) |
| P4-02 | REVIEW | Approve the bounded conversation resolver, scoped capture, quota and fixture paths. Root ownership and quote isolation are required before wiring the dedicated site adapters. [Proposal](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#p4-02-scoped-context-capture) |
| P4-03 | REVIEW | Approve the local fixture slice for eligible focused fields, privacy screening and draft-only reuse. Actual browser invocation and disable propagation still depend on P1-07 and the runtime milestone. [Proposal](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#p4-03-generic-focused-editor-eligibility) |

P4-02 and the P4-03 fixture slice can be approved together. The packaged settings experience remains version 0.0.1. Follow existing task acceptance requirements before product launch.

## P4-02 and P4-03 delivery · 2026-12-14

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P1-01 | TODO | The headless disposable popup could access its active synthetic tab and target the exact document ID in both branded browsers. Native interactive grant, Commands and application invalidation still need evidence. |
| P1-02 | BLOCKED | The five approved sites require consented authenticated synthetic conversations for composer and context evidence. The standalone context capture passed fixture checks. |
| P1-07 | TODO | The Universal Mode fixture verified local eligibility and disable/loss invalidation in both browsers. The headless popup reproduced document targeting. Verify desktop focus, native shortcut dispatch, real frame routing and first invocation. |
| P4-02 | DONE | Local context capture passed 12 cases per browser, including quote prioritization through the production composer, isolation and fallback. |
| P4-03 | DONE | The approved local scope passed 13 cases per browser, including sensitivity, draft-only capture and permanent invalidation. P6-03 owns the product settings and invocation flow. |
| P4-04 | REVIEW | Review the [file-level runtime bridge plan](PHASE_4_RUNTIME_BRIDGE_PLAN.md). It depends on P3-02 and the delivered portions of P4-01 through P4-03. |
| P5-01 | BLOCKED | Use P4-02 in a separate Discord adapter after the relevant P1-02 live evidence and a file-level adapter review. |

[Verification and commands](PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## P4-04 delivery · 2026-12-14

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P4-04 | DONE | The approved MV3 fixture verified scoped runtime dispatch, guarded editing, credential isolation, fail-closed outcomes and restart recovery. [Results](PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification) |
| P1-01, P1-07 | TODO | Actual shortcut activation, desktop popup focus and interactive optional grants need browser evidence. The P4-04 synthetic grants and fixture restart support the next production module plan. |
| P1-02 | BLOCKED | Verify live authenticated editors for all five in-scope sites using consented synthetic sessions. |
| P6-01 | REVIEW | [File-level translation settings plan](PHASE_6_TRANSLATION_SETTINGS_PLAN.md) covers migrations, localization, target, BYOK and default mode. Native permissions, Commands and final onboarding retain their existing acceptance gates. |
| P6-03 | TODO | The settings proposal includes the persisted switch once approved. Actual production invocation and live disable propagation await browser routing. |

## Translation settings delivery · 2026-12-14

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P6-01 | IN_PROGRESS | Packaged preferences, BYOK, one explicit default and dual-locale Options are verified. Onboarding and native grant and Commands guidance remain. [Settings evidence](PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification) |
| P6-03 | IN_PROGRESS | The explicit default-off switch persists. Settings-only acceptance passed. Production invocation and disable propagation still need browser tests. |
| P6-04 | REVIEW | Review the [production Universal Mode module plan](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md) for native activation, destination-specific confirmation, Provider grant and scoped egress. Depends on P4-04 and the verified settings slice. |
| P1-02 | BLOCKED | Dedicated integration still needs consented authenticated sessions for the five named sites. |

## P6-04 Provider setup and native activation review · 2026-12-14

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P6-04A | DONE | Packaged exact destination confirmation and optional Provider grants under the approved plan. Verified v3 migration, access gate races, native allows and denials, revocation, restoration and re-confirmation in both installed browsers. [Evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification) |
| P6-04 | BLOCKED | At that checkpoint, native Commands reached the exact active document. Initially composing fields could look idle to a newly injected probe. The [composition-safe retry workflow](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#approved-activation-workflow) was awaiting review. |
| P1-01, P1-07 | IN_PROGRESS | Native fresh-tab Commands and exact document targeting observed in both browsers. Edge and Chrome passed interactive Provider grants. Desktop popup focus, real Windows IME, natural worker wake and verified source access lifetime remain open. |
| P1-04 | IN_PROGRESS | Both brands migrated an existing v2 record in the packaged worker. Edge passed a same-ID unpacked transition after reload. The equivalent Chrome development update and both store update cases retain separate verification. |
| P6-02 | TODO | Implement localized confirmation, cancellation, error and Undo controls with the reviewed activation path. |
| P6-03 | IN_PROGRESS | The off-by-default switch is verified. Packaged translation and live invalidation are pending. |
| P1-02, P5-01–P5-05 | BLOCKED | The dedicated paths retain consented authenticated editor and synthetic conversation prerequisites. |

## Packaged Universal Mode checkpoint

December 14, 2026. [Verification](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P6-04 | IN_PROGRESS | The approved production top-level shortcut, draft-only request, Preview and Undo are implemented. Active Provider revoke and endpoint edits, natural worker wake and initial real Pinyin refusal passed in both installed browsers. Verify same-editor recovery after a real Windows Pinyin composition ends. |
| P6-01 | IN_PROGRESS | Packaged translation preferences, Provider management and grants are verified. Complete onboarding and localized shortcut guidance within a reviewed module plan. |
| P6-02 | IN_PROGRESS | Localized generic controls support both modes and keyboard Cancel with editor focus return. Full visual and accessibility coverage, site-anchored controls and dedicated context Preview remain open. |
| P6-03 | IN_PROGRESS | Default-off opt-in, packaged top-level invocation, draft-only egress and live mode-off invalidation passed their scoped cases. Verify dedicated precedence and document or frame coverage against FR-015 and TC-20. |
| P1-01, P1-07 | IN_PROGRESS | Both installed browsers passed native activation and natural idle wake on the shipped generic route. Desktop popup focus, broader temporary-access cases and manual same-editor IME recovery retain their acceptance work. |
| P1-02, P5-01–P5-05 | BLOCKED | Obtain consented authenticated test sessions and synthetic conversations. Start the Discord editor checks first and retain independent acceptance for each site. |
| P7-01, P7-02, P8-01, P8-02 | TODO | The release matrices, branded browser floor, performance and visual evidence, icon packaging and release readiness depend on the earlier compatibility and UX work. An outbound release requires separate authorization. |

## Desktop acceptance checkpoint

December 14, 2026. [Evidence](PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback)

| ID | Current status | Evidence and remaining dependency |
| --- | --- | --- |
| P6-04 | DONE | The approved top-level Commands scope passed both installed browsers, including real Microsoft Pinyin recovery in the original document with the approved refocus and retry. Empty and whitespace-only drafts give actionable guidance before egress. |
| P6-01 | IN_PROGRESS | The developer setup and tested local Provider are working. Onboarding and localized shortcut guidance remain separate. |
| P6-02 | IN_PROGRESS | Generic controls and their safety flows passed the scoped desktop run. Dedicated context Preview, site anchoring and full visual and accessibility coverage remain open. |
| P6-03 | IN_PROGRESS | Top-level generic invocation passed. Dedicated precedence and wider document or frame coverage retain acceptance. |
| P1-01, P1-07 | IN_PROGRESS | Windows Commands, natural worker wake and Pinyin recovery have passing observations for this route. Desktop popup focus and broader temporary-access flows remain open. |
| P1-02, P5-01–P5-05 | BLOCKED | Dedicated site acceptance requires authenticated consented test sessions and synthetic conversations. Start with Discord. |

## Desktop follow-up checkpoint

December 14, 2026. This checkpoint supersedes the earlier status for the rows below. [Evidence](PHASE_7_DESKTOP_VERIFICATION.md)

| ID | Status | Evidence and next dependency |
| --- | --- | --- |
| P1-01, P1-07 | IN_PROGRESS | Both installed browsers passed a native menu Popup access observation and active packaged worker interruption. Confirm the native popup close and editor focus handoff before wiring a toolbar Translate action. Keep frame routing in its reviewed scope. |
| P1-03 | IN_PROGRESS | DeepSeek HTTPS and isolated Ollama HTTP completed real translations through both branded packages. Broader Provider and model release claims need the complete TC-16 matrix. |
| P1-04, P1-05 | IN_PROGRESS | Chrome retained v2 data across a same-ID development update, but the migration write stayed in v2. Chrome for Testing 140 still needs the native prompt and full route. |
| P1-02, P5-01–P5-05 | BLOCKED | Begin with consented Discord channel, DM and thread in synthetic conversations. Each named site retains its independent authenticated evidence and adapter plan. |
| P6-01, P6-02 | REVIEW | Review the file-level plan for the remaining setup and shortcuts guidance and the measured bottom-right Preview collision. [Proposed plan](PHASE_6_SETUP_AND_OVERLAY_PLAN.md) |
| P6-03 | IN_PROGRESS | The packaged top-level workflow is verified. The native temporary-access probe reached a same-origin frame. Dedicated precedence and safe product frame routing retain their acceptance work. |
| P7-01, P7-02 | IN_PROGRESS | Packaged active-worker interruption, two live Provider samples and the bilingual compact Preview investigation are recorded. Finish dedicated site, browser floor, placement, accessibility and performance verification. |
| P8-01A | DONE | Generated the four approved icon sizes. Installed the containing packages and reproduced all 13 package files by hash for each target. |
| P8-01, P8-02 | IN_PROGRESS | The development packages and icon acceptance are available. Store preparation, complete release validation and owner authorization for distribution remain later gates. |

## Setup and toolbar checkpoint

December 14, 2026. This checkpoint supersedes earlier rows for the listed work. [Evidence](PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md)

| ID | Status | Evidence and next dependency |
| --- | --- | --- |
| P6-01A | DONE | Target, Provider and destination guidance and own-extension shortcut display delivered in both locales and both packages. Native edit, clear, reactivation and 200% zoom checks passed. |
| P6-01 | IN_PROGRESS | The approved setup slice is complete. Style and context settings await the [file-level plan review](PHASE_6_STYLE_AND_CONTEXT_PLAN.md). |
| P6-02A | DONE | Generic Preview geometry and insufficient-space recovery passed the approved layout, draft safety, keyboard, cancellation and Undo checks. |
| P6-02 | IN_PROGRESS | Generic Preview geometry is complete at the verified scope. Dedicated context Preview, site anchoring, and the remaining visual and screen-reader matrix are pending. |
| P8-01A | DONE | Transparent enlarged mark packaged at four sizes and observed in the native Chrome and Edge toolbars. |
| P1-04, P1-05 | IN_PROGRESS | Chrome schema-changing update and the branded version floor retain their own evidence. The Chrome for Testing 140 grant prompt was inconclusive on the current artifact. |
| P1-02, P5-01–P5-05 | BLOCKED | Begin separate dedicated adapter evidence with an authorized Discord test session and synthetic conversation. |
| P6-03, P7-01, P7-02, P8-01, P8-02 | IN_PROGRESS | Dedicated precedence, embedded frames, remaining QA and release validation continue under their existing scopes. |

## Style preferences and first authenticated Discord observation

December 14, 2026.

| ID | Status | Evidence and next dependency |
| --- | --- | --- |
| P6-01B | DONE | Six styles, custom guidance, bounded context preferences, both locales and Universal Mode prompt capture passed the approved settings slice. [Verification](PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md) |
| P6-01 | IN_PROGRESS | Style and context settings are shipped in development builds. Dedicated collection and release verification follow their existing tasks. |
| P1-02 | IN_PROGRESS | Edge server-channel structure observed on Discord. Verify synthetic draft and quote behavior, DM, thread and Chrome before completing TC-10. Each other launch site requires its own evidence. |
| P5-01 | BLOCKED | Confirm Slate writes, revision protection and context ownership in a synthetic Discord conversation, then review the specific adapter plan. [Observation and experiment](DISCORD_CHANNEL_OBSERVATION.md) |
| P1-04 | IN_PROGRESS | Chrome wrote v3 from seeded v2. Chrome and Edge wrote v4 from seeded v3 with credentials and confirmation preserved. Edge also wrote v4 after a same-ID update and explicit reload. Chrome same-ID activation and store rollout remain open. |
| P5-02–P5-05 | BLOCKED | Consented authenticated synthetic sessions and independent adapter plans are pending for Telegram Web, Reddit Chat, X and WhatsApp Web. |

## Discord live draft checkpoint

December 14, 2026.

| ID | Status | Evidence and next dependency |
| --- | --- | --- |
| P1-02 | IN_PROGRESS | Live Edge server-channel draft writes, refocus, stale refusal and guarded restore passed for synthetic single-line and mixed-script multiline input. Reply, DM, thread, IME and Chrome remain open. [Verification](DISCORD_LIVE_DRAFT_VERIFICATION.md) |
| P5-01A | REVIEW | [File-level plan](PHASE_5_DISCORD_CHANNEL_PLAN.md) covers the server-channel resolver, native writer receipt and isolated fixtures. Approve scope before source changes. |
| P5-01 | IN_PROGRESS | Dedicated routing and packaged acceptance still depend on the reviewed adapter, safe writer proof and independent browser and conversation coverage. |

## Discord host draft correction

December 14, 2026. P1-02 remains in progress. The owner's manual submit attempt showed that the console edit did not update Discord's actual draft. Native keyboard re-entry restored the test notice as a normal input with the placeholder gone. P5-01A remains in review with a required negative regression and positive host-state proof. Manual delivery and reply/cancel remain open. [Correction](DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission)

## Discord native reply checkpoint

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P1-02 | IN_PROGRESS | Native Reply and Cancel passed with an empty composer and a synthetic draft in one authorized Edge server channel. TC-10 still needs site quote resolution, real composition, Chrome, direct messages and threads. [Live evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#owner-submission-and-native-reply-verification) |
| P5-01A | REVIEW | The existing file-level proposal awaits approval. Dedicated replacement requires positive host-state proof and a regression that rejects DOM-only writes. [Proposed slice](PHASE_5_DISCORD_CHANNEL_PLAN.md) |
| P5-01 | IN_PROGRESS | 62 branded generic context and editor cases passed. Obtain live adapter quote and draft-write proof and the authenticated browser matrix before dedicated acceptance. [Fixture results](DISCORD_LIVE_DRAFT_VERIFICATION.md#related-fixture-regression) |

## Discord isolated-writer checkpoint

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P1-02 | IN_PROGRESS | The isolated extension identified the exact authorized Edge channel and native reply surface. Live quote identity, Chrome, direct messages, threads and composition remain open. |
| P5-01A | BLOCKED | The approved source and fixtures are implemented and verified. The native writer changed DOM only in the live trial and the exact original draft reappeared on reload. Dedicated replacement remains blocked on positive host-state proof. [Verification](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md) |
| P5-01B | REVIEW | Review the bounded beforeinput experiment using a synthetic unsent draft with current permissions. Its result scopes any revised writer plan. [Proposal](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#next-decision) |
| P5-01 | IN_PROGRESS | Dedicated routing, live quote resolution, Chrome and Edge authenticated acceptance remain open. |

## Discord beforeinput checkpoint

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P1-02 | IN_PROGRESS | Live Edge server-channel host persistence, native continuation, stale refusal and exact inverse observed for a plain single-line draft. Live multiline, IME, route differences, quote resolution, Chrome, DM and thread acceptance remain open. |
| P5-01A | BLOCKED | The isolated `execCommand` candidate failed the live host proof. [Earlier verification](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#live-edge-server-channel) |
| P5-01B | IN_PROGRESS | The owner-approved mechanism passed forward persistence, native continuation, stale refusal and an exact guarded single-line inverse with replay refusal. Six branded fixture checks passed. Confirm inverse persistence and complete desktop cleanup after re-verifying the exact authorized channel. [Experiment](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment) |
| P5-01C | REVIEW | Review the proposed asynchronous host event contract, scoped lease, revision handling, regression cases and live exit gates. [File-level plan](PHASE_5_DISCORD_WRITER_PLAN.md) |
| P5-01 | IN_PROGRESS | Dedicated routing and packaged acceptance depend on the reviewed writer, remaining authenticated evidence, and separate route validation. |

## Discord-only delivery checkpoint

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P5-01B | REVIEW | Edge raw host-event evidence and desktop cleanup are recorded. Carry independent inverse reload proof into P5-01C live acceptance. [Cleanup](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-desktop-cleanup) |
| P5-01C | IN_PROGRESS | Source and fixtures implemented. Strict types, lint, formatting, both builds, 174 unit, 67 integration and 206 E2E cases passed. The real-site probe could not arm through the available desktop action. Verify live host persistence and Undo before routing. [Results](PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification) |
| P5-01D | IN_PROGRESS | Approved settings migration, opt-in Discord access, dedicated server-channel dispatch, Preview Before Replace, default Instant Replace and the Universal Mode boundary are implemented. Strict types, lint, formatting, 175 unit, 67 integration and 214 full Playwright cases passed. [Verification](PHASE_5_DISCORD_PACKAGED_VERIFICATION.md). Native Options settings recovery, Discord grant and live packaged acceptance remain open in Chrome and Edge. |
| P5-01E | BLOCKED | Open consented Discord direct-message and thread fixtures in authenticated browsers and verify their actual ownership structures before extending the dedicated adapter. |
| P5-02, P5-03, P5-04, P5-05 | DEFERRED | The product owner limited the current milestone to Discord. Keep the four independent dedicated integrations on the later roadmap. |
| P7-01, P8-01, P8-02 | IN_PROGRESS | Continue the Discord acceptance and local delivery gates. Distinguish development builds from a packaged Discord candidate. [Release checklist](RELEASE_CHECKLIST.md) |

## Pre-release closeout checkpoint

This checkpoint records the owner's current scope and supersedes earlier task status descriptions.

| ID | Status | Current work and exit evidence |
| --- | --- | --- |
| P5-01D | IN_PROGRESS | Implementation and synthetic package tests are complete. Current Chrome 158 and Edge 159 development packages pass isolated Options page, locale persistence and 360 px layout checks. The Edge 159 live single-line workflow passed. Authenticated Chrome and live quote identification remain open. |
| P5-01E | DEFERRED | Discord direct messages and threads are postponed beyond this milestone. |
| P5-02–P5-05 | DEFERRED | Telegram Web, Reddit, X and WhatsApp Web integrations are future work. |
| P7-01 | IN_PROGRESS | Edge 159 passed live Discord replacement, Undo, Preview, cancellation, IME and no-send checks for plain single-line drafts. Local Provider failures preserved the draft. Authenticated Chrome and positive live quote identification remain open. |
| P7-02 | IN_PROGRESS | The 320 px popup regression, Chrome/Edge English/Chinese Settings layout, reduced-motion and packaged accessibility-tree checks pass. Edge 159 Options also passed a 200% zoom check with 14 visible keyboard focus stops. Complete a branded Edge 140 smoke check, manual screen-reader review and extension resource measurement. |
| P8-01 | IN_PROGRESS | Bilingual store copy, privacy draft and MIT third-party notices are prepared. Local Chrome/Edge development review archives include both licenses. Add store screenshots from an accepted package, public privacy URL, support contact and final release version. |
| P8-02 | IN_PROGRESS | CI workflow and contribution templates are local. GitHub private vulnerability reporting is enabled. The repository is empty, so a first public commit is required before hosted CI can run. |

## Settings test controls checkpoint · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P6-05 | DONE | Provider connection test, schema v6 shortcut persistence, localized Options controls and Settings-level tests are implemented. 193 unit and 83 integration cases pass, with targeted Settings E2E cases in both browser package targets. [Plan](SETTINGS_TEST_CONTROLS_PLAN.md) |
| P7-03 | DONE | TC-25 passes in Chrome and Edge after the test waits for the injected document panel host. The route reaches the controlled Provider, verifies complete replacement and one-use Undo, preserves the draft and records zero form submissions. |
| P7-04 | DEFERRED | The direct Edge URL probe superseded the earlier empty-URL observation. [Permission proposal](EDGE_TAB_METADATA_PLAN.md) |

## Edge Discord acceptance · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P5-01D, P7-01 | IN_PROGRESS | Edge 159 passed the installed server-channel workflow for plain single-line drafts, with real DeepSeek and loopback context and failure evidence. Complete authenticated Chrome acceptance and positive live quote identification. |
| P7-04 | DEFERRED | Native routing passed under the existing grants. The optional `tabs` permission is absent from the manifest and installed profile. |
| P7-05 | DONE | Equal-revision Discord grant and revocation updates reach the open Settings page. The new regression, full suites and rebuilt native Edge permission cycle passed. |

[Live verification and build results](DISCORD_LIVE_DRAFT_VERIFICATION.md#installed-edge-discord-server-channel-acceptance--2026-12-15)

## Local candidate closeout · 2026-12-15

This table supersedes earlier statuses for the scoped release candidate.

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P5-01D | DONE | Dedicated Discord server-channel access, plain draft translation, quote capture, Preview and Undo passed packaged and authenticated checks. |
| P7-01 | REVIEW | Both authenticated browsers passed the core plain-draft flow with DeepSeek. Edge passed the real reply and local failure checks. The broader live multiline, rich-mention and layout matrix remains open. [Live results](DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15) |
| P7-02 | REVIEW | Both browser 140 packages passed Settings, restart, native grants, Translate and Undo. Initial UI timing, bilingual Windows Narrator Settings, 200% zoom and synthetic screenshots are recorded. Expanded speech checks and resource sampling remain in the [compatibility matrix](../quality/COMPATIBILITY.md) and [benchmark record](../quality/BENCHMARK.md). |
| P7-04 | DEFERRED | Existing Discord access was sufficient. Optional `tabs` remains outside the manifest. |
| P8-01 | REVIEW | Local 0.0.1 builds, ZIPs, SHA-256 verification, screenshots, license notices and reviewer steps are ready. Store-specific artwork, public privacy hosting and submission are deferred at the owner's direction. |
| P8-02 | BLOCKED | The public repository has no first commit. GitHub workflow pins resolve and local verification passes. An authorized initial push is needed to run hosted CI. |
| P7-06 | DEFERRED | Split the existing 312-line Provider and shortcut E2E file when that suite next needs changes. Separate Provider, shortcut capture and armed-editor scenarios while preserving setup and assertions. Prepare a behavior-preserving file plan before the split. |

## Selection translation and one-step invocation · 2026-12-15

Owner-approved follow-up. Synthetic verification plus one installed Edge live Discord recheck on 2026-12-15; the full branded acceptance matrix and selection-switch live check remain pending.

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-07 | REVIEW | One-step Translate: first invocation after typing now translates without refocus; observed composition still blocks. Windows Pinyin reports an untrusted `compositionend`, so a trusted non-composing key release or non-composing input now clears composing state. Installed Edge 159 live Discord recheck: Ctrl+Shift+9 translated after reload; active composition showed the retry hint; after clearing composition plus a trusted non-composing End key release, the next shortcut translated without refocus; Undo restored the draft. Residual risk: composition active before the first observer attaches, or a mouse-only IME commit without a trusted key release. |
| P7-08 | REVIEW | Selection translation plus ordinary-input expansion: settings schema v7 `selectionTranslation` switch (default off), selected-range replacement and Undo, omitted context, text/search/URL/telephone inputs plus email whole-field, standalone plaintext and Discord composer selection. 262 E2E cases pass. A branded check of the switch off/on is still needed; reissue the candidate archive hashes (old folder is pre-follow-up). |
| Known follow-up | REVIEW | Same-origin pushState leaves Chrome's sender URL at the original document URL, so exact-URL admission refuses a new invitation; the existing navigation test verifies abort and draft preservation only. |

Source-size carry-over for P7-06: the post-follow-up physical scan has 138 files and two >300 warnings — `tests/e2e/provider-and-shortcut-settings.spec.ts` (310) and `src/runtime/universal-document.ts` (307); no file exceeds 500 and no entrypoint exceeds 100. Split plan: extract the selection/readiness wiring from `universal-document` and split the Provider/shortcut E2E suite before the next substantial change. P7-06 remains open.

## Selection hardening and experimental context · 2026-12-15

Owner-directed follow-up with file-level scope in [EXPERIMENTAL_CONTEXT_AND_SELECTION_FIX_PLAN.md](EXPERIMENTAL_CONTEXT_AND_SELECTION_FIX_PLAN.md). Synthetic verification only; the full branded/live matrix remains pending.

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-09 | REVIEW | Selection hardening: unmappable non-collapsed selections fail closed; changed selections invalidate waiting tasks and Preview; caret lands after the replaced span; claim focus/revision is checked before reads. 194 unit, 84 integration and 276 E2E pass. Branded Chrome/Edge coverage for these paths remains. |
| P7-10 | REVIEW | Experimental conversation context is default off in schema v8; v1-v7 migrate with it off. With it off, Discord context is omitted without transcript reads; explicit opt-in restores bounded context. Settings shows Supported sites with the Discord mark and an Experimental context section. No new branded/live/a11y pass yet; reissue review archives after it. |
| P7-06 | DEFERRED | After the result-renderer extraction, `src/runtime/universal-document.ts` is 299 lines. The only remaining >300 warning is `tests/e2e/provider-and-shortcut-settings.spec.ts` at 312 lines; split it before its next substantial edit. |

Source-size record for this follow-up: 142 handwritten TS/TSX/JS/CSS files under src/entrypoints/tests (146 including root configs); one >300 warning (the 312-line Provider/shortcut spec); zero >500; largest entrypoint 33 lines. No exceptions recorded.

## Settings prototype refactor · 2026-12-15

Owner-approved UI-only scope in [SETTINGS_UI_REFACTOR_PLAN.md](SETTINGS_UI_REFACTOR_PLAN.md). This section supersedes P7-06 and records the completed Settings work; earlier task rows remain historical.

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-06 | DONE | Split `provider-and-shortcut-settings.spec.ts` (312 lines) into `provider-settings.spec.ts`, `shortcut-settings.spec.ts`, `provider-server-fixture.ts`, and shared `settings-helpers.ts`. Source scan now finds zero files above 300 lines. |
| P7-11 | DONE | Rebuilt Settings against `settings-polished.html`: five categories, prototype shell/layout, Language style preview, Sites/Experiments linked status, Provider and page-shortcut native dialogs, setup status strip, dirty Draft persistence, conflict recovery, bilingual copy. All existing real functionality preserved; runtime/schema/permissions/manifest unchanged. Evidence: 194 unit, 84 integration, 288 E2E (1.7m), both builds, audit, 32 branded Chrome 158/Edge 159 screenshots at six sizes and both locales; no page errors. |
| P7-12 | REVIEW | Final acceptance review of the Settings visual match and interaction behavior is ready for the owner. Branded screenshots and geometry checks are in `.output/settings-review/branded/`; no new release archive or store submission was made. |

Source-size record for this refactor: 163 handwritten TS/TSX/JS/CSS files under src/entrypoints/tests; zero files >300, zero >500, largest entrypoint 33 lines; the six Settings CSS files are 75–281 lines after splitting. No exceptions recorded.

Limits: permission denial uses a mocked request, grant/revocation uses the packaged fixture, and screenshot-only copies carry host permissions to show the ready prototype state. No live Provider, real permission prompt or full branded acceptance matrix was run for this UI pass.

## Universal notice auto-dismiss · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-13 | DONE | Non-blocking Universal notices auto-dismiss after 6s; placed Preview and working states stay open. New packaged regression verifies success notice auto-hide and subsequent browser-level Undo. Suite: 194 unit, 84 integration, 290 E2E. |

## Repeated IME translation readiness · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-14 | DONE | Accept an untrusted real compositionend as the readiness end signal; active composition still blocks. New packaged regression covers post-translation IME retranslation without blur plus the active-composition guard. Full suite 292 E2E (146 per target), 194 unit, 84 integration; both builds and audit pass. |

## Provider test latency · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-15 | DONE | Successful Provider tests return measured non-negative `latencyMs`; localized latency appears beside the success message in EN/ZH and clears on failure/new test. Unit and E2E assertions added; 292 E2E, 194 unit, 84 integration, builds and audit pass. |

## Instagram direct messages · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-16 | DONE | Settings v9 with `instagramEnabled` default off and v1–v8 migration; per-site `siteGrants`, exact-host permission request, ungranted-enable refusal, grant-view dedupe and Settings two-site rows/copy. |
| P7-17 | DONE | Pure dedicated-site registry and `site-access`; Instagram Lexical surface/access/draft binder; dedicated site dispatch in `universal-action`; shared shortcuts/Preview/Undo; draft-only context, selection fails closed, zero send path. |
| P7-18 | DONE | Instagram fixture + 3-test packaged Chrome/Edge E2E; settings grant/denial and migration/integration coverage; 199 unit / 85 integration / 302 E2E, both builds, audit, size scan; installed Edge 159 live no-send translation and undo accepted. |

Next gate: update the Discord-only release listing/checklist/candidate statements before any release submission; optionally approve Instagram context/selection support and same-tab thread-switch URL work as separate tasks.

## Live translation style check · 2026-12-15

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-19 | DONE | Owner approved strengthening built-in style wording. `stylePromptVersion` 2, stronger instructions and mandatory style framing; live Edge matrix (two drafts, six built-ins + custom) now yields distinct outputs for all built-ins and a clearly working custom pirate style. Original draft/Natural restored; no send; one live sample per style/draft. |

## GitHub publication and CI · 2026-12-16

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-20 | DONE | Public repo initial commit 271334e; both READMEs; CI workflow upgraded with caching, source-size gate and diagnostics; repo metadata/topics/secret scanning/CODEOWNERS/issue templates; first main run 49586589618 green in 3m30s. No release. Dependabot restricted to Actions after closing incompatible Node 26 PR. |
| P7-21 | DONE | Owner review removed eight local Settings prototype HTML files from the GitHub tree; moved to local-reference/settings-prototypes/ and ignored. Docs updated to local-only references; audit found no other local-only artifacts in the GitHub tree. Prior history not rewritten. |
| P7-22 | DONE | Follow-up audit removed four stale unused `public/icon/` duplicates; WXT uses `assets/brand/extension/icon/` via `publicDir`. Move is saved under `local-reference/legacy-public-icons/`. |
| P7-23 | DONE | README pair shows local Discord/Instagram SVG icons in the Supported sites table; About description is generic and site-neutral, with 20 broader discovery topics replacing site-specific topics. |

## Release 0.1.0 and Edge submission · 2026-12-16

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-24 | DONE | Version 0.1.0, descriptive manifest description, final Edge/Chrome ZIPs and checksums, release notes, README release state, public privacy policy (GitHub Pages) and store assets prepared. GitHub Release v0.1.0 carries both packages. |
| P7-25 | DONE | Submitted 0.1.0 to Microsoft Edge Add-ons; Extension status In review. Store ID 0RDCKDT841TD, CRX ID phlakhfebbbpabdefcpgeabmpfnbdeej, Product ID 8ee69f3d-9d4a-4eb3-bcd2-4cf25fedc1a4. All Partner Center sections completed; reviewer notes include temporary test key only. |
| P7-26 | WAITING | Edge certification outcome (official guidance up to 7 business days). After approval: add store URL to README/About/release notes; if requested changes, address in a new package version. Rotate reviewer key after review. Chrome Web Store not submitted. |

## Instagram conversation context · 2026-12-16

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P7-27 | DONE | Add `instagramDirectContext`; wire shared message limit through Instagram capture; raise reader ancestor bound to 64 after live DOM measured 37; no scroll/quote/selection context; fixture and E2E coverage added. |
| P7-28 | DONE | Generalize context status/UI copy across Discord and Instagram; update README, public privacy policy (branch), PRD v1.5/FR-019, ADR-011 addendum, API contracts and interaction spec; plan/testing/state records. 203 unit / 85 integration / 306 E2E and gates pass. |
| P7-29 | WAITING | Release handling blocked on current 0.1.0 Edge review. After outcome: decide merge and new version (likely 0.2.0), deploy policy and refreshed store listing/screens, then submit. Not merged; no version bump/tag/store update; no live context egress. |

## Cloud acceptance and executable agent context · 2026-12-16

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P9-01 | DONE | Added the `branded-installed` GitHub Actions job (ZIP build/extract, real Chrome and Edge installation, CDP extension install) and Chromium job JSON scenario proof; `tests/scenario-manifest.json` maps 155 titles / 25 scenarios to all 19 FR IDs plus NFR-001–003; `verify-scenario-results.ts` emits 25/25, 310/310 evidence for both projects. Added install smoke and auth-failure / too-long / Instagram-selection visible coverage. |
| P9-02 | DONE | Replaced AGENTS mandatory reading with generated `pnpm agent:context`; added slim context map, release status, gate registry, import/docs/contract/size/scenario checks, tests, ADR-012 and audit report. Always-loaded context is 6,163 B / 1,365 tokens (from 303,856 B / 65,654 tokens); all 82 Markdown docs classified. |
| P9-03 | DONE | Local gates: 234 unit / 85 integration / 310 Chromium E2E, both builds, 310 real Chrome+Edge E2E from extracted ZIPs, audit. Hosted CI run [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086) passed both jobs on commit f27bb47 (Verify extension 3m42s; Installed Chrome and Edge acceptance 3m03s), with 25/25 scenarios and 310/310 executions in each artifact (Chrome 159.0.8154.58; Edge 159.0.4402.55). |

| P9-04 | WAITING | Edge certification outcome for 0.1.0 (up to 7 business days); after outcome decide merge and next version (likely 0.2.0), deploy policy, refresh listing/artifacts, resubmit. No release/store action while review is pending. |

## Automation-sync owner rule · 2026-12-16

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P9-05 | DONE | Recorded owner rule in `AGENTS.md`, change map in `docs/agent/CONTEXT.md`, and contributor/PR-template guidance: automation must be updated in the same change as affected behavior, tests, commands, gates, workflow or browser setup. Added job-scoped gate, `check:*` registry and both-job scenario-proof checks plus three deliberate-drift tests; 237 unit / 24 files; post-rule preload 6,603 B / 1,467 `cl100k_base` tokens. Hosted run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) passed both jobs on 1d71f77 (25/25 scenarios, 310/310 executions per artifact). No production or release change. |

## Issue batch Q-01–Q-09 · 2026-12-17

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| Q-01 | DONE | Popup shortcut settings with read-only Provider summary and options destination links; E2E coverage in `popup-layout.spec.ts`; evidence in `.workbuddy/handoff/evidence/Q-01/`. |
| Q-02 | DONE | Named custom styles with schema v10 migration and Options dialog/list plus Popup selection; unit/integration/E2E coverage; evidence in `.workbuddy/handoff/evidence/Q-02/`. |
| Q-03 | DONE | Provider card layout/placeholders, local host icons, `/models` discovery protocol with exact-origin permission checks; fixture E2E plus real DeepSeek `/models` and chat API evidence; real-browser native permission prompt remains a manual check. |
| Q-04 | DONE | Page shortcuts removed; read-only browser shortcuts with browser detection, open/copy fallback and 3-second inline recognition test service; fixture E2E; evidence in `.workbuddy/handoff/evidence/Q-04/`. |
| Q-05 | DONE | Neutral context copy and `.context-support` role=img row with shared site marks; updated `context-settings.spec.ts`; evidence in `.workbuddy/handoff/evidence/Q-05/`. |
| Q-06 | DONE | Shared 24×24 `SiteMark` on Sites and Context pages; style/DOM assertions and 360px checks; evidence in `.workbuddy/handoff/evidence/Q-06/`. |
| Q-07 | DONE | Universal Mode defaults on for new installs while explicit false and legacy missing-field records stay off; fresh-profile, migration and E2E coverage; evidence in `.workbuddy/handoff/evidence/Q-07/`. |
| Q-08 | DONE | Overlay mounted on `document.documentElement` with inline isolation and clipped/faded/transformed host fixture; live Discord/Instagram logged-in pages remain manual due locked desktop; evidence in `.workbuddy/handoff/evidence/Q-08/`. |
| Q-09 | DONE | 39-language device-language source samples with `lang`/`dir="auto"` and same-language note; unit/E2E coverage; evidence in `.workbuddy/handoff/evidence/Q-09/`. |

Verification: `pnpm verify:agent` passes 290 unit, 81 integration and 320 fixture E2E tests (160 per project); detailed results, limits and manual steps are in `.workbuddy/handoff/FINAL_REPORT.md`. The frozen 0.1.0 release and live privacy policy remain untouched; online privacy policy updates are required before the next version submission.

## Audit rework · 2026-12-17

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| Q-01 Popup style Save/Discard | DONE | Built-in style selections stay pending with Save style / Undo changes; custom selections still save immediately; Popup controls split to `PopupStyleSection.tsx`; live Edge check and E2E added. |
| Q-03 model fetch cancel | DONE | Closing/cancelling the add-provider dialog aborts the in-flight model-list request; loopback fixture waiting mode + E2E assert the closed response. |
| Q-03 icon coverage | DONE | Added Groq, SiliconFlow, Zhipu/BigModel and Tencent Hunyuan mappings with boundary tests and MIT/Simple Icons notices. |
| Q-08 live sites / Q-04 physical key | DONE (live) | Installed Edge with logged-in Discord/Instagram and physical shortcuts verified; overlay panel visible on both sites; Options shortcut test success. |
| Manual remainder | PENDING | Native optional-host permission prompt for a brand-new origin; owner release/privacy decisions. |

Final gate: `pnpm verify:agent` exit 0 with 294 unit / 81 integration / 320 E2E. See `.workbuddy/handoff/AUDIT_REPORT.md`.

## Context reference notice · 2026-12-17

| Item | Status | Notes |
| --- | --- | --- |
| Translation success context notice | DONE (fixture verified) | Shows referenced message count on verified replacement only when the context setting was enabled and effective context was non-empty; protocol v2 `contextCount`; hidden for off/Universal Mode/selection. Unit + packaged E2E pass. |
| Local gate flaky note | OPEN (environment) | `pnpm verify:agent` default-parallel E2E hit Edge startup timeouts on unrelated settings specs; full suite passes 322/322 with `--workers=2` and failed specs pass individually. No source failure attributable to this change. |

## Reply suggestions checkpoint · 2026-12-17

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| P10-01 · Settings v11, shortcut and localisation | DONE | Schema v11 (`replySuggestionsEnabled` default false, `replySuggestionMode` default `choose-candidates`), v1–v10 migration, `suggest-reply` default `Ctrl+Shift+7` third shortcut row, Experiments Reply suggestions group with context/site/limit dependency guidance, shared Supported sites icon row (Discord/Instagram marks) in its generic description, zh-CN and en-US copy. Unit/integration/E2E and live Edge Options checks pass. |
| P10-02 · Protocol v3, prompt/parse and editor task | DONE | `translationProtocolVersion` 3 with `operation`, `request`, `previousSuggestion`; strict direct/three-candidate terminals and `NO_CONTEXT`; reply prompt composition limited to request, bounded context, target language, style and rephrase-only previous suggestion. Unit suites pass. |
| P10-03 · Runtime, overlay panel and guardrails | DONE | `universal.suggest`, shared runner, candidate panel and direct-replace/rephrase behavior, edit/stale/cancel/malformed rejection preserving the draft, single-use verified Undo, no send path, no Universal Mode/ordinary-page fallback; active text selection is ignored so the request is the whole composer. Fixture E2E covers all gates, whole-composer selection handling and request-body `previousSuggestion`. |
| P10-04 · Live Edge + Discord/Instagram + DeepSeek acceptance | DONE | Rebuilt `.output/edge-mv3` in installed Edge 159.0.4402.55: Options zh/en states and persistence, Discord candidates pick/replace/Undo, Discord direct replace + rephrase, Instagram DM candidates pick/replace/Undo, gate hints with context or reply suggestions off; settings restored, composers empty, no messages sent. Evidence in `.workbuddy/handoff/evidence/reply-suggestions/`. |
| P10-05 · Gates, scenarios, docs, commits | DONE | `pnpm verify:agent` exit 0 (334 unit / 88 integration / 346 E2E), `pnpm verify:scenarios` 29/29 scenarios and 346/346 executions; PRD FR-021, architecture/design/privacy/testing/changelog/READMEs/plan/state records updated; local commits only, no push or tag. |
| P10-06 · Release handling | WAITING | 0.1.0 remains in Microsoft Edge review and frozen. After the review outcome, decide whether to include Reply suggestions in a later version; update the live privacy policy and store listing before any submission that includes it. |

## 2026-12-18 batch docs-sync

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| Docs-sync (docs-sync stream) | DONE | Product/architecture/design/privacy/quality/README/release/development records synchronized for the 2026-12-18 batch; PRD FR-022…FR-031, ADR-013/014, protocol v4 `find-emoji`, ten-site registry and fixture-only boundary recorded. Report: `.workbuddy/handoff/batch-2026-12-18/work/docs-sync-report.md`. |
| Emoji finder (FR-022) | DONE (fixture verified) | Unit `emoji-finder-*`, E2E `emoji-finder.spec.ts`, scenario `emoji-finder` registered. Live Edge + real-Provider acceptance pending. |
| Discord DM/threads/forums (FR-023) | IN_PROGRESS | Adapter in parallel implementation; fixtures and E2E pending; live acceptance pending. |
| Instagram comments (FR-024) | IN_PROGRESS | Adapter in parallel implementation; fixtures and E2E pending; live acceptance pending. |
| Telegram (FR-025), X (FR-026), Reddit (FR-027), YouTube (FR-030), Threads (FR-031) | IN_PROGRESS | Fixture-backed adapters in progress; real-site live verification pending after adapters and fixtures land. |
| TikTok + Facebook (FR-028), WhatsApp Web (FR-029) | FIXTURE-ONLY | No owner account; fixture DOM only, unverified on real pages. Re-verify after accounts exist. |
| Scenario requirement mapping | OPEN | Reconcile `tests/scenario-manifest.json` and the hardcoded `requirementIds.length === 25` gate after FR-022…FR-031 are mapped; proposed mapping in the docs-sync report. |
| Next-version release handling | WAITING | Refresh the online privacy policy and store listing with the expanded hosts, companion origins, emoji finder boundary and fixture-only status before any next submission. |


## Q-03-LIVE-FIELD · 2026-12-19

| Task | Status | Evidence and next gate |
| --- | --- | --- |
| Q-03-LIVE-FIELD | REVIEW | Instagram live comment field (post textarea / Reels input) discovery + native access binding; 2 new packaged E2E cases; live Edge validation in .workbuddy handoff. Plan: INSTAGRAM_COMMENT_LIVE_FIELD_PLAN.md. |

