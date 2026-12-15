# Privacy and Data Handling

The [PRD](../product/PRD.md) defines the product's frozen commitments and records the approved disclosure timing and endpoint policy. This specification is a release input.

## Data flow and lifecycle

| Data | Source and collection | Use, destination and lifetime |
| --- | --- | --- |
| UI locale, target, mode, style and context settings | User settings and defined defaults | Local extension settings only. Persist until edited, deleted where applicable, or extension storage is removed. The selected target/style constraints are included in translation requests. |
| Provider name, endpoint, model, supported parameters and Key | User enters these in a trusted extension settings page | Validated and retained in trusted `chrome.storage.local`. Trusted runtime supplies the authorization header and the necessary request parameters only to the validated configured Provider. Users can replace or delete a Provider and its saved Key. |
| Provider destination confirmation | User confirms the default Provider's exact receiving endpoint in Options and grants browser access | Store its exact endpoint and Provider ID in trusted local settings. A destination change or Provider deletion removes the confirmation. Browser host access is managed separately and is required at request time. |
| Draft | Current eligible composer, collected on explicit Translate | Sent to the configured Provider for translation. Keep only volatile request and UI state in the extension. A verified replacement may leave a scoped in-memory original/result pair for Undo. |
| Context excerpt and quote | Active composer's conversation, collected on explicit Translate | Minimum needed bounded context sent to the same Provider. Defaults are 10 messages and 2,000 tokens before independent safety limits. Use context only for that task. Preview may render the effective excerpt read-only. |
| Result | Configured Provider | An in-memory verified translation can populate the eligible editor or Preview. Partial text is limited to ephemeral UI feedback. Keep no extension translation history. |
| Operational state | Task orchestration and browser | An allowlisted error category, duration, cancellation reason or ephemeral task ID can aid local testing. No telemetry, raw traces, durable diagnostic history, or default diagnostic export. |

The website continues handling its normal chat UI. The user sends the message. The extension never submits messages. Chat content, prompts derived from chat, translated outputs and API Keys never go to a developer service. Clear task, context and Undo memory on dismissal, completion when no longer needed, navigation, supersession or node/permission invalidation as applicable. The Provider's own retention and processing rules apply to data already sent. Local deletion cannot recall an external request.

## Required controls

- Restrict local storage to trusted extension contexts before credential use. Treat storage as local browser storage, with no secure-vault or encryption promise. Prefer inspecting redacted configuration models and avoid retaining extra credential copies.
- Run Provider requests only in the privileged runtime from a validated captured configuration. Enforce current grants, declared policy, normalized destination, secure transport, no credential-bearing redirect, and no raw destination or header commands from content. Keep secrets out of URLs, webpage DOM, messages accessible to ordinary pages, console logs, build artifacts and Git.
- Bind content to the current allowlisted site, valid frame, document and eligible composer. Restrict context to its conversation and collect only when requested. Avoid full-page extraction, background observation of unrelated chat text and forced transcript retrieval.
- Treat draft, collected messages and model outputs as untrusted. Use bounded, role-separated model input, structural instructions, no tools and checked output. Render output as text and bind commit to the exact task and editor.
- Accept only allowlisted error details from the Provider and browser. Avoid recording endpoint query values, raw URLs in diagnostics, account IDs, headers, error bodies, complete messages and result text. Review redaction before every diagnostic or release expansion.
- Abort on grant loss, invalidate pending writes and Undo, and guide users to manage permission. Deletion of active Provider configurations invalidates affected use as defined by the lifecycle tests. Include installation, revocation, removal and upgrade privacy checks in both browsers.

## Release disclosure to validate

Suggested English copy for the review gate.

> When you translate, ChatDraft Translator sends your draft and necessary messages from the current conversation to the AI provider you configure. That provider handles the data under its own policies. ChatDraft Translator does not keep a translation history.

The localized disclosure will identify the destination and explain how to manage context and permission access. The [UI spec](../design/INTERACTION_SPEC.md), [permissions ADR](../architecture/ADR/0008-permission-strategy.md), and [security tests](../quality/TESTING.md) cover placement and verification. Final store disclosures must match the packaged extension and the observed egress behavior.

## Approved access and destination boundaries · 2026-12-14

The [PRD addendum](../product/PRD.md) resolves the timing and endpoint questions referenced above. A receiving Provider's destination and the data types appear during setup and before the first transfer to each new or changed destination. Approved Provider transport is HTTPS or explicitly configured HTTP loopback to a service on the user's machine. The local service remains the configured processor and may apply its own logging or onward-transfer policy. The extension validates the exact endpoint and prevents redirects. A site grant and a Provider host grant remain independent authorizations.

Universal Mode is off by default and persists an explicit settings choice. It reads a single eligible focused field only after a Translate action. The generic path never samples adjacent fields, page content, or history. Clearly identified sensitive controls, including passwords, payment and one-time codes, are screened using metadata before reading a value. Turning off the mode invalidates its active requests, previews and Undo. The extension itself never submits a form. The proposed access mechanism uses a temporary browser grant bound to the current document and grants no independent site-context or Provider privileges. [Permissions proposal](../architecture/ADR/0010-universal-input-translation.md)

## Implemented Phase 2 data boundary (historical)

The development scaffold persists a schema version, settings revision, chosen interface language and the default-off Universal Mode preference. The popup receives only the safe locale and revision. Both packages have one storage permission and contain no website access or Provider request path. The earlier sections describe the approved boundaries of later translation features. [Phase 2 verification](../development/PHASE_2_VERIFICATION.md)

## Packaged Provider access · 2026-12-14

Options displays the exact receiving endpoint and data types before offering the optional browser host grant. The worker records confirmation only for the current Provider revision and exact protocol, host, port and path. A host grant may span multiple ports and paths. The application requires a new confirmation after a destination change, including when the browser grant is still present. Revocation prevents authorization until access is restored. Options and Popup preserve their redaction boundaries. The packaged browser-to-editor translation route is pending. [Provider access evidence](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification)

## Packaged Universal Mode data flow · 2026-12-14

The explicit Translate command uses temporary access to the top-level document. Preparation observes interaction metadata on the eligible field and cannot send a request. An admitted retry transfers the selected field's draft only to the acknowledged Provider. The normalized request contains an empty conversation context. The injected script has no credential store or Provider network dependency. Local Preview displays the original and result with text rendering in a closed shadow tree. The task and Undo baselines are volatile. Tests observed active socket cancellation and zero later unconfirmed egress after access removal or an endpoint edit in both installed browsers. [Verification](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

## Selection translation · 2026-12-15

Selection translation is a separate Settings switch, off by default. When it is enabled and the user invokes Translate with a non-empty selection, the extension reads the focused field to map that range and sends only the selected substring to the configured Provider; the rest of the field is not transmitted or retained. A non-collapsed selection that cannot be mapped reliably is refused locally. Selection mode omits conversation context, including on the Discord path, and never samples other fields or page text. A changed text or selected range makes a waiting task stale before write or Preview confirmation. With no selection, or with the switch off, the existing whole-field boundary applies. Sensitive controls, authentication, payment and one-time-code fields remain ineligible. The selected text and Undo baseline stay in memory for the active task; Undo restores only the replaced range. [Contract](../architecture/API_CONTRACTS.md#selection-translation-and-settings-schema-v7--2026-12-15)

## Experimental conversation context · 2026-12-15

Conversation context is a separate experimental Settings switch, off by default, in schema v8. It applies to non-selection dedicated Discord server-channel and Instagram direct-message requests. When it is off, the extension sends no conversation context and does not read the channel transcript for the request; the request is draft-only and Preview reports that only the draft was sent. When the user explicitly enables it and the context token limit is non-zero, the existing bounded recent-message and verified-quote limits apply. Selection translation never sends conversation context. Turning the switch off invalidates current preparation leases. Existing records migrate with the switch off. [Contract](../architecture/API_CONTRACTS.md#experimental-context-and-settings-schema-v8--2026-12-15)

## Translation style settings

The saved custom guidance is an Options-only preference. When it is the active style, it is sent with the draft to the selected Provider as bounded style guidance. The selected built-in style contributes its fixed translation instruction. Universal Mode does not transmit conversation context. Dedicated context preferences apply to the scoped conversation collectors when those integrations are available. [Verification](../development/PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md)

## Discord server-channel implementation

The packaged Discord adapter collects scoped channel messages only after an explicitly admitted translation action and only when experimental conversation context is enabled. It includes only the current composer draft (or selected substring in selection mode) and the processed context that fits the configured message and token budgets. A uniquely identified reply is prioritized. Unknown or ambiguous reply identity is omitted, and context collection failure falls back to the draft alone. Preview displays the effective context returned by the selected Provider. Universal Mode on the same page remains a separate draft-only route. Live packaged site access and Provider transfer were recorded in signed-in Chrome and Edge server channels. The extension does not retain chat or translation history. [Verification](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15)

## Provider connection checks · 2026-12-15

When the user selects Test for a saved Provider, the trusted extension worker sends a fixed synthetic connection-check prompt to that Provider's configured model. The request contains no user draft, conversation context or site content. The Provider receives the saved API key in an authorization header and may charge for the request. Its own processing and retention policies apply. ChatDraft Translator keeps neither the test prompt nor response and returns only a sanitized success, cancellation or failure category to Settings.

## Instagram direct messages · 2026-12-15

The owner requested Instagram Direct Messages as a second adapted site. Enabling it from Settings requests only the exact `https://www.instagram.com/*` optional host; enabling the site without that grant is refused. On an explicit command the adapter reads the focused Lexical composer and, when experimental conversation context is enabled and its limits are non-zero, bounded currently mounted visible message text from the origin thread’s `IGDMessagesList` (see the Instagram conversation-context section below). With context off or a zero limit, the request carries no context and no message text is read. It never scrolls or loads hidden history, never infers sender names and never resolves reply quotes. Instagram selection translation is not supported and a non-collapsed selection is refused. A one-use in-memory Undo snapshot restores the original draft; no chat history is stored. The extension does not click Send, press Enter, submit or mutate the message list. The same sandboxed content-script/wire boundaries and two-minute lease apply. [ADR-011](../architecture/ADR/0011-instagram-direct-message-adapter.md)

### Instagram conversation context · 2026-12-16

When the user explicitly triggers a whole-draft translation while the shared experimental context switch is on and both context limits are non-zero, the Instagram binding may read only currently mounted visible `[role="article"][aria-roledescription="message"]` articles inside the current thread’s `IGDMessagesList`. It reads their text with the shared `readMessageBody` verifier, bounded by the same message-count and token budget and Preview as Discord. It does not scroll, fetch or reconstruct older history; it skips media-only articles and hidden, non-message or outside-list content; it assigns no sender names and leaves quoted replies unresolved. Capture fails closed to draft-only on ownership/route/DOM changes. With the switch off or either limit zero, the shared capture path returns omitted context before enumerating messages, so no message text is read. No new permission, storage, telemetry, history or network destination is added. [Verification](../quality/TESTING.md#instagram-conversation-context--2026-12-16)
