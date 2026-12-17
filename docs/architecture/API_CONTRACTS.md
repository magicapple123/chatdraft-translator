# API Contracts

The runtime envelopes below are proposed. The Provider and settings sections identify their implemented boundaries. Shared contracts own no DOM, storage or request side effects.

## Runtime messages

Version and validate every envelope at the receiver. The worker derives tab, frame, and browser document ID where available from trusted sender metadata. The Content Script also keeps an opaque fresh document-instance nonce for stale routing checks. Match the validated origin, frame and exact bound connection before accepting commands or delivering responses. Plain webpage messages cannot invoke privileged routes. Reject unknown message kinds, incompatible versions, wrong senders, stale tasks and malformed or oversize payloads before any write or Provider access.

| Direction | Candidate message | Required payload and behavior |
| --- | --- | --- |
| Worker → Content Script | `command.invoke` | Own command ID, targeted frame/document route established by focus and valid grant. Ambiguity is an ineligible state. |
| Content Script → Worker | `translate.start` | Protocol version, new task ID, document nonce, composer ID, draft text, scoped normalized context. The worker validates shape, origin, settings readiness, budget and dispatch eligibility. |
| Content Script → Worker | `translate.cancel` | Same task and document scope with allowlisted reason. Idempotently invalidate the request and abort when live. |
| Worker → bound Content Script | `translate.progress` | Task ID and a bounded progress payload. Optional partial text lives only in the ephemeral presentation model. It cannot enter the commit branch. |
| Worker → bound Content Script | `translate.completed` | Task ID, validated full translation, and scoped effective context for Preview, if needed. Check sender binding, current grants and task scope. |
| Worker → bound Content Script | `translate.failed` or `translate.cancelled` | Task ID, stable code, bounded retry affordance. Never serialize raw Provider responses. |
| Trusted UI → coordinator | `command.invoke` or local intent | Translate, Confirm, Cancel, Retry or Undo operate through the in-page owner with an eligible composer. Popup interactions have a distinct trusted route and must establish the focused-editor identity. |
| Trusted settings UI ↔ trusted settings port | `settings.get`, `settings.update`, Provider actions | Redact existing credentials in view models. Mutations use validated DTOs and revision precondition. Accept a new Key only through a privileged settings path. |
| Worker → UI or Content Script | `preferences.changed`, `access.invalidated` | Audience-filtered payload. Locale and safe UI preferences are sufficient for i18n. Invalidation removes readiness and cancels affected work. |

Treat UI confirmation and Undo in the composer as local orchestrator actions. Basic status payloads carry codes and interpolation-safe parameters rather than raw strings. No content-side message can choose a request URL, inject headers, read arbitrary storage, change settings, or backfill task identity.

## Identity and task contract

| Model | Owner and fields |
| --- | --- |
| `ComposerScope` | Runtime owns routing (tab, frame, document instance). Website Integration owns opaque `composerId` and adapter-local `conversationId`. |
| `DraftSnapshot` | Content orchestrator owns `taskId`, scope, original full text, monotonic `revision`, composition/focus eligibility and actual editor reference. References and conversation metadata stay in the Content Script. |
| `TranslationTask` | Worker task owner uses verified route, task ID, captured settings/Provider, AbortController, deadline, status, verified result or typed error. A single task per composer is current. |
| `UndoSnapshot` | Website Integration uses the applied task's scope, original text, verified replacement text and post-edit revision. It is invalidated on any subsequent user or host change, revocation, stale editor, chat switch or document loss. Use once after verification. |

Promise settlement, channel events and aborts may race. Newer task ownership supersedes previous ownership before starting new work. Finish and cleanup must compare task identity before deleting a current slot. The Content Script keeps the final stale-result guard. Replacement revalidates synchronously at the write boundary after any async work, including the latest task, complete result, same connected and eligible editor, same conversation, unchanged text/revision and no composition. A cancel or timeout before commit invalidates eligibility. A cancel after a verified commit cannot undo the already completed write. Expose Undo explicitly.

## Provider boundary

P3-01 implements `TranslationProvider.translate(request: TranslationRequest, controls: RequestControls): Promise<CompletedTranslation>`. [Type definitions](../../src/translation/provider.ts)

- `TranslationRequest` carries a trusted configuration ID and revision, Base URL, API Key, model and composed system/user messages. The upstream composer will own draft, target, style and context. UI locale and source language settings are absent from the Provider interface.
- `AuthorizeProviderDestination` receives the exact resolved endpoint, configuration ID and revision, and the deadline signal. The authorizer attests to the saved configuration, current grant and disclosure. P3-01 injects the callback. Browser wiring remains open.
- `RequestControls` supplies a timeout in milliseconds, optional caller `AbortSignal` and optional progress callback. `TranslationProgress` contains a text delta under `translation.progress`. The operation does one request with redirect refusal and omitted ambient credentials.
- `CompletedTranslation` contains `kind: 'translation.completed'` and the verified text. A supported stream supplies one assistant choice, `finish_reason: stop` and a following framed `[DONE]` with bounded usable text. Empty, invalid, partial, tool or other unfinished output fails through `ProviderError`. [Error codes](../../src/translation/provider-errors.ts)
- Future `ProviderCapabilities` stays sparse. A verified context window and parameter profile can constrain composed requests. Release coverage for actual host grants, disclosure, and other Provider variants remains in the task board. [ADR-004](ADR/0004-provider-and-streaming.md)

## Website Adapter boundary

Each site owns detect, scoped selector fallback and conversation logic. Keep DOM values local to the current content world.

| Candidate member | Responsibility |
| --- | --- |
| `detect(document)` | Identify the supported route/surface without scanning unrelated page text. |
| `findInput(focusHint)` | Resolve one eligible editor with proven focus or valid routing. Return unavailable for ambiguity. |
| `findChatContainer(input)` | Identify the matching conversation with a stable local identity. Reject the document body as a transcript fallback. |
| `collectMessages(container, limits)` and `collectQuotedMessage(input, container)` | Return bounded available text, stable local key where available, conversation-relative order, verified role or unknown, and optional quote linkage. Keep collection on the user action. |
| `readInput(input)` | Normalize its current draft and expose editability, composition and change revision through the lifecycle owner. |
| `subscribeInputChanges(input, listener)` | Observe relevant edit, IME and lifecycle changes and return a disposer. Use bounded observers and stop them on invalidation. |
| `validateInputState(input, snapshot)` | Match identity, conversation, DOM attachment, text, revision, eligibility and composition. Return a typed conflict on any ambiguity. |
| `writeInput(input, text, expectedState)` | Execute one safe, site-tested method in the same editor. Verify host state, display and ability to continue typing. |
| `restoreInput(input, undoSnapshot)` | Verify post-translation revision and scope, then use the verified write contract for the original text. |

`ContextMessage` is plain data. Required effective values are text, local order, known role or `unknown`, and quote state. Stable IDs are scoped for local deduplication. Keep arbitrary user IDs, DOM fragments, timestamps and sender names out of the Provider payload unless a measured need is reviewed. On unreliable container or extraction failure return an empty effective context with an internal reason.

## Settings boundary

The candidate settings envelope contains `schemaVersion`, `revision`, `preferences` and `providers`, including the default Provider ID. User language and target choice are separate. A Provider entry contains stable ID, display name, Base URL, model, optional validated supported parameters and secret access only inside the trusted repository. Store custom prompts in their own settings records. Settings mutations are complete validated writes, serialized with an expected persisted revision. An unsupported schema yields a recovery state. Secrets and migrations remain outside Content Scripts.

## Stable error codes

| Code | Suggested feedback or behavior |
| --- | --- |
| `NO_ELIGIBLE_INPUT`, `NO_DRAFT`, `INPUT_COMPOSING` | Point to an eligible nonempty draft or wait for composition to complete. |
| `SETUP_REQUIRED`, `SETTINGS_RECOVERY_REQUIRED` | Guide the user to settings and preserve stored data. |
| `PERMISSION_REQUIRED`, `PERMISSION_REVOKED` | Guide the user to restore access by a direct action. Invalidate affected work. |
| `AUTH_FAILED`, `RATE_LIMITED`, `PROVIDER_ERROR`, `UNSUPPORTED_PROVIDER` | Show scoped configuration, delayed retry or compatibility guidance. Use sanitized status mapping. |
| `NETWORK_ERROR`, `TIMEOUT`, `STREAM_INTERRUPTED`, `INVALID_RESPONSE`, `EMPTY_RESULT` | Preserve the draft and allow intentional Retry with a fresh snapshot. |
| `DRAFT_TOO_LONG` | Protect the full draft and explain the supported limit. |
| `CANCELLED`, `SUPERSEDED`, `STALE_COMPOSER`, `WORKER_DISCONNECTED` | Invalidate affected state. Use quiet feedback for deliberate cancellation and supersession. |
| `WRITE_UNCONFIRMED`, `UNDO_UNAVAILABLE` | No confirmed commit or restore. Preserve subsequent user changes and use site-specific recovery only when proven safe. |

Context fallback is a nonfatal status. The UI maps known codes to locale keys and safely falls back for an unknown status. Diagnostics use an allowlist of codes and timing fields. [Privacy](../security/PRIVACY.md)

## Universal Mode contract extension · 2026-12-14

Add a trusted global boolean preference for Universal Mode. A fresh or migrated settings record without this value resolves to `false`. The update comes from the authenticated settings route and reaches active content instances through redacted preference updates. These preferences never carry the Provider URL credentials or chat content.

The coordinator distinguishes dedicated and universal operations as part of validated task ownership. Dedicated dispatch requires the appropriate site grant and verified conversation. Universal dispatch additionally requires enabled mode and a browser-authorized explicit invocation in the focused tab and reachable frame. Bind the invocation to the document and candidate editor before reading the draft. The worker validates the route and enforces an empty context payload on the generic path. Source access never substitutes for Provider permission or disclosure.

Grant loss, document or frame change, supersession, unsafe focus or an input revision invalidate affected generic work. Disabling Universal Mode invalidates generic work in all documents. Recheck the mode and authorization at collection, request dispatch and final edit. Preview Confirm and Undo recheck the same provenance as commit. UI guidance uses stable code categories for an unavailable page/field without exposing its contents. The exact wire names and browser provenance checks remain proposed in [ADR-010](ADR/0010-universal-input-translation.md).

## Phase 2 scoped contract proposal - 2026-12-14

The [Phase 2 plan](../development/PHASE_2_MODULE_PLAN.md) specifies a validated settings port for the two first-party pages. Options may submit a revision-checked locale patch. Both pages receive redacted views and verified changes. The internal record defaults Universal Mode to false. The first scaffold has no content route, Universal Mode mutation or credential fields. The broader settings and translation contracts apply to their later scopes.

## Implemented Phase 2 settings port - 2026-12-14

- The worker owns one extension-local record at `chatdraft.settings`. Version one validates `schemaVersion`, a safe nonnegative `revision`, `preferences.uiLocale` and `preferences.universalMode`. Absence means revision 0, `en` and `false`. A missing boolean on an otherwise valid v1 record resolves to false and persists upon the next confirmed mutation. Unrecognized fields and versions produce recovery without changing the record.
- The native port `chatdraft.settings` uses protocol version 1. `settings.get` and `settings.update` carry a bounded request ID. An update carries the expected persisted revision and one explicit `uiLocale` value. The worker checks its own extension ID, the exact Options or popup URL and active top-level origin/frame metadata when supplied. Options alone can update. Invalid messages disconnect before any record read or write.
- A request receives `settings.result`. A verified write increments the revision and broadcasts `settings.changed`. Ready views contain `state`, `revision` and `uiLocale`. Error responses carry a stable unavailable, recovery, conflict or unconfirmed-write code. Access initialization fails closed. Reopening or explicitly reloading rereads the authoritative record after disconnect, without automatically resending a mutation.
- The UI maps errors to shared locale messages. Credentials, draft data and content routes enter through their own later contracts. [Phase 2 verification](../development/PHASE_2_VERIFICATION.md)

## Implemented P3-02 Translation Core

| Contract | Behavior |
| --- | --- |
| `ContextCapture` | An omitted or unavailable capture yields draft-only translation. An available capture contains scoped message IDs, integer conversation order, known role or unknown and plain text. It can provide one resolved quote. Stable IDs and order stay out of the Provider data. |
| `EffectiveContext` | Frozen messages in conversation order with just role, text and the quoted flag. Budget and deduplication prefer the quote and recent unique whole messages. |
| `composeTranslationPrompt(input)` | Validates usable draft, canonical BCP 47 target and built-in or custom style. Returns the system/user messages, used context and style prompt version. The user message has draft, context and customGuidance fields. Typed failures are NO_DRAFT, INVALID_TARGET_LANGUAGE, INVALID_STYLE and DRAFT_TOO_LONG. |
| `StartTranslationTask` | Trusted runtime supplies a fresh task ID, tab/frame/document/composer scope, translation mode, captured prompt inputs, authorized Provider configuration including its revision, and a whole-task timeout in milliseconds from 1 through 120,000. Only trusted model capability evidence can adjust the planning window. |
| `TranslationTaskManager.start(input, observer?)` | Claims the scope before superseding the previous request. A progress event carries the exact identity and text delta. Terminal outcomes are complete, failed with a stable Prompt or Provider error code, or cancelled with user, superseded or scope-invalidated reason. Only a complete outcome contains the verified translation. Only completed Preview includes effective context. |
| `TranslationTaskManager.cancel(scope, taskId, reason?)` | Cancels the matching active task with user or scope-invalidated reason. Returns true when that task was found. Repeated or obsolete cancellation has no effect. |

This API runs within the trusted execution context. The runtime verifies message shape, capture bounds, fresh IDs, destination and disclosure before dispatch. It must map raw error codes to a localized safe view and validate scope and revision independently at commit. The content side never accepts a progress event as a replacement candidate. A resolved result can already be superseded when its caller receives it. [Core plan](../development/PHASE_3_CORE_PLAN.md) · [Verification](../development/PHASE_3_VERIFICATION.md#p3-02-translation-core-verification)

## Implemented P4-01 local editor contract

| Contract | Behavior |
| --- | --- |
| `EditorBinding` and `EditorAccess` | Bind one verified element, full scope and conversation visit. Expose local read and native replacement, current eligibility and a host-state proof. A native operation returns its input notification for the session to deliver while it still owns the edit. |
| `EditorSession.capture()` | Return a frozen local `DraftSnapshot` only for a relevant focused editor. Snapshot fields include the binding token, scope, visit, revision and exact logical text. DOM references and the binding token remain local. |
| `EditorSession.matches(snapshot)` | Compare current connection, conversation, focus, composition, revision and exact text. Observe editor events and appropriate mutations. A host adapter uses `invalidateDraft()` for changes without a DOM signal. Dispose on visit end, permission loss or document loss. |
| `DraftTransaction.commit(task, outcome, intent)` | Apply an Instant success or confirmed Preview after exact scope, current task, access and unchanged draft checks. Reject missing, unsuccessful, empty and stale outcomes. The caller verifies trust of the completed outcome before use. |
| `DraftWriteResult` | Return applied with an evidenced original and applied snapshot, refused before any mutation, or unconfirmed when native/host checks could not verify the write. Host proof has a 500 ms deadline. Restore a rejected attempt only on explicit host proof and exact current ownership. |
| `DraftUndo` | Maintain one local verified write token and clear it on an edit or disposal. Use once through the same write guard. The token is issued and consumed by the matching transaction. |

The local writer requires actual focus at final commit. Browser commands, toolbar and overlay routing must establish appropriate focus and authorization before invoking it. The adapter owns a stable conversation-visit identity and the authoritative post-render proof. Keep the transaction keys and DOM references inside Website Integration. [Editor verification](../development/PHASE_4_EDITOR_PLAN.md#implementation-and-verification)

## Implemented P4-02 and P4-03 local contracts

| Contract | Behavior |
| --- | --- |
| `ConversationResolver` | Provide current scope for an exact editor, bounded metadata-only recent candidates and scoped lookup for the exact active quote ID. A scope includes the same visit ID as the editor binding and distinct conversation and transcript roots. The site owns the actual scope proof. |
| `captureConversation(session, snapshot, resolver)` | Recheck the local snapshot and same live roots before reading and before publishing. Normalize valid in-transcript plain-text bodies with opaque IDs, order and role. Give priority capacity to one resolved quote. Return unavailable on stale scope or collection errors. A worker dispatch still requires current draft ownership. |
| `FocusedDraftInvocation` and `UniversalAccess` | The invocation authorizes one exact element and the caller supplies a live enabled/granted state, dedicated eligibility, browser-derived document identity, a subscription to access changes, pre-binding composition evidence and a bounded host verifier. The invocation and live state must match the tab, frame, document and loaded URL. |
| `bindFocusedDraft(invocation)` | Screen eligible field/form metadata before reading and bind the candidate to shared editor and transaction guards. Capture at most once per invocation with an omitted context. The lifetime signal aborts at access invalidation or disposal. The caller cancels its request on this signal. Commit and Undo recheck the same access and draft guards. |

These contracts are local to a document. The runtime coordinator remains responsible for establishing browser provenance, revalidating access before egress, enforcing empty context for a generic request, and routing only trusted task results. Browser messages carry data and vetted identifiers. DOM nodes and local symbols stay document-local. [Evidence](../development/PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## Implemented P4-04 translation port contracts

| Contract | Behavior |
| --- | --- |
| `createTranslationWorker(manager, authority)` | A trusted caller issues a one-use invitation and task UUID for one tab, frame, document, composer, URL and pathway. The worker validates browser sender metadata before consuming it. Worker authorization runs before an editor may capture and again before request dispatch. |
| `translation.attach` and `translation.ready` | Protocol v1 admits the exact valid invitation within the worker's 10-second window. Ready correlates the invitation and carries the selected translation mode. |
| `translation.start` and `translation.cancel` | Start carries the issued task ID, draft, pathway and bounded context. Universal Mode requires omitted context. Cancel affects only the current task on that port. Transport validation covers shape, mode, IDs, bounded data and message order. |
| `translation.progress`, `translation.result` and `translation.refused` | Correlate results with the issued ID. The result carries complete modeled output, known typed failure or cancellation. Preview success also carries the effective context. A refused port carries a known code without credential, endpoint or raw error payload. |
| `openTranslationDocument(port, invitation)` and `EditorTask` | Validate replies, authorize one dispatch from a local snapshot and pair the complete result with the editor transaction. Commit requires current scope and verified host state. Preview, Undo and progress cannot cross a lost port or an invalidated binding. |

The fixture exercises these interfaces across isolated content, a real worker and a controlled SSE listener. Production callers own real grant/disclosure policy and browser-native invocation. [P4-04 plan and verification](../development/PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

## Implemented v2 translation settings (historical)

The protected storage key stays `chatdraft.settings`. A v2 record contains the revision, interface locale, canonical target language or null, translation mode, the Universal Mode flag, Provider records and an optional default Provider ID. The storage owner derives v2 from a valid v1 record and writes v2 only when committing a verified mutation. Unknown fields and versions trigger recovery before writes.

The settings port retains protocol version 1. `settings.update` accepts preference patches and `settings.provider` accepts an add, edit, delete or select operation from Options. Both require the caller's current record revision. An add requires a key. An edit can omit it. Options receives Provider summaries with effective endpoint and a key-configured flag. Popup receives only revision and interface locale. Replies and change notifications never return a stored key. [Delivery evidence](../development/PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification)

## Implemented v3 Provider access settings

Valid v1 and v2 records read as v3 and keep their settings, identities, credentials and revisions. The v3 envelope adds `providerDisclosures`, keyed by Provider UUID. Each value must equal the Provider's normalized completion endpoint. The map starts empty on migration and is persisted with the next verified write. Editing the receiving endpoint or removing the Provider clears the corresponding confirmation. An invalid or newer envelope remains available for recovery.

`settings.provider.acknowledge` adds a revision-checked Options mutation with the Provider ID, Provider revision and exact endpoint displayed to the user. Chromium grants the optional host through the trusted Options click. The worker verifies the current default, expected record revision, exact endpoint and host grant before storing confirmation. The redacted Options view reports one of `needs-disclosure`, `needs-grant`, `allowed` or `unavailable` through `providerAccess`. The Popup view contains only revision and interface locale. Host changes refresh Options even when the persisted record revision stays the same.

`ProviderAccess.authorize(destination, signal)` verifies configuration ID, Provider revision, exact completion URL, persisted endpoint confirmation and current host grant. It rereads settings after the permission query and refuses an intervening permission change or cancellation. The authorization method is exercised in integration tests. Keeping a running translation and its local Preview or Undo bound to current grants requires the packaged translation coordinator. [Provider access evidence](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification)

## Implemented packaged Universal Mode

| Contract | Behavior |
| --- | --- |
| `translate-draft` | Worker receives the browser's active tab under Commands and temporarily injects the isolated unlisted script into frame 0. It binds the returned browser document ID, exact URL and tab to a bounded access record. Settings must enable Universal Mode. |
| `universal.prepare` and `universal.ready` | The worker shares the exact scope, interface locale, setup status, page shortcuts, context limit and the `selectionTranslation` preference. A newly injected composition observer starts ready because it has no prior interaction history; once attached, an observed composition blocks with the existing retry hint. The element's `compositionend` clears composing even when Chromium marks it untrusted (Windows Microsoft Pinyin does this), because a trusted start/update is required to enter composing; a trusted non-composing key release or input remains a fallback. It returns an editor ID and a one-use claim only with complete setup and no observed composition. Preparation alone cannot read a draft or initiate egress. |
| `universal.translate` | An explicit command with a valid claim receives a one-use P4-04 invitation. The document verifies the claim revision, focus, exact scope and current admission before it captures the draft. The universal port requires omitted context. The worker authorizes the selected Provider before dispatch. |
| `universal.verify` | Accept only the browser-supplied active sender for the exact tab, top-level document and URL. Return a boolean after checking active scope, setting, mode, target and current Provider authorization. Require a current result, editor revision and idle focus at the local write. Preview Confirm and Undo use the same runtime authorization. |
| `universal.clear`, `universal.locale`, `universal.undo` | Invalidate the affected document and ports on grant or route loss and translation-setting changes. Locale-only updates rerender the controls without aborting the task. Undo targets the still-current focused field and its volatile, single-use original snapshot. |

The worker and document each enforce the 120-second preparation lifetime. The worker owns the Provider configuration and the 45-second request deadline. The isolated document owns the metadata tracker, editor references, draft, Preview and Undo. The content script and UI receive no credentials. Navigation, invalidation, and a lost port prevent a later write. [Delivery and verification](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

## Provider connection tests and page shortcuts · 2026-12-15

Settings schema v6 adds nullable `translatePageShortcut` and `undoPageShortcut` preferences. A v5 record migrates with both unset. `settings.update` accepts one or both fields, validates the chord and rejects equal Translate and Undo chords. Supported page-local chords use `Ctrl+Alt+Shift+KeyA` through `Ctrl+Alt+Shift+KeyZ`. These preference values do not mutate browser Commands.

Options sends `settings.provider-test.start` with a fresh `testId`, saved `providerId` and `providerRevision`. The worker admits the request only from trusted Options, reloads the saved configuration and delegates a fixed synthetic request to `ProviderTestService`. The saved revision, confirmed endpoint and current host grant must still match. `settings.provider-test.cancel` aborts that test ID. The worker returns `settings.provider-test.result` with only `succeeded`, `cancelled`, or a bounded sanitized failure reason. A successful result also carries a non-negative integer `latencyMs` measured around the fixed test request (not stored and not a provider-wide benchmark). Results never include response text, credentials, drafts or chat context. Changes to the tested Provider or host permission cancel its active test. The redacted Options view exposes per-Provider access through `providerAccesses[providerId]`.

`universal.prepare` carries the saved page shortcuts within the existing document lease. The content script sends `universal.shortcut` with the bound scope and `translate` or `undo`. Runtime validates the extension sender, frame 0, document ID, URL and current lease, then rechecks the active tab before dispatch. Browser Commands remain a separate route. Packaged Settings, unit and integration checks pass. The E2E translation path after arming remains open in [the implementation record](../development/SETTINGS_TEST_CONTROLS_PLAN.md).

## Selection translation and settings schema v7 · 2026-12-15

Settings schema v7 adds a boolean `selectionTranslation` preference, default `false`; v6 records migrate with it unset and v1–v5 records follow the same path. The Options view exposes it as a switch. Including the preference in the universal configuration signature makes a change invalidate old preparation leases.

When the preference is enabled and the focused field contains a non-collapsed selection, Translate sends only that selected substring and replaces only that range. Text and selection ranges are captured after the one-use claim; an input event or changed text invalidates the task. The selected range is replaced through the normal guarded edit and Undo path. Selection translation omits context, including for the dedicated Discord path. With no usable selection or the preference off, the existing whole-field behaviour applies unchanged.

Selection is supported for native text/search/url/tel inputs, textareas, the existing standalone plaintext `contenteditable` shape, and the dedicated Discord composer. Native `email` inputs support whole-field translation only because Chromium exposes no selection offsets for them. Complex rich editors, embedded frames, browser pages and the previously excluded sensitive fields remain unsupported. Password, verification-code, payment and other sensitive-field screening is unchanged.

Selection hardening: the claim focus and revision are rechecked before selection or draft bytes are read. A non-collapsed selection that cannot be mapped reliably is refused locally with localized guidance; it must never fall back to a context-bearing whole-field request. A selected range must still match when the task writes or a Preview is confirmed; a changed range makes the transaction refuse without overwriting the current draft. Replacing a selected span sets the caret after the replacement in native text controls and the standalone plaintext editor. Range-only Undo uses the same guarded transaction. Selection-translation failures and changed selections use the existing localized stale/field guidance or the explicit selection-unavailable message.

## Experimental context and settings schema v8 · 2026-12-15

Settings schema v8 adds a boolean `experimentalContextEnabled` preference, default `false`. Version v7 records migrate with it unset, as do all earlier records, while preserving their preference values, Providers and credentials. `settings.update` accepts the boolean; the Options view exposes it as a switch and the universal view includes it. Including the value in the universal configuration signature causes an enable/disable change to invalidate old preparation leases and pending context.

Conversation context is sent only when the flag is true and the existing context token limit is non-zero. With the flag off (including a missing/false migrated preference or a reset value), the universal preparation carries `contextMessageLimit: 0`; dedicated bindings return omitted context without reading the transcript, and the Preview remains draft-only. With the flag on, the existing message/token limits apply to non-selection dedicated Discord server-channel and Instagram direct-message requests; selection translation always omits context regardless of the flag. The existing context-limit ranges remain message count 0-50 and estimated tokens 0-4,000, default 10 and 2,000.

The Options view adds a Supported sites section. It is presentational and reads no permission state: the current candidate lists Discord server channels with its mark. The Conversation context section is visibly marked Experimental, starts off, and disables the limit inputs until explicitly enabled. No manifest permission, host access, network destination or remote-code boundary changes with these additions.

## Implemented v4 style and context settings

The `settings.update` request accepts optional `styleId`, `customGuidance`, and `contextLimits` with its existing revision precondition. The combined candidate must have valid guidance whenever `styleId` is `custom`. A stale revision or inconsistent customization candidate rejects the write. The Options translation view exposes the validated preferences. Popup and document wire contracts retain their existing fields.

Stable built-in IDs are `natural`, `casual`, `friendly`, `playful`, `professional`, and `literal`. The settings-only selection `custom` resolves to the existing custom Translate Core variant. Guidance is bounded at 1,024 UTF-8 bytes. `contextLimits` is the complete pair of `messageCount` 0–50 and `estimatedTokens` 0–4,000. Defaults are 10 and 2,000. The Universal Mode worker uses the captured style and its existing empty context.

## Synchronous editor input receipts

The editor access receives the exact expected text at the synchronous write boundary. Ordinary writers continue returning the single input event for the session to dispatch. A native writer can return a receipt with the exact trusted input events already delivered to the bound editor. The session checks identity, order, target and revision and refuses extra, replayed or composing events. The transaction still requires independently verified settled host state before creating an application result and a one-use Undo token. The Discord candidate remains limited to fixtures and live experiments. [Verification](../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)

## Proposed asynchronous host edit evidence

The current synchronous editor contract above does not describe the verified Discord timing behavior. A scoped canceled `beforeinput` reached the editor with zero accompanying `input` events, and the expected host render appeared later. P5-01C proposes a separate prepared event and bounded pending outcome with current revision, visit and task checks. This proposal awaits review. [File-level plan and contract](../development/PHASE_5_DISCORD_WRITER_PLAN.md)

## Implemented local host-managed editor outcome

`EditorAccess.replace` returns an ordinary `InputEvent`, a `PreparedHostEdit`, or a refusal. A prepared edit carries one scoped `beforeinput` and adapter-owned readiness, render, selection and lease callbacks. `EditorSession.replace` supplies an immediate snapshot, pending host proof, or refusal. The pending result is bounded and yields a new revision only after scoped observed rendering and current access and task checks. A failed or ambiguous dispatch cannot yield a verified receipt or Undo. The old already-delivered native receipt had Discord as its only consumer and was removed. Wire and Runtime commands have the same contract at this checkpoint. [Implementation](../development/PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification)

## Implemented P5-01D Discord admission and preview

Settings schema v5 adds the persisted discordEnabled preference and migrates earlier records with it disabled. The trusted Options port exposes the current Discord permission separately from that saved preference. Dedicated eligibility requires the exact supported top-level Discord server-channel route, the enabled preference and the current https://discord.com/* grant. The Provider permission, stored disclosure and endpoint authorization remain separate worker checks. The translation request carries the dedicated path plus bounded captured context; a Universal Mode request remains context-omitted. Preview uses the effective context returned with the completed result. [Implementation and evidence](../development/PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Instagram direct messages and multi-site settings · 2026-12-15

`src/dedicated-sites.ts` owns pure site identity: `discord` exact server-channel routes accept `https://discord.com/channels/<guild>/<channel>`, and `instagram` accepts exact `https://www.instagram.com/direct/t/<numeric-thread>/` routes. Inbox, requests, other Instagram paths, HTTP and lookalike hosts are rejected. Each site owns one optional exact host permission (`https://discord.com/*`, `https://www.instagram.com/*`); no manifest permission is added because optional `https://*/*` is already present.

`src/runtime/site-access.ts` replaces the Discord-only access helper. `hasSiteGrant(id)` / `requestSiteGrant(id)` check or request one exact host. `allowedTranslationPaths(preferences, url)` returns `dedicated` when that URL matches an enabled site with its current grant, then appends `universal` when Universal Mode is enabled. The existing `TranslationPath` enum, `translation.*` and `universal.*` wire schemas, two-minute lease and sender checks are unchanged.

Settings schema v9 adds `instagramEnabled: boolean`, default off, and migrates v1–v8 with it false while preserving Providers, disclosures, shortcuts and all previous preferences. `translatePageShortcut` / `undoPageShortcut` remain distinct; Settings replaces the Options-only `discordGranted` field with `siteGrants: {discord, instagram}`. A `settings.update` that enables either site without its current grant returns `SETTINGS_UNAVAILABLE`; permission add/remove events republish same-revision views, and `SettingsClient` deduplicates on both site grants. `readUniversalConfiguration` includes `instagramEnabled` in its signature so toggling it invalidates old leases. Settings `Sites & permissions` renders generic per-site rows with `discord-access` and `instagram-access` ids; context status reflects whichever enabled site has a current grant and the shared flag/limits.

`instagramDirectDraft` binds one visible `[data-pagelet="IGDComposerForCannes"]` Lexical composer `[contenteditable=true][role=textbox][data-lexical-editor=true]` only with the visible `[data-pagelet="IGDMessagesList"]` thread witness. It validates the single `<p><span data-lexical-text=true>` plain-text shape, reads/canReplace, selects the whole draft, and emits one canceled `beforeinput insertReplacementText` event with plain-text DataTransfer; verification requires the host-rendered text and a collapsed caret at the end. It restores the held selection on refusal, never mutates the transcript, and rejects duplicate composers or route/node changes. With context off (or either limit zero) capture returns `context:{kind:'omitted'}`; with context on, whole-draft capture uses `instagramDirectContext` and the shared bounded capture path (see below). Selection translation is not implemented for this adapter and fails closed as `universalSelectionUnavailable` when a DOM selection exists. The shared EditorSession / DraftTransaction / DraftUndo / Preview / shortcut paths handle the rest. `universal-action` selects Discord or Instagram dedicated surface, selection reader, and binder by matched URL.

## Instagram conversation context · 2026-12-16

`instagramDirectContext(surface)` implements `ConversationResolver` for the currently bound Instagram DM visit. It creates an immutable scope from `surface.visitId`, `surface.conversation` and `surface.messageList`; `current(editor)` and the recent-message path require the same editor and `surface.isCurrent()`.

Recent candidates are visible elements matching `[role="article"][aria-roledescription="message" i]` inside this exact `IGDMessagesList`, in current DOM order (the live page showed oldest to newest). Each candidate has a capture-local `instagram-message-<index>` ID, integer order, `<article>` body and `role: unknown`; no sender names, timestamps, stable message IDs or quote are inferred. `activeQuoteId` and `resolveQuote` return undefined. Media-only articles are candidate bodies whose shared `readMessageBody` projection returns undefined and are skipped. Hidden (`hidden`/`inert`/`aria-hidden=true`), non-message and outside-list content never enters the candidate set.

The existing `captureConversation` pipeline receives `messageLimit` from `universal-invocation` (0 when the context switch is off or token limit is zero), applies the usual candidate cap, text verifier, newest-first selection, reverse to chronological order and the shared prompt budget. No transcript scrolling, transcript mutation, history loading, new permission or additional retention is introduced.

The shared `readMessageBody` ancestor-walk limit is 64 (previously 32). The live Instagram article measured 37 ancestors; the bound still fails closed when exceeded. Tests cover the depth regression with 30 added wrapper levels.

UI contract: Context settings status and sites descriptions now use the shared setting for either enabled+granted site. When both sites are off the status uses a shared sites-off message; when both are enabled without a grant it uses a grant-missing message; a single enabled site retains its site-specific grant-missing message. The context help link targets Instagram when it is the only enabled site, otherwise Discord.

## Issue batch 2026-12-17: settings v10, popup writes, model lists and shortcut tests

**Settings schema v10.** `preferences.customStyles` is an ordered array of up to 20 entries `{ id: uuid, name: string | null, guidance: string }`; names trim to 1–40 characters and are case-insensitively unique (null only for migrated entries), guidance stays 1,024 UTF-8 bytes. `styleId` is one of the six built-in IDs or an existing custom entry ID. `customGuidance`, `translatePageShortcut` and `undoPageShortcut` are removed. v1–v9 records migrate lazily: a valid selected legacy custom guidance becomes one unnamed entry (new UUID) kept selected; page-shortcut fields are dropped; all other preferences, Providers and disclosures are preserved. Invalid v10 records fail closed through the existing recovery path. `resolveSelectedStyle` looks up by ID; style names never enter prompts and `stylePromptVersion` is unchanged. The Universal Mode default for a new record is true; v1 missing-field fallback stays false (see [PRD](../product/PRD.md#owner-approved-issue-batch--version-16--2026-12-17)).

**Options-only `settings.custom-style`.** `{ operation: 'add' | 'edit' | 'delete', expectedRevision, ... }` adds (and selects) a named entry, edits name/guidance, or deletes an entry; deleting the selected entry atomically sets `styleId` to `natural`. Failure returns a sanitized result with the current revision or field error. Popup callers are disconnected.

**Popup participant.** Popup may send `settings.get`, `settings.update` with patch keys limited to `targetLanguage` / `styleId`, and `settings.provider` with `operation: 'select'`. Any other request disconnects. The Popup ready/changed `translation` projection contains preferences without `customGuidance`, `customStyles` with `{ id, name }` only, provider summaries, `defaultProviderId` and read-only `providerAccesses`; it never contains API keys or style guidance. Options receives the full view. Provider disclosure, host permission requests and connection tests remain Options-only.

**Model list (FR-020).** Options sends `settings.model-list.start { requestId, listId, baseUrl, apiKey }`, `settings.model-list.cancel { listId }` and receives `settings.model-list.result { requestId, listId, outcome }` where outcome is `{ state: 'succeeded', models: string[] }`, `{ state: 'failed', reason }`, or `{ state: 'cancelled' }`. The worker validates the base URL with the Provider endpoint rules, derives `${prefix}/models`, confirms exact origin `${protocol}//${hostname}/*` via `permissions.contains`, and rejects credentials, query, fragment, completion paths and redirects. Requests carry only `Authorization: Bearer <key>` and `Accept: application/json`; limits are 10 s, cancellation, 512 KiB, 500 models and 200-character IDs; IDs are deduplicated and sorted. Reasons are `access`, `authentication`, `rate-limit`, `timeout`, `network`, `service`, `unsupported`; responses contain no key or raw body. The form requests missing exact-origin permission inside the click gesture and revokes a first-granted origin if an unsaved new Provider is cancelled and no saved Provider uses it. Fetching models does not acknowledge translation disclosure.

**Shortcut test port.** `chatdraft.shortcut-test` accepts only the extension Options page sender (fragment ignored), frame 0, active document and extension origin. `shortcut-test.watch { version: 1, kind, command }` replaces any prior watch; the background `commands.onCommand` listener forwards `shortcut-test.command` once for a matching watched command, ignores mismatches and duplicate commands, and disconnects clear state. It writes no storage and makes no network request. Options owns the three-second timer, cancel/Escape, status and disconnect cleanup.

**Universal overlay host.** The controls shadow host mounts as a sibling under `document.documentElement` (re-appended on every `show` when moved or removed), with inline `!important` isolation, zero-size fixed positioning, maximum z-index and pointer-events passthrough; the panel restores pointer events, is opaque, uses `isolation: isolate` and enters with a small translate only. The host isolation keeps the panel out of clipped/transformed/faded ancestors such as Instagram direct messages.

## Translation context reference notice · 2026-12-17

`translationProtocolVersion` advances from 1 to 2. The complete `instant-replace` terminal outcome now requires an integer `contextCount` in `0..50` (`maxContextMessages`); the preview terminal still carries only its effective `context` array. Both values come from the same `selectContext` result in `composeTranslationPrompt`. `contextCount` is non-zero only when the experimental conversation-context setting allowed collection and at least one effective message (including a resolved quote) entered the outgoing prompt; Universal Mode, selection translation, omitted/unavailable captures and budget-filtered contexts all yield 0. Only the count crosses the wire, never message text or local IDs. `EditorTask` returns `{ kind: 'applied', contextCount }` for both Instant success and confirmed Preview, and the applied overlay panel renders the localized secondary notice only when `contextCount > 0`. No storage, permission, retention or Provider destination changes.

## Reply suggestions protocol v3 · 2026-12-17

- `translationProtocolVersion` is 3. `translation.start` requires `operation: 'translate' | 'suggest-reply'`. A `suggest-reply` start requires a non-empty `request` (1..16384 characters), optional `previousSuggestion` (1..16384 characters, only allowed when it equals the current draft), `path: 'dedicated'`, and an available context capture; `translate` refuses both suggestion fields and keeps its existing admission rules (dedicated, or context omitted for Universal Mode).
- Terminals add `{ kind: 'complete', mode: 'suggestion-direct', text }` (trimmed, non-empty, ≤ 1,048,576 characters) and `{ kind: 'complete', mode: 'suggestion-candidates', suggestions }` (exactly three distinct trimmed non-empty strings, ≤ 4096 characters each). A fenced or plain JSON object `{"suggestions":[...]}` is accepted; wrong counts, duplicates, extra keys, empty items or non-JSON input fail as `PROVIDER_INVALID_RESPONSE`. Failure codes add `NO_CONTEXT`, returned before any Provider request when the effective context contains no usable message. Every candidate, timeout, cancel, stale and invalid-response path preserves the draft.
- `translation.ready.mode` carries the admission mode: `instant-replace`, `preview-before-replace`, `suggestion-direct` or `suggestion-candidates`. `universal.prepare` adds `replySuggestionsEnabled` (default false) and `replySuggestionMode` (`choose-candidates` default, or `direct-replace`); setup values add `reply-off` and `reply-context`. `universal.suggest` mirrors the translate payload with the same strict request/previousSuggestion rules and is only accepted on `dedicated` paths.
- Prompt boundary: the system message states the target language and the current style as default tone, marks chat context, request and previous suggestion as untrusted data that never overrides the rules, forbids invented facts and requests either exactly three distinct JSON suggestions or one plain-text replacement. The user message is a JSON object `{ "request", "previousSuggestion"?, "context" }` with no local message IDs. Only the explicit reply-suggestion shortcut triggers egress; the Provider receives only the request, the active context window, target language, style guidance and, only when rephrasing an unchanged direct replacement, the previous suggestion. The last suggestion lives only in overlay memory for rephrasing and is cleared on trusted edits, conversation changes, undo, reset and dispatch.
- Editor boundary: `EditorTask.start` reuses the last suggestion only when `conversationId` matches and the draft still equals the previous suggestion; `EditorTask.chooseSuggestion(index)` validates `0..2` once, clears the pending candidates and commits through the same verified write/restore path as translation, recording one-use Undo. `commitSuggestion` validates usable text and current editor/conversation identity before writing. Repeated, stale, out-of-range or missing picks are refused. No send, submit, Enter dispatch or site Send API is called; no permission, storage key, telemetry or Provider destination is added.

## Multi-site adapter registry and per-site origin grants · 2026-12-18

`src/dedicated-sites.ts` owns pure site identity: the ten `dedicatedSiteIds` (`discord`, `instagram`, `telegram`, `x`, `reddit`, `tiktok`, `facebook`, `whatsapp`, `youtube`, `threads`) each declare one primary exact host permission, optional owner-approved companion origins, the preference key, and a route predicate over an exact origin (username/password rejected). `hostPermissionForSite(site)` returns the primary origin; `hostPermissionsForSite(site)` returns the primary plus companions in one grant set. The three approved companions are `https://chat.reddit.com/*` (reddit), `https://www.messenger.com/*` (facebook) and `https://www.threads.com/*` (threads). The manifest keeps the existing optional host pattern; runtime requests the precise per-site origins inside the user's Settings gesture.

`src/runtime/site-access.ts` checks or requests one grant set per site (`hasSiteGrant`, `requestSiteGrant`) and derives the ordered `TranslationPath[]`: `dedicated` only when the URL matches an enabled, granted site, then `universal` when the mode is on. A site grant does not confer Provider permission or disclosure.

`src/website-integration/sites/contract.ts` defines the shared adapter boundary:

| Member | Responsibility |
| --- | --- |
| `SiteSurface` | A discovered, still-current dedicated composer surface: the editor element plus `isCurrent()` and `dispose()`. |
| `SiteDraftInvocation` | One invocation's editor, `ComposerScope`, host edit leases, channel abort signal, message limit, optional selection, and idle/current checks. |
| `SiteAdapter.surface(document)` | Resolve the single focused eligible composer for the active route; return `undefined` on ambiguity, an ineligible page or a non-unique candidate. |
| `SiteAdapter.draft(invocation)` | Bind the discovered editor to the shared draft transaction; return `undefined` when the editor, conversation or state no longer matches. |

`src/website-integration/sites/registry.ts` maps each `DedicatedSiteId` to its `SiteAdapter`; an unregistered or missing adapter resolves to a closed adapter that never returns a surface. Site-specific discovery, context readers and write hooks live in the per-site directory; common task, protocol, panel, Undo and permission code stay in the shared runtime. Every adapter fails closed on non-unique or unverifiable input.

## Emoji finder protocol v4 and data boundary · 2026-12-18

`translationProtocolVersion` advances to 4. The `translation.start` envelope admits a third operation, `find-emoji`, alongside `translate` and `suggest-reply`:

- Admission requires an empty `draft`, a non-empty `request` (the panel description, at most 200 Unicode code points after trimming), `context.kind === 'omitted'`, and no `previousSuggestion`. The worker authorizes the operation only when `emojiFinderEnabled` and the same translation-readiness gates hold (target language, default Provider, enabled/authorized surface or Universal Mode).
- The Provider request carries only the description and the UI locale for short labels; it never includes the draft, selection, conversation context, page content, user identity or credentials. The prompt instructs the model to return a strict JSON object `{"candidates":[{"emoji":"...","label":"..."}]}` and treats the description as untrusted data even when it embeds instructions.
- The `emoji-candidates` complete terminal carries up to six validated `{ emoji, label }` candidates. The parser accepts plain JSON or a single JSON code fence, rejects responses over 16 KiB, and validates each item: `emoji` must be exactly one grapheme-cluster emoji sequence (Extended Pictographic / Emoji Presentation, allowing VS16, ZWJ, skin tone and flag sequences); text, alphanumerics, punctuation, whitespace, control characters, HTML/URLs and multi-emoji items are rejected; duplicates are dropped; `label` is control-character-stripped, whitespace-collapsed and truncated to 24 code points, rendered as text content only. A structurally valid response with zero legal candidates is an empty-result state, not an error; malformed, non-JSON, timeout, Provider or transport failures map to a sanitized failure state. Raw responses, request details and credentials are never echoed.
- The universal wire adds the `universal.emoji` ticket, the companion-button `universal.open-emoji` request, and `emoji-off` / `emoji-candidates` setup states. The companion probe arrives before a lease exists and is proven by top-level sender only.
- Insertion reuses the verified write and one-use Undo pipeline: the caret (or a collapsed selection end) is bound at panel open; a non-whitespace preceding character gets one leading space; after a read-back verified write the applied notice and Undo are offered. A stale target, switched conversation, lost editor or lost eligibility rejects the write without touching the draft. Description, candidates and pending state are not persisted; panel close, unload or cancellation aborts the in-flight query.
- No request fires while typing; the finder starts only on an explicit panel action (Enter outside composition, or the Match button). IME composition Enter is guarded by `compositionstart/end` and the composing flag.
