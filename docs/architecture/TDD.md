# Technical Design Document

Status: proposed technical design at Phase 0. The [PRD](../product/PRD.md) controls product behavior. The [ADR index](ADR/README.md) identifies validation and owner decisions still needed. [API Contracts](API_CONTRACTS.md) defines candidate boundaries for the first experiments.

## Architecture

| Domain | Responsibility | Allowed dependencies |
| --- | --- | --- |
| Entry points and Extension Runtime | WXT wiring, trusted messaging, site injection, grant checks, Commands, cancellation and ownership across extension contexts | Public ports of the other domains. Wiring remains at the appropriate entrypoint. |
| Website Integration | Focus and editor identity, DOM and chat ownership, source snapshots, scoped collector, controlled writes and Undo | Owned DOM primitives and plain context/task contracts. Each site adapter owns its website assumptions. |
| Translation Core | Task and provider policies, language and style selection, context processing, Prompt Composer, OpenAI-compatible requests and SSE | Pure models and explicit transport/settings ports. The provider implementation uses Fetch with no browser DOM imports. |
| Product UI | Popup, options, onboarding and in-page status, Preview, Cancel and Undo | Localized display models and commands through the relevant orchestration client. Trusted settings UI uses a typed privileged settings port. |
| Infrastructure | Schema validation, local settings repository, permission and browser bridges, sanitized diagnostics and test infrastructure | Browser platform and low-level contracts. Business policy remains with the domain. |

Runtime composition connects the layers. Cross-boundary DTOs contain plain values, safe enums or stable IDs. Keep DOM references in the owning Content Script and secrets in trusted extension contexts. WXT entries stay small. Follow the file-level governance in [AGENTS.md](../../AGENTS.md).

### Toolchain

WXT and WXT-managed Vite, Chromium MV3, TypeScript strict, React, Tailwind, Zod, Chromium extension APIs, Fetch/ReadableStream, Vitest, Playwright and pnpm form the Phase 0 candidate. Use a maintained Node LTS and frozen pnpm lock in CI. Verify peer constraints, generated types, output and Node versions before committing an exact lock. [ADR-001](ADR/0001-stack-and-boundaries.md)

## Runtime and task ownership

- **Content Script.** Owns document and composer identity, the local input revision, IME, current task for a composer, ephemeral preview and valid Undo. Collect context only at the eligible user's translation action. Validate the editor twice, at trigger and immediately before a synchronous commit attempt. Keep keys and privileged fetch unavailable.
- **Worker and trusted extension pages.** The worker derives route identity from verified browser sender metadata, captures the default Provider and task settings, owns an AbortController for each live request, and verifies host permissions. Trusted pages present user-mediated settings and permission actions.
- **Coordination.** Scope task replacement to tab, frame, document instance and input identity. The content coordinator is the final authority for eligibility to write. Cancellation and completion are independently guarded on each side. Apply bounded timeouts in both contexts, invalidate uncommitted work on channel loss or worker restart, and let the user explicitly retry. Do not depend on an always-running worker. Prevent late events from appearing in another chat or a newer task. [ADR-002](ADR/0002-mv3-and-task-lifecycle.md)

| State | Expected transitions |
| --- | --- |
| Preparing | Scoped snapshot and context capture, then Requesting. No eligible editor or invalid readiness ends without sending a request. Context discovery failure leaves a draft-only task. |
| Requesting | Optional progress stays in memory. A complete verified response moves to Ready. Failure, timeout, disconnect or user cancel terminates. |
| Ready | Instant mode enters Committing if its guards pass. Preview mode enters Awaiting Confirmation. |
| Awaiting Confirmation | Explicit Confirm revalidates and may commit. Cancel, supersession, navigation, grants lost or stale editor invalidates the preview. |
| Committing | Site adapter applies and verifies the edit. A verified commit becomes Applied and may establish Undo. Rejected or unconfirmed writes never report success. Site support depends on evidence of safe editor behavior. |
| Applied / Cancelled / Failed / Stale | Terminal. Release task payloads as soon as possible. An independent volatile Undo record may remain after a verified commit. A retry starts a new task with a fresh snapshot. |

## Site integration

Use separate Discord, Telegram Web, Reddit, X, and WhatsApp Web adapters. Each resolves an eligible, currently focused composer to its own active conversation, including portal, virtual-list and re-render cases. Use an element lifetime ID and adapter-owned conversation identity, with an in-memory revision and composition state. A focus hint for a popup or command is usable only when its document and editor are independently proven current. For same-origin and cross-origin frames, ship only measured and granted routing. Restrict Shadow DOM support to the paths actually verified. When ownership is ambiguous, safeguards prevent mutation. [ADR-003](ADR/0003-website-adapters.md)

Use normal editing semantics verified for the host editor. A property assignment can leave a controlled framework state stale. Choose a per-adapter strategy and confirm persistence after host re-render, subsequent edits and exact restoration. Undo requires same node, conversation, unchanged replacement text and revision, trusted lifecycle and permission. Never simulate submission. [ADR-007](ADR/0007-draft-write-and-undo.md)

## Context and prompts

1. **Collect.** Return scoped, visible message data available in the active conversation plus a locally resolved quote when known. Normalize bounded plain text, ordering, and role only if reliably known. No arbitrary page-wide text reads, unattended scraping, external links, virtual scroll forcing or background history.
2. **Process.** Deduplicate, prioritize the quote, apply message count and bounded token allocation, and re-emit in chronological order with an explicit quote marker. Keep untrusted chat separated. Preserve draft as its own complete field. Display the selected context in Preview.
3. **Compose.** Use fixed translation instructions, a stable style ID and versioned style rule, resolved target, and separately encoded draft and context data. Provider schemas receive bounded strings without tools. Validate plain-text output and scope independent of original-language identification. [ADR-005](ADR/0005-context-and-token-budget.md)

Stable built-in IDs map to immutable-by-user, English instruction definitions whose changes are reviewed and versioned. Natural preserves idiomatic meaning and tone. Casual uses relaxed everyday phrasing. Friendly adds approachable warmth within the source intent. Playful allows light expressive language without inventing jokes or claims. Professional favors clear courteous work phrasing. Literal favors source structure and terminology where understandable. Localized display labels are separate. A bounded custom style stays in its own record and cannot alter structural rules, tools or built-ins. Pure prompt fixtures cover each style and injection delimiters. Bilingual reviewer cases use meaning, tone, terminology and instruction-adherence rubrics. [Verification](../quality/TESTING.md)

## Provider and errors

MVP routes each task to one selected trusted OpenAI-compatible profile. Build a Chat Completions request from a validated endpoint, model, explicit dialect behavior and bounded parameter mapping. Do not retransmit credentials on redirects. Capture Provider configuration and target/style/mode at start, with live authorization checks for revocation. Leave request shape, user-facing transport policy and explicit capabilities traceable to Phase 1 results. Provider selection and versioned storage are independent from adapters. [ADR-004](ADR/0004-provider-and-streaming.md)

Read byte streams with a streaming UTF-8 decoder, a bounded SSE parser and a completion validator. Handle multichunk data, comments, CR/LF forms, malformed data, errors and blank streams. Terminal events and usable output are separate proof obligations. Distinguish network, credential, permission, Provider, stream, validation, cancel, timeout and stale failures. Send stable error codes outward. No raw endpoint bodies, headers, user content or network exceptions enter logs or copy. An allowlisted diagnostic status class can remain transient.

## Storage and settings scope

Keep persistent configuration in trusted `chrome.storage.local`: schema version and revision, UI locale, chosen target, mode, built-in/custom style choice, context controls, Provider list and default ID. Keep credentials out of unprivileged models. Use one owner for validation, mutation and migration. Memory stores active task, draft, transcript excerpt, translation and Undo. Treat these values as disposable across context loss. The initial settings resolution is system defaults followed by validated global values. Keep site and per-input overrides out of the schema until a requirement exists. Provide one resolver and an explicit extension point in design, with stable global settings and opaque Provider/style IDs enabling a future additive migration. [ADR-006](ADR/0006-settings-and-api-keys.md)

## Permissions and privacy

The approved host scope and data disclosure drive the manifest and UI. Design for fixed site origins, user-initiated optional grants, revocation, targeted content injection, HTTPS-provider policy and cross-origin fetch from the worker only. Enforce normalized endpoints and sender identity, gate trusted storage, capture minimum context and release payloads. Measure exact permissions on both browsers. [ADR-008](ADR/0008-permission-strategy.md) · [Privacy](../security/PRIVACY.md)

## Localization

A shared i18n module owns English and Simplified Chinese catalogs, stable key types, fallback, interpolation, pluralization and number/date formatting. The trusted settings boundary stores one locale selected by the user and publishes a safe preference update to all started interfaces. Use subscriptions to update accessibility names, status, dialogs and overlays in place, keeping task state and draft independent. Keep request style rules, target language and automatic source interpretation separate from UI locale. Keep browser-owned chrome and manifest metadata within browser limitations. [ADR-009](ADR/0009-application-localization.md)

## Verification

Use deterministic core tests, browser fixture integration, actual browser extensions in both brands, all five live website checks, and explicit Provider integration. Require both scoped trust-boundary tests and negative write/Undo tests before support claims. [Testing](../quality/TESTING.md) · [Compatibility](../quality/COMPATIBILITY.md) · [Benchmarks](../quality/BENCHMARK.md)

## Approved scope update · 2026-12-14

The [PRD amendment](../product/PRD.md) closes the product decisions. For FR-007, trusted Provider policy accepts HTTPS and explicitly configured HTTP loopback, with independently enforced destination and valid disclosure on every egress. For FR-015, persist one opt-in Universal Mode boolean in trusted global settings. New or older valid settings that lack the field use `false`. A locale-safe preferences route exposes the boolean without distributing credentials and a disable event invalidates generic work in every active document.

Extend Website Integration with a generic focused-editor capability built on the existing local snapshot, revision, safe write and Undo primitives. Runtime selects the eligible dedicated integration or the generic path. The generic path has no context collector and accepts only browser-accessible, writable and nonsensitive fields. Translation Core receives an empty context for that path and remains unaware of its DOM or site. Retain the approved dedicated site contexts. See [Provider transport](ADR/0004-provider-and-streaming.md), [permissions](ADR/0008-permission-strategy.md), and the [Universal Mode proposal](ADR/0010-universal-input-translation.md).

## Phase 2 scaffold proposal - 2026-12-14

The [Phase 2 module plan](../development/PHASE_2_MODULE_PLAN.md) proposes a storage-only WXT package, a versioned settings record behind a trusted worker, and two localized pages. It verifies redacted subscriptions, sender validation and revision-safe updates with a minimal language control in Options. Phase 6 owns the complete settings and onboarding experience. See the [Phase 1 observations](../development/PHASE_1_VALIDATION.md) for the remaining browser, site, Provider and storage questions.

## Implemented Phase 2 slice - 2026-12-14

The WXT worker composes the trusted storage wrapper, settings store and scoped runtime ports. Options is the sole locale mutation client. Both pages consume redacted views and share typed locale catalogs. Both production manifests declare only storage. Universal Mode defaults off in the internal record. The [implemented contracts](API_CONTRACTS.md) and [verification report](../development/PHASE_2_VERIFICATION.md) record the exact boundaries and results.

## Implemented P3-01 Provider slice - 2026-12-14

The OpenAI-compatible Provider composes endpoint, deadline, SSE and completion modules. A trusted authorization port approves the exact configured destination. Only a validated `stop` and framed `[DONE]` produce completion. DeepSeek HTTPS and local Ollama each passed one synthetic translation through this transport. The production runtime still composes the Phase 2 settings path. The next core proposal adds task ownership and prompt composition. [Provider verification](../development/PHASE_3_VERIFICATION.md) · [P3-02 proposal](../development/PHASE_3_CORE_PLAN.md)

## Implemented P3-02 Translation Core - 2026-12-14

The task manager owns one volatile request per tab, frame, document and composer. It handles supersession, progress, cancellation, deadlines and sanitized results through the injected Provider. Completion provides text validated by the Provider. Preview also receives the frozen conversation projection used in the request. Later browser routing validates the sender and maps identities to the local editor before dispatch or any draft write.

The core accepts plain conversation data. The composer keeps canonical target and versioned instructions in the system message. It encodes the draft, selected context and bounded custom guidance separately in the user data. Default style stays Natural. Plan capacity before selecting context, preserve the draft intact and record limits in ADR-005. The task manager and composer have no browser integration and are exercised by pure tests and actual HTTP transports. [Implemented contracts](API_CONTRACTS.md#implemented-p3-02-translation-core) · [Verification](../development/PHASE_3_VERIFICATION.md#p3-02-translation-core-verification)

## Implemented P4-01 editor primitives - 2026-12-14

Website Integration provides local native textarea and restricted plaintext edit operations. A session owns the editor binding, conversation visit and revision. A transaction accepts a complete current Instant result or an explicitly confirmed Preview, verifies authorization and intact draft state, and confirms the edit with the host before exposing one-use Undo. The operation is fixture-verified under native, controlled React and IME conditions. Runtime owns browser provenance and gives site adapters responsibility for authoritative host proof. [Editor contract](API_CONTRACTS.md#implemented-p4-01-local-editor-contract) · [P4-01 results](../development/PHASE_4_EDITOR_PLAN.md#implementation-and-verification)

## Implemented P4-02 and P4-03 local integration · 2026-12-14

The conversation collector takes a local editor snapshot and a site-proven visit and transcript. The collector bounds candidates and text traversal and projects whole visible messages with one verified quote into the existing core contract. Translation Core owns ordering, quote priority and final model budgeting. A generic invocation binds its exact regular document and focused editor using live authorization supplied by a coordinator. Metadata screening precedes draft reads. The local binding produces an omitted context and shares native editing, revision, replacement and Undo guards with the dedicated path. A lease loss terminates its local lifetime and the future runtime uses that signal to cancel corresponding work.

The fixture suites exercise the implemented local contracts in both branded browsers. The production background still composes protected settings. The [P4-04 proposal](../development/PHASE_4_RUNTIME_BRIDGE_PLAN.md) is the next test-only worker and document integration. [Local contracts](API_CONTRACTS.md#implemented-p4-02-and-p4-03-local-contracts) · [Verification](../development/PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## Implemented P4-04 runtime channel · 2026-12-14

The test MV3 entry composes the translation worker, a guarded content connection, and the existing Provider and editor transaction implementations. The worker grants bounded one-use invitations from trusted browser scope. The editor starts after admission and keeps local ownership through commit, Preview and Undo. The task manager owns requests, streams and deadlines, and the Provider checks the exact destination before egress. A lost port cancels worker work and removes local Preview and Undo state. Production requires verified browser permissions, configured task settings, native invocation and first-transfer disclosure. [Wire contract](API_CONTRACTS.md#implemented-p4-04-translation-port-contracts) · [Fixture verification](../development/PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

## Packaged Provider access · 2026-12-14

Options owns the optional host grant gesture. Trusted runtime checks the selected Provider revision, exact normalized endpoint, local confirmation and browser grant. The storage layer owns an additive v3 migration and atomic configuration mutations within the protected envelope. The translation engine continues to consume an injected destination authorization interface. Production still requires a Commands-to-editor route and active-task invalidation on navigation, settings change or permission loss. Initial composition state is unknown when a fresh script cannot establish it before reading the editor. [v3 contracts](API_CONTRACTS.md#implemented-v3-provider-access-settings) · [Native activation evidence](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#native-activation-evidence)

## Packaged Universal Mode · 2026-12-14

The worker composes browser Commands, temporary top-level access, document identity and the existing translation port. The isolated entry composes a metadata-only composition tracker with Website Integration's focused-editor gate. An explicit command can prepare an editor with unknown readiness. The next explicit command can claim a verified idle editor. After admission, the bridge captures one draft and invokes the existing Translation Core and exact Provider gate. The local editor owner retains cancellation, result validation and write authority.

The in-page controls render localized status, Preview, Cancel and Undo in a closed shadow tree. Status changes preserve ordinary editor focus, and keyboard cancellation returns focus when the user came from the original editor. Translation settings and permission changes invalidate affected work. A locale-only change updates the view while the task continues. Popup routing, other frames, site-specific context and authoritative confirmation for site-managed editors have separate paths and acceptance. [Runtime contracts](API_CONTRACTS.md#implemented-packaged-universal-mode) · [Verification](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

## Style and context preference ownership

The v4 settings envelope persists a stable style identifier, optional custom guidance and bounded context limits. Translation Core owns guidance validation, style instructions and context limits. Trusted Settings owns preference validation, migrations and revisioned writes. Options receives the customization view. Popup and the isolated document keep their existing scopes. The runtime resolves the selected style when starting a task. Dedicated collection uses the stored context preferences after the site proves conversation ownership. Universal Mode supplies an empty context. [Verification](../development/PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md)

## Local host-managed Discord writer

Website Integration composes a document-owned host edit lease with a bound editor session. Discord prepares one checked cancelable `beforeinput`. The session owns dispatch, observations and revision. DraftTransaction consumes the resulting bounded proof and issues a single-use Undo token for an unchanged verified draft. Production routing still needs the dedicated grant and authenticated site matrix. [ADR-007](ADR/0007-draft-write-and-undo.md#local-asynchronous-host-receipts) · [File-level dispatch plan](../development/PHASE_5_DISCORD_PACKAGED_PLAN.md)

## Implemented Discord server-channel package path · 2026-12-14

The dedicated path uses Settings v5 with Discord disabled by default. The trusted worker independently verifies the saved site choice, current exact Discord origin grant, selected Provider entitlement and disclosure, request sender, top-level server-channel route and current document invitation. Website Integration owns Discord channel and transcript resolution and composes the existing transactional Slate writer, host lease and Undo. Translation Core receives only the draft and the bounded effective context supplied for the explicit dedicated request. The Preview exposes that effective context read-only. Universal Mode retains its ordinary-editor boundary and sends no chat context. Automated fixtures pass; installed-package site acceptance is still open. [Verification](../development/PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Provider connection test and page shortcuts · 2026-12-15

The trusted worker may test any saved Provider revision after an explicit Settings action. It reloads the credential locally and sends one fixed synthetic request through the existing Provider transport with no draft or conversation context. The endpoint must be disclosed and its host grant current. Results contain only a sanitized status category; a successful result also includes a non-negative integer latency for that fixed request, never response content. Cancellation, Provider edits, permission changes and Options disconnect abort the test. The prompt and response are not persisted or logged. The default Provider used for translations remains unchanged by testing.

Settings schema v6 stores optional Translate and Undo page shortcuts. Old v5 records migrate with both unset. The domain validates a narrow, distinct `Ctrl+Alt+Shift+letter` chord. The content listener matches trusted non-composing key events for the focused eligible editor in an already authorized document. Runtime rechecks the tab, frame, document, URL and lease before dispatch. Existing Chromium Commands remain browser-managed. Packaged Settings checks pass. The complete translation request through an armed page shortcut remains unresolved. [Contracts](API_CONTRACTS.md#provider-connection-tests-and-page-shortcuts--2026-12-15) · [Plan](../development/SETTINGS_TEST_CONTROLS_PLAN.md)

## Instagram DM adapter and multi-site settings · 2026-12-15

Instagram direct messages enter through the same explicit `dedicated` translation path and shared editor/task stack as Discord; no second wire path is added. A pure dedicated-site registry owns URL and entitlement lookup. `site-access` asks the browser for one exact optional host per toggle and still produces the existing ordered `TranslationPath[]`. Shared `universal-document`/`universal-action` code handles claims, readiness, page shortcuts, Preview, Instant Replace, Undo, invalidation and errors.

The Instagram adapter is a dedicated Lexical host binding: one composer in the composer pagelet, a visible message-list pagelet as the thread witness, proof of exact route and node uniqueness, and a `beforeinput insertReplacementText` host edit with a full-draft selection, rendered-text plus caret-at-end verification, and clean selection restore/lease release on refusal. It reads only the focused composer. In the initial v1 adapter, conversation context was always omitted; the windowed transcript has no stable message identity or proven sender role and was never read or scrolled. Selection translation is fail-closed for Instagram. Settings schema v9 adds default-off `instagramEnabled` and per-site `siteGrants`; the previous preferences and provider data migrate untouched. The same-tab pushState sender-URL limitation remains. [ADR-011](ADR/0011-instagram-direct-message-adapter.md) · [API contracts](API_CONTRACTS.md#instagram-direct-messages-and-multi-site-settings--2026-12-15)

## Instagram conversation context · 2026-12-16

PRD v1.5 extends the same Instagram adapter for the next release: when the existing default-off conversation-context setting is on and limits are non-zero, a whole-draft translation may read currently mounted visible message articles inside `IGDMessagesList`. The shared `ConversationResolver` and `captureConversation` contract orders them by current DOM order and applies the same message-count and token budgets; media-only, hidden, non-message and outside-list content is skipped. It does not scroll, resolve quoted replies or infer senders. Selection still fails closed, and the setting off returns omitted context without reading messages. The shared reader cap is 64 ancestors (live Instagram measured 37). This supersedes the previous section's omission statement for builds carrying PRD v1.5; the frozen 0.1.0 package is unchanged. [ADR-011 addendum](ADR/0011-instagram-direct-message-adapter.md) · [API contracts](API_CONTRACTS.md) · [Plan](../development/INSTAGRAM_CONTEXT_PLAN.md) · [PRD](../product/PRD.md#owner-approved-instagram-conversation-context-addendum--version-15--2026-12-16)

## Issue batch Q-01 – Q-09 implementation · 2026-12-17

- **Settings v10 and participants:** `src/settings/custom-styles.ts` owns custom-style schemas, UUID generation, name normalization and pure add/edit/delete transitions; `settings-migrations.ts` keeps v1–v9 readers and migrates lazily to v10; `settings-views.ts` projects full Options views, guidance-free Popup views and per-role allowlists; `settings-worker.ts` enforces sender page identity ignoring fragments and disconnects out-of-scope Popup requests. `SettingsClient` exposes `updateCustomStyle`; Popup uses `settings.provider` `select` only.
- **Popup and destinations:** `src/ui/Popup.tsx` is a 360px read/write surface backed by shared target languages, style choices and examples. `settingsDestinationUrl` uses `browser.runtime.getURL('options.html#...')` and `browser.tabs.create` without new permissions; `Options.tsx` honours `#providers` / `#custom-style` on load, refresh and `hashchange`, remounting the style section for focus retries.
- **Provider page and model discovery:** `provider-icons-data.ts` holds inline Simple Icons paths (notices in `docs/release/THIRD_PARTY_NOTICES.md`); `providerIconFor` matches only validated endpoints by label-bounded host and loopback ports with a generic cube fallback. `model-list-service.ts` derives the models URL, enforces exact-origin permission, streams with byte/model/ID limits and maps safe reasons; `model-list-jobs.ts` wires worker jobs and cancellation. `ProviderForm` requests permission in the click gesture, shows a model select with a manual-entry switch, and reports permission denial without egress. `ProviderSettings` revokes first-granted origins only when an unsaved new editor is cancelled and no saved Provider uses the origin.
- **Shortcuts:** page-local shortcut modules, prefs and runtime fields are deleted (folded into v10 migration). `shortcut-browser.ts` detects Edge before Chrome via UA-CH brands then UA. `shortcut-test-protocol.ts` and `shortcut-test-service.ts` implement the Options-only watch/command port wired in `entrypoints/background.ts`; the Options hook owns the three-second timeout, cancel/Escape and cleanup. Settings lists only browser Commands read-only with open/copy entry points and inline tests.
- **Context and site icons:** one `SiteMark` inline SVG component, the shared `SiteSupport` row component and `.site-mark` / `.site-support` stylesheet rules serve Sites & permissions and the supported-sites rows in Context and Reply suggestions. Generic description copy removes site names from those settings rows while status and helper messages keep naming sites. No schema, permission or privacy scope change.
- **Universal default and overlay:** `defaultPreferences.universalMode` and `defaultTranslationPreferences.universalMode` are true; the legacy v1 schema keeps explicit `.default(false)`. `UniversalControls` mounts its host under `document.documentElement` with inline isolation and opaque panel styling; focus ownership remains based on the shadow host. The animation has no opacity transition and reduced motion still disables it.
- **Style samples:** `target-languages.ts` is the shared 39-language list; `style-samples.ts` maps all 39 source sentences with canonical tag resolution, device-language preference order, safe fallback fallback and `sameLanguage`. Options and Popup render `lang` and `dir="auto"` on source and output bubbles and show `styleNoteSameLanguage` when source and target match. Only the existing eight translated samples render tone rewrites.
- **Verification:** fixture Chromium/Edge E2E, unit, integration and static gates are recorded in `docs/quality/TESTING.md`; real-device evidence is in `.workbuddy/handoff/evidence/`.

## Context reference notice · 2026-12-17

`TranslationTaskManager` records the effective context length produced by `composeTranslationPrompt` on the complete outcome: Preview keeps the full `EffectiveContext`, while Instant Replace carries only `contextCount` on the version-2 wire envelope. `EditorTask` attaches that count to an applied result for both Instant Commit and Preview Confirm. `universal-result-renderer` passes it into the `applied` panel state, and `UniversalControls` renders the muted secondary line `Chat context referenced ({count} messages).` / `已参考聊天上下文（{count} 条消息）。` only when the count is positive. Context capture remains gated by `experimentalContextEnabled`, limits and dedicated whole-draft scope, so the notice is absent for setting-off, Universal Mode, selection translation and empty effective contexts. See [API contracts](API_CONTRACTS.md#translation-context-reference-notice--2026-12-17) and [the plan](../development/CONTEXT_REFERENCE_NOTICE_PLAN.md).

## Reply suggestions implementation · 2026-12-17

- **Task core:** `reply-suggestion-prompt.ts` composes the two-message suggestion prompt from the same context selection/budget helpers as translation, and `reply-suggestion-parse.ts` strictly parses either one trimmed direct reply or exactly three distinct JSON candidates. `TranslationTaskManager.startReplySuggestion` shares the per-composer single-flight map, Provider call, timeout/cancel and sanitized failure handling with translation.
- **Settings and shortcut:** schema v11 adds `replySuggestionsEnabled` (default false) and `replySuggestionMode` (`choose-candidates` | `direct-replace`), with a lazy v10→v11 migration and a strict v10 reader. `wxt.config.ts` adds the `suggest-reply` browser command (default `Ctrl+Shift+7`), surfaced read-only in Settings with the same three-second recognition test port.
- **Runtime:** `universal-command.ts` centralizes the setup gates and admission modes; `universal-invocation` accepts `suggest-reply` only for dedicated paths; `universal-runner` and `universal-document` share the preview/status overlay host with a new suggestion-choices panel. `universal-action` keeps `lastSuggestion` in volatile field state only.
- **Editor:** `editor-task-contract.ts` defines the task boundary. `EditorTask` reuses a previous suggestion only for an unchanged direct replacement and validates candidate picks once. `draft-transaction.commitSuggestion` uses the same verified write/restore path as translation writes. Dedicated Discord and Instagram visit identities are stable per document route so a rephrase in the same conversation matches while a route change invalidates it.
- **Verification:** `docs/quality/TESTING.md` records unit, integration, packaged fixture E2E and live Edge results; the file-level plan is [REPLY_SUGGESTIONS_PLAN.md](../development/REPLY_SUGGESTIONS_PLAN.md).
