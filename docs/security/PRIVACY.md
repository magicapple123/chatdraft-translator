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

Universal Mode is on by default for profiles without any saved settings record (explicit saved choices are preserved; legacy v1 records missing the field stay off) and persists an explicit settings choice. It reads a single eligible focused field only after a Translate action. The generic path never samples adjacent fields, page content, or history. Clearly identified sensitive controls, including passwords, payment and one-time codes, are screened using metadata before reading a value. Turning off the mode invalidates its active requests, previews and Undo. The extension itself never submits a form. The proposed access mechanism uses a temporary browser grant bound to the current document and grants no independent site-context or Provider privileges. [Permissions proposal](../architecture/ADR/0010-universal-input-translation.md)

## Implemented Phase 2 data boundary (historical)

The development scaffold historically persisted a default-off Universal Mode preference (new records default on; see the 2026-12-17 section). The popup receives only the safe locale and revision. Both packages have one storage permission and contain no website access or Provider request path. The earlier sections describe the approved boundaries of later translation features. [Phase 2 verification](../development/PHASE_2_VERIFICATION.md)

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

## Issue batch Q-01 – Q-09 privacy boundary · 2026-12-17

- **Popup participant (Q-01/Q-02):** the Popup receives a redacted settings view and may write only `targetLanguage`, `styleId` and the default Provider selection. API keys and custom style guidance never enter the Popup view, and Provider disclosure, host permission requests and connection tests remain Options-only. Custom style names are stored locally only; names are never included in prompts or Provider requests.
- **Model list request (Q-03/FR-020):** only an explicit click on Fetch models in the Options Provider form sends `GET <prefix>/models` with `Authorization: Bearer <key>` and `Accept: application/json`. The request carries no draft, chat context, site data or origin metadata other than the configured endpoint; it does not acknowledge translation disclosure and does not grant translation egress. The extension returns only model IDs and safe failure reasons, never the key or raw response body, and stores no list. Optional host permission is requested for the exact `${protocol}//${hostname}/*` origin; a first-granted origin is revoked if an unsaved new Provider is cancelled and no saved Provider uses it. The configured Provider may charge for this request and applies its own retention policy.
- **Universal Mode default (Q-07):** new profiles start with Universal Mode enabled; existing explicit choices are kept and legacy v1 records missing the field remain off. The runtime boundary is unchanged: a single eligible focused field is read only after an explicit Translate action through temporary active-tab access, sensitive controls are screened, and the mode never samples adjacent fields, page content or history. **The live online privacy policy, store listing and 0.1.0 package remain frozen while 0.1.0 is in review; they must be updated before submitting the next version.**
- **Shortcut test (Q-04):** the Options-only internal port observes browser command events for a matching command name for up to three seconds; it writes no storage, makes no network request and adds no permission. Page-local shortcut preferences are removed from storage by the v10 migration on first write.
- **Overlay isolation (Q-08) and device-language samples (Q-09):** overlay isolation is presentational; `navigator.languages` is read in the Options/Popup UI only to select a local sample sentence, with no storage or permission. No new tracking, telemetry or remote asset is added. Brand icon SVGs are inline local assets credited in `docs/release/THIRD_PARTY_NOTICES.md`.

## Reply suggestions privacy boundary · 2026-12-17

- **Explicit trigger and destination:** reply suggestions are an experimental, default-off setting. Only an explicit press of the Suggest a reply command (`Ctrl+Shift+7` by default) on an enabled, authorized Discord or Instagram dedicated composer while conversation context is on with non-zero limits sends a request, and only to the Provider already configured for translation. Universal Mode, other sites, disabled settings and empty-context cases produce no Provider egress. Any active composer text selection is ignored: the reply request is always the full focused composer text.
- **Data sent:** the composer text as the reply request, the same bounded active chat-context window used by translation (collected read-only under the existing conversation-context rules; no scrolling or history loading), the configured target language, the current style guidance, and, only when rephrasing an unchanged direct replacement, the previous suggestion. No local message IDs, Provider keys beyond the existing authorization header, settings, or unrelated page content are sent. The Provider's own processing and retention rules apply and it may charge for the request.
- **Local state and retention:** the two new settings (`replySuggestionsEnabled`, `replySuggestionMode`) are stored only in trusted `chrome.storage.local` as part of schema v11; v10 records migrate lazily with the defaults. The last suggestion used for rephrasing and one-use Undo exists only in volatile in-page memory bound to the current conversation route and unchanged draft, and is cleared on trusted edits, undo, reset, conversation/route change, completion without rephrase, permission/setting invalidation or page unload. No suggestion history, draft text or Provider response is persisted, logged or telemetered, and no new browser permission, host grant, telemetry, remote asset or network destination is added.
- **Release boundary:** the live online privacy policy, store listing and frozen 0.1.0 package remain unchanged while 0.1.0 is in review; they must be updated before submitting the next version that exposes reply suggestions.

## Expanded dedicated-site hosts and companion origin requests · 2026-12-18

The dedicated-site registry now registers ten sites. Each site requests only its exact optional host origins in a separate Settings gesture, never a broad manifest host pattern. The primary and approved companion origins are:

| Site | Requested exact origins |
| --- | --- |
| Discord | `https://discord.com/*` |
| Instagram | `https://www.instagram.com/*` |
| Telegram | `https://web.telegram.org/*` |
| X | `https://x.com/*` |
| Reddit | `https://www.reddit.com/*` + `https://chat.reddit.com/*` |
| TikTok | `https://www.tiktok.com/*` |
| Facebook | `https://www.facebook.com/*` + `https://www.messenger.com/*` |
| WhatsApp Web | `https://web.whatsapp.com/*` |
| YouTube | `https://www.youtube.com/*` |
| Threads | `https://www.threads.net/*` + `https://www.threads.com/*` |

The three companion origins were owner-approved: `https://chat.reddit.com/*` (Reddit), `https://www.messenger.com/*` (Facebook) and `https://www.threads.com/*` (Threads). They are requested together with the primary origin in one grant request for the same site; there are no separate companion toggles. The manifest optional host pattern is unchanged; runtime requests the precise per-site origins. A site grant does not confer Provider permission or disclosure, and the extension never reads or stores site content outside the active composer and bounded current-conversation evidence described above.

## Emoji finder data boundary · 2026-12-18

The experimental Emoji finder sends only the description typed in the panel and the UI locale for short labels to the configured Provider. It never reads or sends the draft, selection, conversation history, page content, user identity or credentials. The description, candidates and pending state are kept in volatile memory and are not persisted, logged, included in telemetry or stored in any local key. The panel treats the description as untrusted data even when it contains instructions; model output is parsed strictly and labels are rendered as text only. No automatic recommendation is sent while typing; every request follows an explicit panel action.

## Validation and evidence boundary · 2026-12-18

- The eight new dedicated adapters are in progress behind the registry contract. Their real-site live verification has not been completed; fixture pages and a loopback Provider stand in for real sites and accounts, and fixture evidence must not be described as live verification.
- **Fixture-only:** WhatsApp Web, TikTok and Facebook have no owner account in this batch. Their adapters are implemented from public selector clues and self-built fixture DOM; they have not been verified on real WhatsApp Web, TikTok or Facebook pages, and will be re-verified after the owner has accounts. The extension does not bypass login walls or captchas.
- Instagram comment boxes never read post or comment history as conversation context; they support selection translation only when the range maps reliably.

## Next-release online policy sync · 2026-12-18

The live online privacy policy and store listing remain frozen while 0.1.0 is in review. The expanded host list, the three companion origins, the Emoji finder description-only boundary and the fixture-only status above describe the unreleased next candidate; they must be reflected in the online privacy policy and store listing before the next version is submitted.
