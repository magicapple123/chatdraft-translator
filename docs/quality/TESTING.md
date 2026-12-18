# Testing Strategy

This is an append-only test record. The original Phase 0 case plan remains below; later sections carry implemented and verified evidence, and the newest section at the end supersedes earlier status statements. For current facts run `pnpm agent:context`; the executable user-visible ledger is `tests/scenario-manifest.json`. Record each result with commit, date, exact command or manual procedure, browser/site/provider variant, and sanitized evidence. Maintain pass, fail, blocked and unrun separately. Link regressions to the owning PRD ID and adapter or module.

## Layers and execution

- **Unit and Provider mock.** Use Vitest for pure prompt, context, migration, state, guards and parser logic. Drive deterministic Futures, timers, chunk boundaries and failures without hosted services. Use golden fixtures for prompt structure and independent review cases for tone and translation meaning.
- **Integration and E2E.** Use controlled local fixture pages to exercise framework-owned editing, rerender, per-editor orchestration and full extension flows. Test product surfaces and worker/content communication by loading the packaged extension in an extension-capable Playwright browser with a persistent context. Use isolated temporary profiles and synthetic accounts/messages. Check explicit physical send ownership in every draft flow.
- **Real compatibility.** Load the candidate artifacts in actual Chrome and Microsoft Edge, separately from the Playwright Chromium harness. Exercise each target site with consented test accounts in supported parallel and in-page navigation paths. Record site variants independently. Actual branded builds and real site testing are required.
- **Live Provider.** Use real consented credentials through a secret store and minimal synthetic message data. Compare OpenAI and at least one independent compatible service where available. Capture redacted protocol differences and behavior. Test suites and release reviews label unavailable live evidence plainly.
- **Source and package security.** Detect inadvertent secret/chat data in settings, messages, diagnostics, bundles and logs. Review dependency changes, Manifest V3 declarations and egress. Use a consented test endpoint and canary strings in synthetic tests.
- **Visual and performance checks.** Capture actual extension windows and overlay states in both locales. Compare with the [UI guidelines](../design/UI_GUIDELINES.md) and [benchmarks](BENCHMARK.md). Keep images sanitized.

The current executable gate list is printed by `pnpm agent:context`; `pnpm verify:agent` runs the local sequence. The original scaffold intent was `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build:chrome`, and `pnpm build:edge`. Use `pnpm install --frozen-lockfile` for verification. Provider and live-site runs require deliberate credentials and agreed scope. [Playwright extensions](https://playwright.dev/docs/chrome-extensions)

## Current release scope

The current release candidate covers Discord server channels and, following the owner's 2026-12-15 addendum, Instagram direct messages; it also includes the existing separate Universal Mode. The 2026-12-16 addendum extends Instagram conversation context; see the latest record at the end. Discord direct messages and threads, plus dedicated Telegram Web, Reddit, X and WhatsApp Web integrations, are deferred. Keep fixture results, actual Chrome and Edge results, live-site results and live Provider results separate.

## Traceable cases

| ID | Test layer and case | Required result |
| --- | --- | --- |
| TC-01 | Unit, structural prompt fixtures for all six built-ins, custom rules, target, auto source, and injection-like separators. Review representative translations bilingually. | Stable IDs, isolated custom styles, dedicated instructions and target/style independence. No tool calls, context instruction takeover, invented content or raw UI locale dependence. |
| TC-02 | Unit/integration, 10 and 2,000 defaults, custom count/token budget, quote plus duplicate and out-of-order messages, missing sender, CJK, emoji and long draft. Simulate collection failure and strict context ceiling. | Only scoped available messages. Quote prioritized. Ordered context constrained; draft remains complete. Empty-context fallback and too-long-draft errors preserve the draft. |
| TC-03 | Provider mock/SSE, split UTF-8, multi-line data, CRLF, comments, terminal event and usage frames. Include malformed JSON, errors, blank text, unexpected finish reason, invalid format and truncated streams. | Complete validated text is produced only when a positive completion contract succeeds. Correct typed failures, scoped timeout and abort. Optional progress never creates success. |
| TC-04 | Unit/integration, simultaneous editors, same-editor supersession, late progress/result/cancel, cleanup races, disconnection and timeout. | Every event routes to its active scope. New ownership survives prior cleanup. No old result, timed-out or partial response is eligible to write. |
| TC-05 | Browser fixture, native textarea and rich controlled contenteditable, multiline/emoji/mixed text, empty editor, focused or hidden competing composers, React-style reconciliation, IME, node replacement and same-node chat switch. | Full success commits only to the verified unchanged editor. Renders persist and typing works. Preview stays scoped. No send or influence on other editors. |
| TC-06 | Browser fixture, Undo by button/command, node/route invalidation and a user edit followed by restoring equal text. Test write refusal, delayed reconciliation, failed verification and user typing during guard/fallback. | Restore exactly in the same unedited state. Revision changes invalidate a same-text false match. No blind rollback, send or data loss. |
| TC-07 | Unit and browser storage tests, stable IDs, default Provider deletion, legacy, corruption, unknown version/fields, concurrent edit, repeated migration, write failure and restart. | Settings and credentials survive allowed upgrades and competing updates. Preserve opaque original nondescript data when unsupported, show recovery, and avoid automatic resets. |
| TC-08 | Extension security, scoped message validation, website script and content storage access checks, cross-chat context and URL/redirect guards, secret canary, no tool use or send, sanitized errors. | Unauthorized routes, stale content scope, and unapproved egress are rejected. Only complete bounded request data reaches the chosen service. No credential or raw chat appears in lower-trust contexts, storage outside approved settings, or diagnostics. |
| TC-09 | Real Chrome/Edge Commands and focus tests, assigned and unassigned shortcut, browser-reserved combinations, active frame and popup focus, and missing tab URL metadata. | Correct eligible composer invoked or localized fallback. Query only this extension's own shortcuts. No interception of unrelated host actions. If the browser omits the active tab URL, remain fail-closed unless an approved permission supports a scoped lookup. |
| TC-10 | Discord fixture plus live compatibility, channel and direct message, rich editor, reply, thread/route, dynamic element and IME. | Verify full [site protocol](COMPATIBILITY.md) in both browsers for approved surfaces. |
| TC-11 | Telegram Web fixture plus live compatibility, relevant client variants, group/direct conversation, reply and virtual list. | Verify full [site protocol](COMPATIBILITY.md) in both browsers for approved surfaces. |
| TC-12 | Reddit fixture plus live compatibility, verified Chat vs unrelated post/comment editor, discussion route and drawer behavior. | Verify full [site protocol](COMPATIBILITY.md) in both browsers within approved Q-03 scope. |
| TC-13 | X fixture plus live compatibility, verified direct chat surface, multiple possible composers, nested/split UI and route reuse. | Verify full [site protocol](COMPATIBILITY.md) in both browsers within approved Q-03 scope. |
| TC-14 | WhatsApp Web fixture plus live compatibility, chat switch, contenteditable, quote, formatted text, virtual list and composition. | Verify full [site protocol](COMPATIBILITY.md) in both browsers for approved surfaces. |
| TC-15 | Both branded browsers and test harness, installed/unpacked artifacts, origin grants, denial/revoke, worker suspension/restart, tab/navigation/frame, update, earlier version candidates. | Correct access and trusted storage lifecycle, no orphan writes, correct injection and Commands. Record distinct browser results. |
| TC-16 | Live Provider contract, successful and interrupted stream, complete JSON variant where applicable, unsupported parameters, endpoint and credentials, usage/length and model window evidence. | Evidence for configured models and services. No blind compatibility, silent resend or draft truncation. |
| TC-17 | i18n unit/build and E2E, key parity/usage and interpolation, English on zh-CN host, live/persisted zh-CN across surfaces, safe fallback for missing key or code, Intl plurals and formatting. | Default and explicit preference correct; no keys or undefined shown. Active task, target, style, mode, Provider and draft remain unchanged. |
| TC-18 | Actual UI screenshots and accessibility, default, loading, Preview, error, successful write and Undo, empty, disabled, permission guidance, settings and both locales. Test narrow layouts, zoom, long/error text, focus, reduced motion, keyboard and screen reader. | No obscured composer, focus theft, clipping or deliberate visual noise. Consistent action hierarchy and motion. Attach actual evidence for each shipped theme. |
| TC-19 | Release verification, reproducible package, branded install, license/dependency review, store data declarations, disclosure and permissions, version/changelog, support and security reporting links, README parity. | Both builds behave as disclosed. No unverified support claims or secrets. Owner authorizes distribution. |

## Regression and fixture rules

Use stable per-site sanitized DOM fixtures that represent editor and message mechanics, then repeat critical cases on the current website. Capture negative assertions for failed writes and stale data as first-class outcomes. Test rich structure without storing live chat content. Synthetic IME sequences help reproduce state races. Use a real OS input method for the platform acceptance run. Track behavior and environment rather than optimizing a single coverage percentage. Prioritize integrity, permissions, observable cancellation, complete streaming and all high-risk trace links.

## Approved-scope coverage · 2026-12-14

These cases and amendments are planned. Use only synthetic text and test credentials for transport and boundary checks.

| ID | Test layer and case | Required result |
| --- | --- | --- |
| TC-20 | Browser fixture and branded browsers, Universal Mode fresh install and upgrade default, explicit persisted opt-in, new-origin initial shortcut and toolbar pathway, verified dedicated precedence, ordinary input, textarea and supported contenteditable, same-origin frame and inaccessible cross-origin frame, protected pages and sensitive fields. Include both modes, IME, input mutation, replacement, cancellation, Undo, navigate and turn-off during an active task. | No generic injection or collection before opt-in and explicit invocation. A safe active editor receives a complete eligible result and guarded Undo. Only its draft reaches the Provider. No neighboring or sensitive field is read or sent. No automatic submit. Restricted scopes show safe localized guidance and disabling invalidates generic work. |
| TC-21 | Endpoint unit, integration and branded-browser egress, HTTPS and explicit local HTTP on custom ports, validated versioned paths, loopback and IPv6 grant behavior, remote and LAN HTTP, aliases and disguised hosts, redirect, missing grant, wrong port or destination, and first transfer after endpoint edit. | Only the valid configured and disclosed destination receives the synthetic draft and test credentials. Prove refusal before transfer for ungranted, misleading, stale, and remote HTTP destinations. Record any unavailable loopback variant separately. |
| TC-22 | Popup layout at a 126 px initial viewport and 320 px usable width, English and Simplified Chinese, title and button wrapping, plus a separate installed Edge check that opens Options from Popup and saves the interface language. | The popup expands to 320 px without clipping or unwanted wrapping. The Options page shows its full settings and persists the selected locale. Record Playwright Chromium and branded Edge results separately. |
| TC-23 | Provider connection test, fixed synthetic prompt, saved/non-default Provider, exact revision, independent endpoint disclosure and host grant, complete SSE response, sanitized failures, cancellation, disconnect and settings/permission changes. | Only the saved, currently authorized Provider receives the request. No draft or chat context is sent. The trusted worker returns sanitized outcomes and stores no prompt or response. |
| TC-24 | Settings v6 migration and page-local shortcut controls in both locales, keyboard-only capture, validation, duplicate rejection, test match/timeout, clear/save persistence, locale switching and browser Commands independence. | Existing data survives migration, both shortcuts default unset, labels and feedback localize, and UI language remains independent of translation settings. |
| TC-25 | Packaged Chrome and Edge route from explicit invocation to an armed synthetic editor, follow-up input/readiness, page-local Translate/Undo and a controlled Provider; assert unchanged scope and zero form submission. | A complete current result and one-use Undo stay within the authorized document. If the route refuses, capture the exact readiness stage, preserve the draft and report the case as blocked until resolved. |

Extend TC-07 for state defaults across upgrade and concurrent changes. Extend TC-08, TC-15 and TC-16 with separate site, temporary tab and Provider authorization checks. Extend TC-17 and TC-18 for both locales and keyboard access. TC-12 and TC-13 remain documented for a future milestone. A generic public field exercised under TC-20 carries no site-specific compatibility claim. The settings additions extend the regression matrix through TC-25.

## Phase 1 evidence and Phase 2 verification scope - 2026-12-14

The [Phase 1 record](../development/PHASE_1_VALIDATION.md) reports isolated browser and endpoint checks, a local model run and public route observations. TC-01 through TC-21 still lack application acceptance runs. The [Phase 2 proposal](../development/PHASE_2_MODULE_PLAN.md) exercises scoped parts of TC-07, TC-08, TC-15 and TC-17. Keep packaged Chromium automation, branded-browser installs, fixture-only content isolation and localized visual inspection distinct. Track the remaining site, egress and active-task assertions with their owning tasks.

## Phase 2 scoped tests - 2026-12-14

The scaffold passed the settings portions of TC-07 and TC-08, scoped runtime and browser checks for TC-15, and two-page localization for TC-17. The actual results were 16 unit, 25 integration and 8 packaged browser cases. [Phase 2 verification](../development/PHASE_2_VERIFICATION.md) records commands, branded compatibility, screenshots and probe boundaries. Active translation, lower-trust contexts with stored keys and five authenticated site flows still need their corresponding acceptance runs.

## P3-01 transport verification - 2026-12-14

The standalone transport covers TC-03 completion and failure paths, TC-04 caller cancellation and deadlines, and TC-08/TC-21 endpoint and redirect safeguards. TC-16 has scoped live completion observations for DeepSeek and Ollama and usage observations on a shared multilingual corpus. The final runs passed 111 unit, 54 integration and eight packaged settings tests. Active-task supersession, end-to-end egress through real browser grants, disclosure, credential isolation from a content context, and additional live dialects remain open. [Commands and results](../development/PHASE_3_VERIFICATION.md)

Package integration tests exercise Tailwind source scope for both build targets. They require the settings layout utilities and reject a utility named only in the test. The test failed against the prior configuration and passed after scoping discovery. Compare packaged files and screen layouts again for TC-19 release acceptance. [CSS regression](../development/PHASE_3_VERIFICATION.md#tailwind-source-scope-and-repeat-builds)

For TC-07/TC-15, a separate branded browser probe preserved a v1 record across two unpacked manifest versions under the same extension identity. The subsequent locale write normalized the missing default-off Universal Mode preference. Store updates, schema changes and the credential-enabled storage boundary remain open. [Update procedure](../development/PHASE_3_VERIFICATION.md#repeat-the-settings-update-check)

For TC-03/TC-04/TC-08/TC-15/TC-21, both installed browsers ran the standalone Provider in an isolated MV3 worker. A forced stop during streaming disconnected the bound fixture port, produced no stale result and allowed a fresh request after wake. A separate optional-host fixture verified refusal while its browser prompt was pending. Keep the corresponding production route, grant, disclosure and editor tests open. [Worker and access procedures](../development/PHASE_3_VERIFICATION.md#isolated-mv3-worker-and-optional-access-checks)

## P3-02 verification - 2026-12-14

TC-01 covered six distinct built-in rules, bounded custom guidance, target validation, locale independence and instruction-like content in the draft and context. TC-02 covered default and hard limits, UTF-8 accounting, quote priority, deduplication by local identity, message order, and retaining the entire draft or refusing the request. TC-04 covered concurrent tabs, frames, documents and editors, active ownership changes, timeout, reentrant abort, stale progress and late terminal data. Three real loopback HTTP cases verified a complete Preview, a truncated stream with partial progress and cancellation closing the connection. DeepSeek and local Ollama completed the composed synthetic corpus for TC-16. Human bilingual style review and packaged translation remain open. [Commands, counts and model outcomes](../development/PHASE_3_VERIFICATION.md#p3-02-translation-core-verification)

For TC-15, both test artifacts match the previous settings package by file path and SHA-256. A Windows path-length issue caused eight browser failures in the first run. An absolute short test output directory restored all eight settings checks with the same code and build. For TC-05 and TC-06, the [P4-01 fixture plan](../development/PHASE_4_EDITOR_PLAN.md) records preliminary branded browser observations and required exact editor and Undo assertions.

## P4-01 verification - 2026-12-14

Two browser suites exercised scoped TC-05 and TC-06 assertions. Covered native and React textarea, supported standalone plaintext with multiline Unicode and trailing LF, Preview confirmation, one-use Undo, zero submissions, unsupported structures, focus, stale tasks, disabled and read-only fields, detachment, same-node conversation changes, permission refusal, pagehide, Chromium IME, same-text user changes, safe compensation and timeout. The full regression passed 145 unit, 57 integration and 46 browser checks. A separate branded fixture run passed 19 checks in each of Chrome and Edge. Real host sites, OS-level IME and application routing retain their own tests. [Commands and evidence](../development/PHASE_4_EDITOR_PLAN.md#implementation-and-verification)

A separate disposable MV3 access fixture proved browser-managed host withholding, adding and revocation on the installed browsers. Permission membership and new script injection matched the host grant after every step. TC-08, TC-15 and TC-20 still require their product-path coverage. [Browser check](../development/PHASE_4_EDITOR_PLAN.md#browser-managed-access-check)

## P4-02 and P4-03 verification · 2026-12-14

Twelve conversation fixture cases cover the local parts of TC-02 and TC-05. They exercise exact conversation ownership, quote resolution and priority through the production prompt composer, distinct duplicate-looking messages, Unicode and logical line breaks, foreign and hidden branches, traversal and capture caps, stale visits, and draft-only fallback. Thirteen Universal Mode fixture cases cover local TC-05, TC-06, TC-08 and TC-20. They exercise one eligible focused field, zero value reads on protected paths, zero adjacent reads, omission of context, React input after render, Preview confirmation, line-break refusal, cancellation, and local invalidation on mode change, grant loss and document changes. Both suites count submissions and assert zero.

Full regression passed 145 unit, 57 integration and 96 browser cases. Chrome and Edge each separately passed 44 branded fixture checks, including the 19 P4-01 regressions. A separate headless popup probe verified browser-returned document IDs. Native Commands, interactive permission flows, content/worker translation, final focus behavior and the five site checks retain their own acceptance cases. [Commands and evidence](../development/PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## P4-04 translation runtime verification · 2026-12-14

The isolated MV3 suite exercised local parts of TC-04, TC-05, TC-06, TC-08, TC-15, TC-20 and TC-21. It bundled the real wire checks, editor transaction, prompt, task manager and Provider code. The worker used a generated fixture credential in trusted local storage. Wrong frame, stale document, replay, invalid messages, oversized drafts and fixture authorization denial all kept unauthorized traffic off the Provider listener. The valid loopback endpoint received only the expected synthetic draft and context.

The tests assert that progress and truncated streams preserve the draft. A user edit blocks a stale translation. Preview requires confirmation, and separate composers can proceed independently. Cancel, disabled mode, source grant loss and forced worker interruption close the respective fixture stream. Restart invalidates Undo and reclaiming the document takes a fresh request. All fixtures assert zero form submissions.

The full suite passed 118 Playwright cases with bundled Chromium. The translation suite passed 11 cases each in installed Chrome and Edge. Interactive consent and Commands, production grant and disclosure, and all five authenticated site verifications retain their own tasks. [Commands and evidence](../development/PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

## Packaged translation settings · 2026-12-14

TC-07, TC-08, TC-17 and TC-20 gained settings-only coverage for v1 migration, a deliberate target and Universal Mode choice, one default Provider, Provider editing and deletion, role-specific redaction and persisted recovery. Checks never use a live key. Both installed brands retained valid settings across a same-ID unpacked upgrade and process restart with the updated package reloaded. The screenshots cover English empty/error and Chinese populated settings, including long values and 320-pixel widths. Native invocation, runtime invalidation and first-transfer enforcement still need application-level tests. [Commands and evidence](../development/PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification)

## Provider access and native activation · 2026-12-14

TC-07 exercises the v2-to-v3 migration with a configured default Provider and credential. TC-08 and TC-21 exercise exact destination confirmation, current optional grants, stale Provider revisions and concurrent edit and revoke refusal. The headless Options case covers the trusted click and simulated decline. Separate installed Chrome and Edge runs exercise the native permission prompt and host grant for HTTPS and each supported loopback spelling. Reviewed compact Simplified Chinese denial and English successful setup screenshots.

For TC-20, desktop probes dispatch the actual browser Commands accelerator and sample focus, document identity and the timing of composition events. The production path still needs first-invocation evidence with an actual Windows input method, mode-off and revoke after egress, verified Preview and Undo, and zero submissions. [Procedure and results](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#native-activation-evidence)

## Packaged Universal Mode · 2026-12-14

The packaged runtime extends TC-04 through TC-08, TC-15, TC-17, TC-18, TC-20 and TC-21. Four cases per target build cover a fresh-editor retry, fallback when setup is missing, initial composition, streaming and explicit Preview, keyboard confirmation and cancellation, one-use Undo, independent fields, stale and truncated results, same-origin navigation, live locale change and disabling the mode. The receiving HTTP fixture checks one exact draft, empty context and authorization with a synthetic key. Both target builds passed all eight cases. The complete suite passed 134 end-to-end, 63 integration and 153 unit cases.

Separate desktop runs exercised the unmodified package with actual Windows shortcuts and the native Options permission prompt. Native Preview confirmation, Undo, natural idle wake, revocation during a response and changing the receiving endpoint during a response passed in installed Chrome and Edge. Native Pinyin composition prevented initial egress. Manual same-document recovery after the native composition commits still needs verification. The packaged tests exercise this recovery with the browser input protocol. Use the viewport screenshot with `caret: 'initial'` before any pending edit so screenshot capture keeps the tracked editor revision stable. [Protocol, results and limits](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

The two compact visual probes reviewed six Simplified Chinese panel states at 360 × 640 px under reduced motion. A long original and translation stayed within a scrollable Preview body. Both package targets kept the confirmation button reachable by keyboard and preserved the original after an interrupted stream. The broader TC-18 viewport, zoom and assistive technology matrix remains open.

## Windows desktop follow-up · 2026-12-14

TC-20's native Windows same-editor Pinyin case passed in the installed Chrome and Edge packages using Windows scan-code input and an actual IME candidate. The earlier tracker missed completion because it counted only trusted `compositionend` events. The acceptance runner additionally observed committed Chinese characters and a trusted key release with `isComposing === false`. The runtime retained the approved readiness check and refocus flow.

Native testing of blank input exposed a generic transport failure message. The authorized editor task returns `NO_DRAFT` before constructing a transport request for empty and whitespace-only captures. Scoped tests now require actionable guidance and verify zero egress. The final rerun passed 12 packaged Universal Mode tests, 138 total end-to-end tests, 153 unit tests and 63 integration tests. [Desktop procedure and results](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback)

## Follow-up packaged and desktop runs

TC-04 and TC-15 passed active packaged worker interruption and explicit retry on both installed browsers. TC-16 and TC-21 added real DeepSeek and isolated local Ollama examples with separate native permission and credential-handling evidence. The four scoped bilingual TC-18 renderer probes identified a reproducible overlap with a docked editor. Tests and action logs distinguish package regressions, live services, synthetic layouts, and the remaining authenticated site and release evidence. [Commands and results](../development/PHASE_7_DESKTOP_VERIFICATION.md)

## Setup, Preview placement and icon regressions

December 14, 2026. Native Chrome and Edge confirmed refreshed and cleared shortcut states and both Options locales at 200% browser zoom. Package fixtures exercise real Options navigation, no Provider egress or grants during setup guidance, localized missing states, and active-editor Preview bounds, movement, keyboard Confirm and Cancel, Undo and insufficient-room retry. Both branded browsers also passed 200% Preview and Undo with a local synthetic draft. Both built manifests declare the approved raster paths and their alpha-channel PNG sizes. The final verification passed 162 unit, 65 integration and 150 E2E cases. [Evidence and reproduction](../development/PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md)

## Style settings and first Discord observation

Tests cover v3 defaults in v4, exact confirmation and credential preservation, strict invalid and future records, bounded UTF-8 guidance, independent built-ins, preference revisions, locale changes, and empty context with both stored limits raised. The packaged loopback tests capture custom guidance, replace it with a built-in on the next task, and count zero form submissions. Installed-browser seeded migration and same-ID updates are separate runs. [Verification](../development/PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md)

TC-10 has a live Edge server-channel structure observation. Synthetic chat contents, quote ownership, framework write persistence, stale-edit handling, DM/thread and Chrome remain under the dedicated protocol. [Observation and next experiment](../development/DISCORD_CHANNEL_OBSERVATION.md)

## Discord server-channel draft evidence

TC-10 now includes a live Edge probe of two synthetic draft shapes in one authorized server channel, with trusted input, stale expected-text refusal, guarded restore and zero form submissions during the multiline run. The application-level writer, reply identity, composition and general site matrix remain independent checks. [Evidence and reproduction](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md)

## Discord visible-draft false-positive case

The manual send attempt after a console edit failed with the host placeholder still visible. Native Windows keyboard input re-entered the same test notice and cleared the placeholder. TC-10 must distinguish DOM text from the host's recognized draft. Use a fixture that renders a visible mutation without updating authoritative state and require refusal without an Undo token. Repeat the equivalent validation in the actual site before calling the adapter supported. [Evidence](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#correction-after-attempted-manual-submission)

## Discord host receipt and reply regressions

TC-10 includes 36 dedicated fixture cases across Chrome and Edge. The cases reject visible mutations that emit trusted input events both with raw browser markup and with a valid-looking Slate view when the host draft remains unchanged. No failed receipt creates an Undo token. The reply resolver omits missing, cross-channel and duplicated references, and context falls back to the draft when surface proof fails. The actual Edge writer trial reproduced a visible-only mutation, and reload recovered the original source. [Verification and commands](../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)

## Discord asynchronous writer regressions

Extend TC-05, TC-06 and TC-10 after the P5-01C plan is approved. Exercise a canceled scoped `beforeinput` with zero follow-up `input`, unchanged immediate reads, exact deferred host renders, canceled-without-render, visible-only output, reentrant input, typed edits, composition, same-node route replacement and timeout. Require zero submissions, one current revision and one-use verified Undo. Queue successful and stale host completions across a new editor-session binding to prove the per-node lease. Verify exact host persistence and post-write typing in independently consented live site variants. Keep fixture results separate from authenticated and packaged evidence. [Verification and commands](../development/PHASE_5_DISCORD_WRITER_PLAN.md)

## Discord host edit fixture results

TC-05, TC-06 and TC-10 now cover a separate host-draft fixture with an asynchronously accepted scoped `beforeinput`, exact text and caret proof, no associated `input` during a normal synthetic edit, cancellation without render, visible-only mutation, reentrant input, revision and route invalidation, expired proof and lease reuse after rebinding. Both browser targets verify one-use Undo and zero submission. The complete run passed 206 cases. The authenticated packaged path, composition races and exact cross-reload inverse remain separate gates. [Verification](../development/PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification)

## P5-01D packaged Discord fixture verification · 2026-12-14

The synthetic Discord route fixture runs the packaged Chrome and Edge build paths under the Playwright Chromium extension harness. It uses an intercepted discord.com route, mocked site permission state and a controllable loopback Provider. The focused run covered Discord dispatch, Universal Mode dispatch, asynchronous host editing and locale behavior. It passed 36 cases. The full suite passed 214 cases. The suite also includes migration, default-off site enablement, absent-grant refusal, revocation during a request, default Instant Replace, bounded quote/context Preview, guarded replacement, one-use Undo and an adjacent generic field with draft-only context. These tests do not count as native Edge or Chrome permission acceptance or live Discord validation. [Detailed results and live limits](../development/PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Settings test controls · 2026-12-15

TC-23, TC-24 and TC-25 pass their current automated checks. `pnpm test` passed 193 unit cases, `pnpm test:integration` passed 83 cases, and the targeted Settings and page-route cases pass across Chrome and Edge Playwright targets. TypeScript, lint, formatting and both builds pass. TC-25 previously stopped before the Provider request because the test sent the shortcut before the injected document had mounted. The regression now waits for the document panel host, then verifies Provider egress, complete replacement, one-use Undo, unchanged submission count and draft safety.

## Installed Edge follow-up · 2026-12-15

TC-08 and TC-15 now include a settings-client regression that publishes Discord permission changes at the same storage revision, drops duplicate grants and rejects older views. Native Edge also verified the OS prompt and the open Settings page's grant and revocation states with the rebuilt package. The latest run passed 84 integration cases and 222 Playwright cases. See the [live record](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#installed-edge-discord-server-channel-acceptance--2026-12-15) for the separate TC-09, TC-10, TC-16 and TC-25 site and Provider observations.

## Candidate closeout evidence · 2026-12-15

The final context regression includes the observed hidden flash decoration, a visible sibling, duplicate markers, wrong channel identity, cancelled reply and detached transcript. It failed in both branded browsers before the fix. The targeted suite `pnpm exec playwright test tests/e2e/discord-channel-context.spec.ts --workers=2` passed 34 cases with `CHATDRAFT_TEST_BRANDED=1`. The authenticated Chrome draft flow passed before the final quote correction. The final candidate passed the authenticated Edge quote check. [Live record](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15)

| Command with Node.js 24.24.0 and pnpm 12.29.0 | Result |
| --- | --- |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed. |
| `pnpm test`, `pnpm test:integration` | 193 unit and 84 integration cases passed. |
| `pnpm test:e2e --workers=2 --output <fresh-directory> --reporter=dot` | 240 passed across the two package targets. |
| `pnpm prepare:extension`, `pnpm build:chrome`, `pnpm build:edge` | Passed in a fresh verification directory. Both packages retained their permission sets. |
| `pnpm audit --audit-level=high` | No known vulnerabilities reported. |
| Source-size scan | 139 handwritten TS, TSX, JS and CSS files. The existing 312-line Provider and shortcut E2E file is the sole warning. Zero files exceed 500 lines, and zero extension entrypoints exceed 100. Excluded generated declarations, lockfiles, vendor and build directories, test outputs, HTML and Markdown. No exceptions. |

The packaged suites use synthetic data. The [compatibility record](COMPATIBILITY.md) tracks branded minimum-version checks, keyboard, zoom and screen-reader observations separately. [Performance measurements](BENCHMARK.md)

## Selection translation and one-step invocation · 2026-12-15

Synthetic packaged verification plus one installed Edge live recheck; this was not the full branded acceptance matrix. Commands ran with Node.js 24.24.0 and pnpm 12.29.0.

| Command | Result |
| --- | --- |
| `pnpm test` | 193 unit cases passed. |
| `pnpm test:integration` | 84 integration cases passed. |
| `pnpm exec playwright test --workers=2` | 262 cases passed across the Chrome and Edge package targets. |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | Passed. |
| `pnpm build:chrome`, `pnpm build:edge` | Both MV3 builds passed and were loaded by the E2E fixture. |
| `pnpm audit --audit-level=high` | No known vulnerabilities found. |

Coverage added or reshaped: `selection-translation.spec.ts` covers selected-range translation and range-only Undo in a textarea, a text input and a standalone plaintext editor, whole-field behavior with the switch off, whole-field fallback with no selection, and Preview confirmation. `discord-selection.spec.ts` verifies a selected substring in the dedicated Discord composer, no chat context, range replacement and range-only Undo. `universal-editor.spec.ts` adds email, URL and telephone whole-field cases and removes email from the negative list. `locale.spec.ts` covers the new Settings switch persistence. The previous first-invocation hint/refocus steps in `universal-dispatch.spec.ts`, `universal-layout.spec.ts`, `customization-settings.spec.ts` and `discord-dispatch.spec.ts` were removed; observed composition still blocks and is covered. After CDP composition is cleared (untrusted `compositionend`), the composition test presses End as a trusted non-composing key release and the next shortcut succeeds without refocus. `provider-and-shortcut-settings.spec.ts` arms a page-shortcut lease with an empty (NO_DRAFT) invocation before testing the shortcut.

Installed Edge live recheck · 2026-12-15: after reloading the unpacked extension in the user's Edge 159 window, a CDP diagnostic on the authenticated Discord server-channel composer sent Ctrl+Shift+9 and the typed Chinese draft translated immediately; Undo restored it. While `Input.imeSetComposition` was active, Ctrl+Shift+9 showed the retry hint. After clearing composition (untrusted compositionend) and pressing End as a trusted non-composing key release, Ctrl+Shift+9 translated without refocusing; Undo restored the original draft again. No message was submitted. This diagnostic led to the key-release/input change in `composition-readiness.ts`; it is not the complete branded acceptance matrix.

Source-size note (historical, superseded below): the follow-up snapshot recorded 138 files and two >300 warnings. The current scan and extraction are recorded in the 2026-12-15 follow-up section.

Limits: this section is historical; the 2026-12-15 follow-up below records the selection-change and size updates. A composition already active before the first injected observer cannot be detected; a mouse-only IME commit without a trusted non-composing key release may still show the retry hint until another key or click. Untrusted `compositionend` remains ignored. Same-origin `history.pushState` still leaves Chromium's sender URL at the original URL, so exact-URL admission refuses a new invitation; the navigation test verifies abort and draft preservation only. The pre-follow-up review archives under `.output/discord-0.0.1-verified-2026-12-15/` have not been regenerated.

## Selection hardening and experimental context · 2026-12-15

Synthetic package verification only; no new branded Chrome/Edge, live Discord or accessibility run was performed for this follow-up. Commands used pinned Node.js 24.24.0 and pnpm 12.29.0.

| Command | Result |
| --- | --- |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed. |
| `pnpm test` | 15 files; 194 unit cases passed. |
| `pnpm test:integration` | 11 files; 84 integration cases passed. |
| `pnpm exec playwright test --workers=2` | 20 files; 276 cases passed across Chrome and Edge package targets (1.9m). |
| `pnpm build:chrome`, `pnpm build:edge` | Both MV3 builds passed with the existing manifest permissions. |
| `pnpm audit --audit-level=high` | No known vulnerabilities found. |

Coverage added or reshaped: `selection-translation.spec.ts` adds selected-range change invalidation for instant and Preview flows and caret assertions for textarea, text input and plaintext after partial replacement. `discord-selection.spec.ts` adds fail-closed coverage for an unmappable non-collapsed selection, range-change invalidation and a selected-substring Preview confirm with Undo. `discord-dispatch.spec.ts` proves context is omitted by default with non-zero limits and explicitly enables it for the existing context Preview. `context-settings.spec.ts` covers the Supported sites Discord icon, the Experimental badge, default-off switch, disabled limits until enabled, persistence and both locales at 360 px. `settings-v6-migration.test.ts` adds v7-to-v8 migration and missing/invalid-field rejection; older settings fixtures now expect schema v8 and experimental context off. `provider-and-shortcut-settings.spec.ts` waits for capture focus and a delayed focus restoration no longer steals focus from another shortcut group.

A full run exposed the delayed shortcut focus race; after the guard in `PageShortcutCapture` and the focus assertions, the affected spec passed five consecutive isolated runs and the final full run passed 276/276.

Source-size note (physical lines): 142 handwritten TS/TSX/JS/CSS files under src/entrypoints/tests (146 including root configs); one >300 warning, `tests/e2e/provider-and-shortcut-settings.spec.ts` (312 lines); zero files >500; largest entrypoint 33 lines. `src/runtime/universal-document.ts` is 299 lines after moving result presentation to `src/runtime/universal-result-renderer.ts`; P7-06 remains open for splitting the Provider/shortcut E2E suite.

Limits: selection is tested through the packaged Playwright Chromium targets only for this follow-up; the website and Provider results remain synthetic. No new branded, live Discord, IME, zoom or screen-reader run covers the changed switch, site icon, selection failure/invalidation or caret behavior. The pre-follow-up review archives under `.output/discord-0.0.1-verified-2026-12-15/` do not include these changes. The earlier limits on pre-observation composition, mouse-only IME commit, and same-origin pushState still apply.

## Settings prototype refactor · 2026-12-15

Owner-approved UI-only scope: [SETTINGS_UI_REFACTOR_PLAN.md](../development/SETTINGS_UI_REFACTOR_PLAN.md). Commands used pinned Node.js 24.24.0 and pnpm 12.29.0.

| Command or check | Result |
| --- | --- |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed. |
| `pnpm test` | 15 files, 194 unit cases passed. |
| `pnpm test:integration` | 11 files, 84 integration cases passed (manifest check now verifies the isolated Options stylesheet and no Tailwind leakage). |
| `pnpm build:chrome`, `pnpm build:edge` | Both MV3 packages passed with the unchanged permission sets and no shared stylesheet in the Options bundle. |
| `pnpm audit --audit-level=high` | No known vulnerabilities found. |
| `pnpm exec playwright test --workers=2` | 23 spec files, 288 cases passed across Chrome and Edge package targets in 1.8–2.1m. |
| Installed browsers · screenshot review | Chrome 158.0.8127.109 and Edge 159.0.4402.55 loaded each packaged extension via CDP `Extensions.loadUnpacked`; 32 screenshots (all five categories, EN/ZH, six viewport sizes) captured under `.output/settings-review/branded/`, no page errors. |

Coverage reshaped:

- New `settings-shell.spec.ts` covers five exact categories/active heading/panel, dynamic mode and selection notes, local style preview with target linkage and no external request, a style draft surviving category/locale/target changes, Save/Discard/toast, a real settings conflict that retains the draft and succeeds on retry, and Discord permission denial without saving access.
- New `settings-layout.spec.ts` covers 2560×1440, 1920×1080, 1440×900, 1280×720, 1024×768 and 390×844 (exact content widths, sticky chrome, start-aligned nav icons/labels, mobile nav scroll), all five mobile categories without overflow, keyboard tab order/navigation, a 390×480 scrollable provider dialog, initial field focus and focus return on Escape.
- `context-settings.spec.ts` now covers Sites & permissions Discord mark/switch, experimental off-by-default, context-site focus link, pending marker, invalid/valid limits, locale persistence and a packaged grant/revocation chain that recomputes both the Context status and Discord site note (including revocation).
- `customization-settings.spec.ts` uses the style tab group, custom instruction validation (342 CJK characters / 1024-byte limit), preview-linked save, hidden custom field after selecting Literal, locale and persisted style for the next translation task.
- `translation-settings.spec.ts` covers targets/mode/Universal across restarts, multi-Provider add/edit/redaction/remove and default selection, the real provider management dialog, long names/paths at 320px, disclosure, provider permission denial and host-access feedback.
- `setup-settings.spec.ts` covers cross-category setup guidance actions and focus targets, the real Provider dialog, localized guidance, shortcut refresh in both locales, and the setup-complete confirmation title.
- The former 312-line `provider-and-shortcut-settings.spec.ts` is split into `provider-settings.spec.ts`, `shortcut-settings.spec.ts`, shared `provider-server-fixture.ts` and `settings-helpers.ts`. Page-shortcut capture/duplicate/timeout, localized keyboard assignments, browser addresses and routed shortcut behavior are retained. `locale.spec.ts` adds the new gateway title; `bringToFront()` avoids Chrome background-tab rAF throttling when Options is tested alongside Popup.

Visual comparison evidence:

- Prototype geometry at 1440: h1 x=440.5, y=86, w=760, h=38; sidebar 216px. Actual configured page measured h1 x=440.5/y=86/w=760; sidebar 216px. At 1024 the content width is 742.765625px; at 390 it is 343px (main 375 after stable gutter).
- Actual provider summary rows match the prototype at y=148/211/261/311; shortcut rows match at 148/198 and the page-shortcut row at 271; the context h2/status/pair align at 148/251.6/307.8. The prototype language page's h2s, style row, preview, Save style button and rows match at 148/386/591, 517 and 628 in the same measurement run.
- Review states included empty/initial setup, configured EN and ZH, both locales for all five categories, six widths, provider long text and invalid fields at 320, provider permission denied (ZH), Discord denial, recovery error and a real conflict with pending state. Conflict and denial captures are emitted by `settings-shell.spec.ts`; the long-text, recovery and provider-denied captures come from the other Settings specs. Prototype was inspected from `settings-polished.html` at the same six sizes in Chromium; actual Chrome and Edge captures are in `.output/settings-review/branded/`.

Limits and boundaries:

- This is synthetic extension evidence. Provider access success and connection tests use the loopback host fixture; Discord grant/revocation linked states use the packaged `setDiscordGrant` fixture; Discord denial uses a mocked `permissions.request`. No live Provider traffic, real browser consent prompt, live Discord composer test, screen-reader audit or full branded compatibility matrix was run for this UI pass.
- For the ready-state branded screenshots, disposable extension copies had host permissions granted so both the Discord switch and Provider access could show their granted states without a prompt. Production manifests and permissions were not changed.
- No new archive, Git commit, push, store submission or release claim was made. The earlier review archives remain stale.

Source-size record after the refactor: 163 handwritten TS/TSX/JS/CSS files under src/entrypoints/tests; zero files above 300, zero above 500, no extension entrypoint above 100 (largest 33 lines). `Options.tsx` is 289 lines; the six Settings CSS files are 75–281 lines after the post-Prettier split. P7-06 is closed.

## Universal notice auto-dismiss · 2026-12-15

Owner-requested follow-up: non-blocking Universal notices auto-dismiss after 6,000ms; placed Preview and working states stay open. `src/ui/UniversalControls.tsx` exposes `universalNoticeLifetimeMs = 6_000` and closes through the existing gap-focusing close path. No runtime wire/lease/Undo logic changed.

| Check | Result |
| --- | --- |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed (after the change). |
| `pnpm test`, `pnpm test:integration` | 194 unit, 84 integration passed. |
| `pnpm exec playwright test --workers=2` | 290 passed across Chrome and Edge in 2.1m (145 per target). |
| `pnpm build:chrome`, `pnpm build:edge` | Both passed. |

New `universal-layout.spec.ts` case: successful translation shows `Draft translated.`, it disappears in <10s, focus remains in the editor, the Undo button is no longer in the accessibility tree, then the browser-level `undo-translation` command restores the original draft (`Original draft restored.`). Existing Preview layout/confirmation and no-room tests still pass, confirming Preview remains open. Screenshot/synthetic only; no live Provider or branded rerun was needed for this small change.

## Repeated IME translation readiness · 2026-12-15

Owner-reported bug: after the first translation, typing another IME draft and using the shortcut showed the ready hint until blur/refocus. Root cause was Chromium marking Windows Microsoft Pinyin's real `compositionend` as untrusted while readiness only cleared on trusted events. `src/website-integration/universal/composition-readiness.ts` now accepts targeted `compositionend` as the end signal; trusted start/update and explicit invocation gating remain.

New `universal-dispatch.spec.ts` regression (fails before the fix, passes after): first translation is applied; the field is edited and a new CDP IME composition starts; Translate is still blocked with `Finish typing or refocus this field, then use Translate again.` and zero extra requests; after `Input.imeSetComposition({text:''})` (untrusted compositionend) a second Translate immediately sends the second draft with no blur or extra key press.

| Check | Result |
| --- | --- |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed. |
| `pnpm test`, `pnpm test:integration` | 194 unit, 84 integration passed. |
| `pnpm exec playwright test --workers=2` | 292 passed across Chrome and Edge in 2.3m (146 per target). |
| `pnpm build:chrome`, `pnpm build:edge` | Both passed. |
| `pnpm audit --audit-level=high` | No known vulnerabilities found. |

Limits: this uses synthetic CDP composition (`compositionend.isTrusted === false`, matching the recorded Windows behavior) rather than a new live Windows IME/branded run. Accepting an untrusted end event means a page script that fabricates `compositionend` during real composition could clear readiness; explicit user invocation, one-use claims and the remaining focus/revision/scope checks still gate requests. Source scan remains 163 handwritten TS/TSX/JS/CSS files, zero >300, zero >500; `composition-readiness.ts` remains below the threshold.

## Provider test latency · 2026-12-15

Owner-requested display: successful Provider connection-test outcomes include a non-negative integer `latencyMs` measured by the worker around the fixed test request. `ProviderConnectionTest` renders localized `Latency: N ms` / `延迟 N ms` beside the success message and clears it for a subsequent test/failure/cancel.

- Unit: `provider-test-service.test.ts` accepts the new success shape and asserts an integer latency >= 0.
- E2E: `provider-settings.spec.ts` asserts `/^Latency: \d+ ms$/` after English success, zero latency nodes after an authentication failure, and `/^延迟 \d+ ms$/` after switching to Chinese and retrying; the final screenshot includes the Chinese latency.
- `pnpm test` 194 passed; `pnpm test:integration` 84 passed; `pnpm exec playwright test --workers=2` 292 passed across Chrome and Edge (146 per target, 2.0m); `pnpm build:chrome`, `pnpm build:edge`, format, lint, typecheck and audit passed.
- This is synthetic loopback latency, not a live Provider benchmark. The UI clears latency when a new test starts (including cancelled runs), so no stale timing remains.

Source-size note unchanged: 163 handwritten TS/TSX/JS/CSS files, zero >300, zero >500, no entrypoint >100. The added CSS is a few lines in the existing settings-provider stylesheet.

## Instagram direct-message adapter · 2026-12-15

Owner request and scope are recorded in [INSTAGRAM_DM_ADAPTER_PLAN.md](../development/INSTAGRAM_DM_ADAPTER_PLAN.md) and [ADR-011](../architecture/ADR/0011-instagram-direct-message-adapter.md). The implementation adds a pure dedicated-site registry, exact site grants, settings schema v9 and an Instagram DM Lexical adapter. Conversation context is always omitted and selection translation fails closed for Instagram.

- Unit `tests/unit/dedicated-sites.test.ts`: exact Discord/Instagram route acceptance and rejection (inbox, requests, lookalike host, HTTP, malformed thread id), enabled-site lookup and host permissions. `settings-v6-migration.test.ts` additionally reads v8→v9 with Instagram off and rejects a v9 record missing the flag.
- Integration `settings-site-access.test.ts`: same-revision Discord and Instagram grant/revoke views are published once and deduplicated. `site-grant-settings.test.ts`: enabling Instagram without its grant returns `SETTINGS_UNAVAILABLE` with no write; a granted Discord enable returns siteGrants `{discord:true, instagram:false}`; after grant, enabling Instagram reports both true at revision 2.
- New fixture `tests/fixtures/instagram-dm/` mirrors the two live pagelets, one Lexical-compatible composer (`data-lexical-editor`, `role=textbox`, `<p><span data-lexical-text>`), windowed inert message rows with a context sentinel, and a `div[role=button]` Send control. Its host model accepts delayed `beforeinput insertReplacementText` edits and counts Send clicks, Enter keys and submit events.
- New `tests/e2e/instagram-dm.spec.ts` (3 tests × Chrome/Edge): instant-replace and preview-before-replace flows translate the focused draft, send empty context even when experimental context is on, never include the transcript sentinel, undo via browser command, and keep Send clicks/Enter/submit at zero. A site-gating test proves Instagram needs both the saved switch and its grant. `context-settings.spec.ts` covers the new Instagram row/description/grant copy; `settings-shell.spec.ts` proves a denied request names `https://www.instagram.com/*` and leaves the switch off.
- Final gates after the adapter: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (199 unit tests, 16 files), `pnpm test:integration` (85 tests, 12 files), `pnpm exec playwright test --workers=2` (302 passed, 151 per Chrome/Edge target, about 2.0m), `pnpm build:chrome`, `pnpm build:edge`, and `pnpm audit --audit-level=high` all passed. Source scan: 171 handwritten TS/TSX/JS/CSS files, 23,060 lines, 0 >300, 0 >500, 0 entrypoints >100; two files at exactly 300. The previous 163-file baseline was restored below the threshold by extracting `site-grant-settings.test.ts` out of `settings-runtime.test.ts`.

Live installed Edge 159.0.4402.55 check on the owner's signed-in 1:1 DM thread, after reloading the final `.output/edge-mv3` build and enabling Instagram from Sites & permissions: the browser prompt requested only `https://www.instagram.com/*` and was allowed; the Saved row showed the draft-only description. With the composer focused and its unsent Chinese draft intact, the browser Translate command (Ctrl+Shift+9) replaced the draft with an English translation and showed `草稿已翻译。`; Ctrl+Shift+8 restored the exact original text and showed `已恢复原稿。`. The message list was unchanged before/after, no Send click or Enter key was issued, and the toast did not become a message. The setting remains enabled and granted for the owner.

Limits: live verification was one Edge 159 1:1 thread, not a full matrix; Chrome/Edge coverage otherwise uses the packaged synthetic fixture. The live page's message-list DOM was inspected read-only, but the adapter never reads its content. Same-tab thread switching retains the existing Chromium sender-URL limitation (reload may be required); reply-active composer structure and group threads were not live-verified; the adapter supports only one plain single-line Lexical paragraph; Instagram selection translation and context capture are not implemented. No new manifest permission or dependency was added.

## Live translation style check · 2026-12-15

The owner asked whether the built-in and custom translation styles actually change output. Method: with the final `.output/edge-mv3` build in installed Edge 159.0.4402.55, target English, Instant Replace, no text selection, and the same signed-in Instagram DM, a synthetic Chinese sentence replaced the unsent draft via the focused Lexical composer. For each style the Options style control was selected, saved (`风格已保存。`), the saved option verified selected, then Translate (`Ctrl+Shift+9`) was run from the Instagram tab; the result was read from the composer and Undo (`Ctrl+Shift+8`) restored the exact sentence before the next style. No message was sent.

Draft A: `拜托啦，周末能来帮我搬一下家吗？结束我请你吃火锅！`

| Style | Observed output |
| --- | --- |
| Natural | Pretty please, could you come help me move this weekend? I'll treat you to hotpot when we're done! |
| Casual | Please, could you come help me move this weekend? I'll treat you to hot pot when we're done! |
| Friendly | Pretty please, could you come help me move this weekend? I'll treat you to hotpot when we're done! |
| Playful | Pretty please, could you come help me move this weekend? I'll treat you to hotpot when we're done! |
| Professional | Please, could you come help me move this weekend? I'll treat you to hot pot when we're done! |
| Literal | Please, could you come help me move this weekend? When we're done, I'll treat you to hotpot! |
| Custom (pirate captain) | Ahoy, matey! I beseech ye, shipmate, might ye come lend a hand with me moving this weekend? Once the deed be done, I'll treat ye to a hot pot! Anchor's aweigh! |

Draft B: `明天下午三点的项目会议你会来吗？我想和你核对一下预算。`

| Style | Observed output |
| --- | --- |
| Natural | Will you come to the project meeting at 3 p.m. tomorrow? I'd like to go over the budget with you. |
| Casual | Will you be coming to the project meeting tomorrow at 3 p.m.? I'd like to go over the budget with you. |
| Friendly | Will you be able to join the project meeting tomorrow at 3 p.m.? I'd love to go over the budget with you. |
| Playful | Will you be coming to the project meeting at three tomorrow afternoon? I'd like to go over the budget with you. |
| Professional | Will you be coming to the project meeting tomorrow at 3 p.m.? I'd like to go over the budget with you. |
| Literal | Will you come to the project meeting at 3 PM tomorrow? I'd like to go over the budget with you. |

The custom instruction was: `Translate in the style of a dramatic 18th-century sea captain. Begin with "Ahoy, matey!" and end with "Anchor's aweigh!" Address the listener as "shipmate". Keep every fact and the request intact.` It changed the output unmistakably. By contrast, the built-in results were not reliably distinct: on Draft A Natural, Friendly and Playful were identical, and Casual and Professional were identical; on Draft B Casual, Playful and Professional were identical, while Friendly changed wording and Literal differed only in `p.m.` versus `PM`/word order. Style save/selection and the Provider/translation route are working (the custom case proves the path); the current wording of the built-in style instructions is too weak for the live model to apply consistently. This is an observation and a follow-up candidate, not a code change in this check.

After the check, the owner's original draft was restored and the Natural style was reselected. The test custom guidance remains stored in the custom style field because the Settings UI has no clear-custom-guidance action; it is inactive while Natural is selected. Results are also in `.output/instagram-style-review/results.json`. No style/prompt code changed.

## Strengthened translation styles · 2026-12-15

The owner approved optimizing the style prompt after the prior live matrix showed weak built-in distinction. `src/translation/styles.ts` now has rewritten, more directive instructions for all six built-ins plus a stronger custom-guidance instruction; `prompt-composer.ts` labels the `Requested style — <name>:` block and adds a mandatory-style line that tells the model the output must be recognizable as the requested style rather than a neutral default. `stylePromptVersion` is now 2. `tests/unit/prompt-composer.test.ts` was updated for the new phrases, label and version.

Live check after rebuilding and reloading final `.output/edge-mv3` in the same signed-in Edge Instagram DM: same procedure as the earlier matrix (two synthetic drafts, target English, Instant Replace, no selection, save style, Ctrl+Shift+9, read result, Ctrl+Shift+8 restore; no sends). All outputs clearly diverged across styles on both drafts, and custom pirate guidance still worked.

Draft A: `拜托啦，周末能来帮我搬一下家吗？结束我请你吃火锅！`

| Style (prompt v2) | Observed output |
| --- | --- |
| Natural | Would you be able to help me move this weekend? I would be happy to treat you to hot pot once we have finished. |
| Casual | Hey, could you come help me move this weekend? I'll treat you to hot pot when we're done! |
| Friendly | Pretty please—would you be able to come help me move this weekend? I’d love to treat you to hot pot when we’re done! |
| Playful | Pretty please — could you come help me move this weekend? Once we're done, hot pot's on me! 🍲🙂 |
| Professional | I would greatly appreciate your help with my move this weekend. If you are available to assist, I would be pleased to treat you to hot pot once we have finished. |
| Literal | Please, on the weekend can you come help me move house? When it ends I’ll invite you to eat hot pot! |

Draft B: `明天下午三点的项目会议你会来吗？我想和你核对一下预算。`

| Style (prompt v2) | Observed output |
| --- | --- |
| Natural | Will you be coming to the project meeting at 3 p.m. tomorrow? I’d like to go over the budget with you. |
| Casual | Are you coming to the project meeting at 3 tomorrow afternoon? I wanna go over the budget with you. |
| Friendly | Would you be able to join the project meeting tomorrow at 3 p.m.? I’d love to go over the budget with you. |
| Playful | Are you coming to the project meeting tomorrow at 3 p.m.? I’d like to go over the budget with you — don’t worry, the numbers promise to behave. 🙂 |
| Professional | Will you be attending the project meeting tomorrow at three o'clock in the afternoon? I would like to review the budget with you. |
| Literal | Will you come to the project meeting at three tomorrow afternoon? I want to check the budget with you. |
| Custom (pirate captain) | Ahoy, matey! Will ye come to the project meeting at three o’clock tomorrow afternoon, shipmate? I wish to go over the budget with ye. Anchor’s aweigh! |

Conclusion: the strengthened prompt makes every built-in style visibly distinct on both live drafts; custom guidance remains clearly effective. This is one live sample per style/draft on the owner's Edge 159 1:1 DM, not a statistical guarantee for all drafts or models. No message was sent. The original draft and Natural style were restored after the check; the pirate custom guidance remains stored in the custom field and inactive. Results: `.output/instagram-style-review/results-v2.json`.

Final gates after this prompt change: format:check, lint, typecheck, 199 unit, 85 integration, 302 E2E (Chrome + Edge, 151 per target, 2.2m), both builds and audit passed. Source scan: 171 files, 23,060 lines, 0 >300, 0 >500.

## Instagram conversation context · 2026-12-16

Owner request: Instagram direct messages should also support reading chat context. Implemented on `feature/instagram-context` while the 0.1.0 package is in Microsoft Edge Add-ons review; the submitted 0.1.0 package, release, and live GitHub Pages privacy policy remain unchanged.

The new `instagramDirectContext` resolver uses the shared ConversationResolver and captureConversation pipeline. When the default-off experimental context switch is on and both limits are non-zero, an explicit whole-draft Instagram translation reads currently mounted visible elements matching `[role="article"][aria-roledescription="message" i]` in the current `IGDMessagesList`; it returns recent text in chronological order within the shared message/token budget. It does not scroll/load older history, infer sender names, resolve quoted replies, or support selection context. Hidden, non-message, media-only and outside-list content is excluded. With context off or a limit at zero, shared capture returns omitted before enumeration and no message text is read. Roles are `unknown`; IDs are capture-local order labels.

Live structural check (no message text recorded in docs): the owner-authorized Edge 159 Instagram DM page was saved locally to `.output/instagram-live-dom.html` and analyzed read-only. It contained one `IGDMessagesList`, one composer pagelet and 9 mounted message articles; the message article was 37 ancestors below html, exceeding the shared 32-ancestor bound. That bound was raised to 64 (still fail-closed) so the shared reader could accept Instagram long-form text; an offline probe against the saved DOM returned all 9 candidates, 8 text bodies and skipped the one media-only article. No egress occurred.

New/changed coverage: `tests/unit/context-status.test.ts` (Instagram-active, both-off, both-enabled-ungranted, zero-limit statuses); updated `tests/e2e/context-settings.spec.ts` for general copy, Instagram context activation and permission-link focus; updated `tests/e2e/instagram-dm.spec.ts` with an opt-in context capture (message limit 3 selects Second/Third/Newest, excludes older/media/hidden/non-message/outside-list content), the unchanged draft-only mode with context off, and 30 added wrapper levels to lock the deep-ancestor fix; fixture extended with synthetic message, media, hidden and outside-list cases.

Final gates on the feature branch: `pnpm test` 203 unit (17 files); `pnpm test:integration` 85 (12 files); `pnpm exec playwright test --workers=2` 306 E2E (Chrome + Edge, 2.2m); `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm check:sizes`, `pnpm build:chrome`, `pnpm build:edge`, `pnpm audit --audit-level=high` all passed. Source scan: 173 files, 23,288 lines, 0 >300, 0 >500.

Limits: no live context-bearing request was sent to a real Provider; the resolver was checked against the saved live DOM and packaged synthetic E2E. No quoted-reply context, scrollback, sender attribution, or Chrome live check. Any merge would need a new version bump, refreshed privacy policy deployment and store listing before submission; do not send an update while 0.1.0 is under review without an explicit decision.

## Cloud installed-browser acceptance and executable agent contract · 2026-12-16

Branch `feature/cloud-acceptance-agent-audit` adds no production behavior beyond the inherited Instagram context branch. It makes the cloud acceptance and agent-context evidence executable.

- **Branded installation path.** The `branded-installed` GitHub Actions job builds and extracts both WZIP archives, installs Google Chrome and Microsoft Edge, then runs the full suite with `CHATDRAFT_TEST_BRANDED=1` and `CHATDRAFT_TEST_EXTENSION_ROOT=.output/install-root`. Fixtures use the brand project channel and CDP `Extensions.loadUnpacked` after removing Playwright's default extension disable flag; local Chrome 159 / Edge 159 runs passed 310/310. The Chromium `verify` job keeps its bundled-Chromium harness and adds JSON scenario proof.
- **User-visible scenario ledger.** `tests/scenario-manifest.json` accounts once for every E2E title (155 across 25 scenarios) and all 19 FR IDs plus NFR-001–003; NFR-004 is the documented non-scenario requirement. Unit tests compare it to live `playwright test --list` and PRD IDs. `scripts/verify-scenario-results.ts` verifies each title/project from Playwright JSON, rejects unmapped tests, and writes the 25-row browser evidence table. Added coverage includes install boot/manifest/popup -> Options, provider auth failure preserving the draft, too-long draft guidance, and Instagram non-collapsed selection fail-closed.
- **Executable agent context.** `AGENTS.md` is 3,773 B + generated `pnpm agent:context` 2,390 B (1,365 `cl100k_base` tokens) versus the old 303,856 B / 65,654-token start set. The context map classifies all 82 Markdown records. `pnpm check:agent`, `check:imports`, `check:docs`, source-size tests and scenario-manifest tests enforce the contract; `pnpm verify:agent` runs the local sequence. See [AGENT_CONTEXT_AUDIT.md](../development/AGENT_CONTEXT_AUDIT.md).
- **Verification.** 234 unit / 24 files; 85 integration / 12 files; 310 Chromium E2E (2.3m); 310 real Chrome+Edge E2E from zip-extracted packages; format, lint, typecheck, check:sizes (191 files, 26,023 lines, 0 >300), check:imports, check:docs (82 docs), check:agent, both builds and check:audit pass. Hosted CI run [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086) passed both jobs on commit f27bb47 (Verify extension 3m42s; Installed Chrome and Edge acceptance 3m03s), with 25/25 scenarios and 310/310 executions in each artifact (Chrome 159.0.8154.58; Edge 159.0.4402.55).

- **Limits.** Cloud tests are synthetic: fixture pages replace Discord/Instagram, the Provider is loopback, and the tests use the documented fixture grant/command hooks. Native browser permission prompts, real Commands keystrokes, live-site behavior and real external Providers remain separate manual gates. Store installation is not automated. No live context-bearing request was sent to a real Provider.

## Automation-sync rule and structural drift guards · 2026-12-16

The owner added a standing rule that future AI-led changes keep automation current (`AGENTS.md`; change map in [CONTEXT.md](../agent/CONTEXT.md#automation-stays-current)). This follow-up changes no production behavior or release artifact; it adds contract checks and tests for structural automation drift.

- **New deliberate-drift tests.** `tests/unit/agent-contract.test.ts` now has 7 tests, adding cases for a `check:*` script missing from the gate registry, a gate moved out of its declared CI job, and scenario verification removed from both E2E CI jobs. `scripts/check-agent-contract.ts` reads workflow job blocks (not just the whole file), requires `node scripts/verify-scenario-results.ts` in both jobs, and requires every `check:*` package script to be registered.
- **Existing traceability retained.** Scenario-manifest tests still compare exact titles against `playwright test --list` and all 23 PRD FR/NFR IDs against scenario coverage or the NFR-004 exemption. The gate registry still proves all 15 gates are invoked by their declared CI job.
- **Results after rule.** `pnpm test` 237 unit / 24 files (3 new); `pnpm test:integration` 85 / 12 files; `pnpm exec playwright test --workers=2` 310 (155 titles × 2 projects); `pnpm test:e2e:branded` 310 from extracted ZIPs; both builds, static gates and `pnpm check:audit` pass. Context: 4,213 B AGENTS + 2,390 B generated = 6,603 B / 1,467 `cl100k_base` tokens.
- **Hosted verification.** Run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) on commit 1d71f77: both jobs green; each artifact reports 25/25 scenarios and 310/310 executions (Chromium harness Chrome 160.0.8195.19 for both targets; installed Chrome 159.0.8154.58 and Edge 159.0.4402.55 from extracted ZIPs).
- **Limits.** These guards prove wiring and traceability, not that a new behavior received a meaningful assertion; review judgment still owns that. Cloud tests remain synthetic fixture sites + loopback Provider; native permissions, real Commands, live sites/Providers and store install remain manual gates.

## Issue batch Q-01 – Q-09 verification · 2026-12-17

- **Structural and unit coverage:** settings schema v10 migration from v1–v9, invalid v10 matrix, custom style lookup and prompt-name exclusion, Popup allowlist/redaction, model-list URL derivation/fetch limits and safe error mapping, provider icon host/label/port/fallback mapping, shortcut browser detection and shortcut-test port source/matching/cleanup, style-sample 39-language resolution and fallbacks. Scenario manifest now tracks 26 scenarios / 161 selectors and 24 PRD requirement IDs (FR-020 added).
- **E2E fixture coverage:** rewritten customization flow (named styles, rename, edit guidance, delete selected fallback, Popup select and guidance redaction, destination focus), Popup 360px layout and preference read/write plus settings routes, Provider card layout/test/placeholders/Fetch models select/unauthorized fallback, browser shortcuts page read-only rows/copy/inline timeout/cancel/Esc/zh-CN, context copy and shared site marks, device-language samples with lang/dir/RTL/same-language note, Universal overlay ancestor clipping/fade/transform fixtures, Universal Mode default on with persisted off and v1 missing-field fallback off. All fixture tests run against both chrome-mv3 and edge-mv3 builds in the local E2E gate.
- **Evidence tiers:** automated Chromium-harness E2E and local fixture Provider are synthetic evidence; real Edge unpacked-device checks are recorded separately in `.workbuddy/handoff/evidence/` (real browser, real sites where stated, real Provider where a `DEEPSEEK_API_KEY` was available). Native browser permission prompts and Edge `edge://` opening behaviour are recorded as manual observations rather than asserted as fixture results.
- **Static gates:** `pnpm verify:agent` runs format, lint, typecheck, sizes, imports, docs links, agent contract, unit tests, both production builds, integration and full E2E; `pnpm verify:scenarios` validates the Playwright JSON against the manifest. Exact command results for this batch are in `.workbuddy/handoff/FINAL_REPORT.md`.
- **Audit rework (2026-12-17):** added regression coverage for Popup built-in style dirty/save/discard, initial custom-style helper note, model-list request cancellation on dialog close, and first-wave icon host boundaries (294 unit / 81 integration / 320 E2E via `pnpm verify:agent`; 294 = 290 batch tests + 4 icon boundary cases). Live re-verification of real Discord/Instagram overlays, physical shortcuts, real DeepSeek model discovery and Popup Save/Discard is recorded in `.workbuddy/handoff/evidence/live-audit/` and `.workbuddy/handoff/AUDIT_REPORT.md`.
- **Popup compaction follow-up (2026-12-17):** `tests/e2e/popup-layout.spec.ts` adds the Chinese popup no-scroll regression with Provider, target language, preview, pending Save/Discard and Custom empty state at 360×600, and checks layout in the existing popup test. The helper also asserts `#root`/`body` height does not exceed the panel height, so the action popup shrink-wraps short content without trailing blank space. Full `pnpm verify:agent` passes with 294 unit, 81 integration and 322 E2E (161 per project); real Edge evidence is in `.workbuddy/handoff/evidence/popup-compact/`.

- **Context reference notice follow-up (2026-12-17):** translation protocol v2 carries `contextCount` for Instant Replace; `tests/unit/task-manager.test.ts` covers a two-message effective context, and packaged E2E asserts `Chat context referenced (2 messages).` after Discord Preview Confirm, `(3 messages).` after Instagram context opt-in, and absence for context-off Instant Replace and Universal Mode with the context switch on. Unit 295 / 28 files and integration 81 / 13 files pass, along with format, lint, typecheck, source sizes, imports, docs links, agent contract and both builds. Local `pnpm verify:agent` reached E2E and hit Edge startup timeouts under the default fully-parallel local worker count; the failing specs passed when rerun individually, and the full E2E suite passed 322/322 with the CI worker count (`pnpm exec playwright test --workers=2`). Context-notice evidence is synthetic fixture E2E; no live-site or live-Provider run was made for this notice.

## Reply suggestions · 2026-12-17

Owner request (FR-021): experimental, default-off reply suggestions for dedicated Discord and Instagram composers. Plan and verification log: [REPLY_SUGGESTIONS_PLAN.md](../development/REPLY_SUGGESTIONS_PLAN.md). Frozen 0.1.0 artifacts, the Edge review submission and the live privacy policy remain untouched.

| Check | Result |
| --- | --- |
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | Passed. |
| `pnpm check:sizes`, `pnpm check:imports`, `pnpm check:docs`, `pnpm check:agent` | Passed; source sizes remain within the 300-line warning and 500-line hard limits. |
| `pnpm test` | 32 files, 334 unit cases passed. |
| `pnpm test:integration` | 14 files, 88 integration cases passed. |
| `pnpm build:chrome`, `pnpm build:edge` | Both MV3 packages passed with unchanged permission sets. |
| `pnpm exec playwright test --workers=2 "--reporter=line,json"` | 346 cases passed (173 per Chrome/Edge target, 3.0m). |
| `pnpm verify:agent` | Passed (exit 0); see `.workbuddy/handoff/evidence/reply-suggestions/verify-agent.log`. |
| `pnpm verify:scenarios` (explicit `--results test-results/playwright-results.json --label ... --out ...`) | PASS, 346/346 executions across the updated 29-scenario / 173-selector manifest. |

New coverage:

- Unit `tests/unit/reply-suggestion-{prompt,parse,task,editor}.test.ts`: reply-request prompt composition (context window, target language, style, optional previous suggestion, no-suggestion and no context leakage), strict parsing of direct and three distinct candidate outcomes with malformed/duplicate/truncated rejections, task protocol v3 (`operation`, `request`, `previousSuggestion`, `NO_CONTEXT`, terminal `suggestion-direct` / `suggestion-candidates`), and editor suggestion lifecycle (choose, commit, rephrase equality, edit invalidation, single-step Undo).
- Integration `tests/integration/reply-suggestion-settings.test.ts` and updated settings suites: schema v11 (`replySuggestionsEnabled` default false, `replySuggestionMode` default `choose-candidates`), v1–v10 migration, missing/invalid-field rejection, save/conflict paths and localized Options views.
- Packaged E2E `reply-suggestion-settings.spec.ts`, `reply-suggestions.spec.ts`, `reply-suggestion-failures.spec.ts`: dependency-disabled default-off settings and persistence in both locales; Discord three-candidate pick-only replacement and Cancel preservation; direct replacement, second-press rephrase carrying `previousSuggestion` (asserted at the fixture server request body), edit invalidation and Undo; Instagram DM context suggestions with zero sends; gate refusals without Provider egress (reply off, context off, No context), malformed replies preserving the request with retry, in-flight cancel, and no trigger in Universal Mode or on ordinary pages.
- Existing settings, shortcut, setup, popup, translation-runtime and locale specs were adapted to schema v11, protocol v3 and the third browser-command shortcut row `suggest-reply` (default `Ctrl+Shift+7`).
- Independent review rework (2026-12-17 evening): added the Experimental badge assertion to the Reply suggestions Experiments group in both locales; added an active Slate-selection regression proving reply suggestions still use the entire composer request; documented and covered whole-composer selection handling; Escape now dismisses an open candidate panel while focus stays in the composer (covered in the Discord candidate E2E); parser rejects invisible-only direct/candidate output; custom reply styles use reply-specific default-tone guidance.
- Supported-sites icon row follow-up (2026-12-17 evening): the Reply suggestions description uses generic copy without site names and shows the shared `Supported sites` row with Discord/Instagram `SiteMark` icons; `reply-suggestion-settings.spec.ts` asserts the accessible row, icon titles and absence of site names in the description in en-US and zh-CN. Verified with format, lint, typecheck, sizes, imports, docs, agent contract, 334 unit, 88 integration, both builds, full packaged E2E `346 passed` at `--workers=2` and `verify:scenarios` `PASS (346/346 executions)`.

Live evidence (installed Microsoft Edge 159.0.4402.55 with the rebuilt unpacked `.output/edge-mv3`, signed-in Discord server channel and Instagram 1:1 DM, real DeepSeek `deepseek-flash` provider) is kept untracked under `.workbuddy/handoff/evidence/reply-suggestions/` with `NOTES.md` and `ACCEPTANCE.md`. It covers Options zh-CN/en-US dependency guidance, enabling/switching/persistence, Discord candidate pick/replace/Undo, Discord direct replacement and rephrase, Instagram DM candidates/replace/Undo, gate hints with context or reply suggestions off, and full settings restoration with empty composers and no messages sent. Request-body-level assertions and all failure/race/Universal Mode boundaries remain fixture E2E evidence; the live run covers one Discord channel and one Instagram thread with synthetic request drafts only. Chrome live, IME, screen-reader and release-artifact checks were not repeated for this experimental feature.

## Batch 2026-12-18: Emoji finder, registry and settings expansion

### Automation recorded in this batch

The batch handoff records the following suite results; the docs-sync pass did not re-execute the suites (no build, Playwright or unit/integration rerun was run here).

| Layer | Command | Recorded result |
| --- | --- | --- |
| Unit | `pnpm test` | 36 files, 359 unit cases passed |
| Integration | `pnpm test:integration` | 14 files, 88 integration cases passed |
| Chrome fixture E2E | `pnpm test:e2e` | 175 cases passed on the Chrome project |

### Emoji finder coverage

- **Unit:** `tests/unit/emoji-finder-parse.test.ts` (strict parser: one emoji cluster per candidate, text-only bounded label, duplicates dropped, empty-result versus malformed failure), `tests/unit/emoji-finder-prompt.test.ts` (description-only prompt; no draft or context in the Provider message; empty and too-long description rejected), `tests/unit/emoji-finder-task.test.ts` (admission gating, candidate selection, caret insertion and one-use Undo).
- **E2E:** `tests/e2e/emoji-finder.spec.ts` on packaged fixtures: (1) finds an emoji from the description only, inserts at the caret and undoes once; (2) the companion button opens the panel and Escape returns focus without changing the draft. Scenario `emoji-finder` is registered in `tests/scenario-manifest.json` with its two E2E cases.
- **Registry and settings:** unit and integration suites cover the ten-site registry, exact-origin route predicates, per-site primary plus companion origins, schema v12 site preferences, settings rows, site marks, the context supported-sites icon row and the Emoji finder experiment settings group.

### Verification boundary (2026-12-18)

- The eight new dedicated adapters are in progress. Real Edge and real-Provider live acceptance for Telegram, X, Reddit, YouTube, Threads, and the expanded Discord DM/thread and Instagram comment surfaces has not been completed; fixture pages and the loopback Provider are the current evidence and must not be cited as live verification.
- **Fixture-only:** WhatsApp Web, TikTok and Facebook have no owner account in this batch; their adapters are covered by self-built fixture DOM only, with no real-page or account evidence. They are re-verified after the owner has accounts.
- Live evidence, when collected, uses synthetic descriptions and drafts and sends no message, comment, post or chat. New site adapters and their E2E fixtures must be registered in the scenario ledger before the corresponding requirement is marked covered.


### Live field-shape adaptation — 2026-12-19 (Owner-directed, Instagram only)

- Live Edge + real Instagram: the post comment composer is a plain `textarea` labelled 添加评论... and the Reels comment dialog opens an `input` with the same placeholder before Lexical takes over on focus. Comment discovery now accepts both labelled native fields (see `INSTAGRAM_COMMENT_LIVE_FIELD_PLAN.md`).
- Added `tests/e2e/instagram-comments-field.spec.ts` (2 packaged E2E cases: textarea post comment translate + omitted context + Undo; Reels input comment translate + never submitted). Scenario `instagram-comments` in `tests/scenario-manifest.json` lists both titles; the six pre-existing fixture cases are unchanged and pass.
- Live round (installed Edge, signed-in Instagram, real DeepSeek) covered post textarea translate → Undo, context omitted, selection translation → Undo, Emoji finder insert → Undo, reply suggestion refusal, and Reels comment translate → Undo. Undo works on both field shapes. This note does not replace the scenario report or branded run.

