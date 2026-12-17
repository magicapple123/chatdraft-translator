# ChatDraft Translator Product Requirements

**Version 1.0 reconstructed · 2026-12-14**

The project owner supplied the frozen product and i18n baseline in the initial handoff. The referenced prior PRD v1.0 draft was absent from the inspected local and GitHub locations. This document reconstructs it with new stable trace IDs. Proposed technical designs and pending product choices are tracked separately in the [ADRs](../architecture/ADR/README.md) and [risk audit](../development/PROJECT_RISK_AUDIT.md).

> Evidence status (2026-12-16): the requirement text below, including its owner-approved addenda, remains the product authority. Implementation and verified evidence live in [TESTING](../quality/TESTING.md), the [scenario manifest](../../tests/scenario-manifest.json) and `pnpm agent:context`; early baseline statements about pending implementation describe the original reconstruction, not the current checkout.

## Product and audience

**Write naturally. Chat globally.**

People who communicate across languages in online communities, personal chats, and working groups can translate an unsent draft directly in their existing composer. Context helps preserve references, tone, and intent. The user remains responsible for reviewing and sending the message.

Prioritize translation, native chat workflows, bounded context, user control, privacy, reliability, simple architecture, evidence from actual use, and calm interface behavior. The MVP targets Chrome and Microsoft Edge using Manifest V3 with independent integrations for Discord, Telegram Web, Reddit, X, and WhatsApp Web.

## Functional baseline and traceability

Requirement IDs remain stable. Retire an ID explicitly if necessary. The module column names planned ownership and the case column points to [planned verification](../quality/TESTING.md). All runtime acceptance results are **Pending implementation and verification**.

| ID | Requirement and observable acceptance | Planned module | Cases |
| --- | --- | --- | --- |
| FR-001 | Provide Chrome and Edge MV3 builds. Each of the five named sites has its own verified adapter for the approved conversation surfaces. | Extension Runtime, Website Integration | TC-09, TC-10–TC-15 |
| FR-002 | Default to Instant Replace with full-result and draft checks. Provide Preview Before Replace with the original, completed translation, read-only scoped context, Confirm, and Cancel. Preview and actions stay bound to the task and composer. | Website Integration, Product UI | TC-04, TC-05, TC-06, TC-18 |
| FR-003 | Ask users to select a target language at first use. Retain and edit the choice in settings. Determine source language automatically from text and available context, preferring model judgment where detection is uncertain. UI locale is independent. | Product UI, Translation Core, Infrastructure | TC-01, TC-07, TC-17 |
| FR-004 | Translate the current draft on an explicit action and return an intact, valid translation. Streaming provides progress while awaiting a complete result. Model outputs cannot call tools or perform webpage actions. | Extension Runtime, Translation Core | TC-01–TC-04, TC-08, TC-16 |
| FR-005 | Ship Natural (default), Casual, Friendly, Playful, Professional, and Literal. Each uses a stable dedicated instruction. Users can save up to 20 named custom styles (unique names 1–40 characters, guidance up to 1,024 UTF-8 bytes), select one from Options or the Popup, and create, rename, edit or delete them in Options; deleting the selected style atomically falls back to Natural, and style names never enter prompts. Style preview source sentences follow the browser interface/device language across 39 supported languages with a same-language note; only the eight existing translated samples show tone rewrites. | Translation Core, Product UI | TC-01, TC-07, TC-17 |
| FR-006 | Collect only from the active composer's conversation, only when translation is triggered. Default to 10 messages and a 2,000-token contextual budget, with user-configurable counts and budget, an independently derived hard limit, quote priority, and read-only preview. Keep the source draft intact and fall back to draft-only if collection fails. | Website Integration, Context Engine | TC-02, TC-05, TC-10–TC-14, TC-16 |
| FR-007 | Use BYOK with multiple saved OpenAI-compatible configurations and one selected default Provider for dispatch. Users can configure name, Base URL, API Key, model and supported parameters, and delete configurations. Use the configured service. Provider cards show host-derived brand icons, show the default service only as a badge, group actions in the card header and show the connection-test notice once per list. | Trusted settings, OpenAI-compatible Provider, Product UI | TC-03, TC-07, TC-08, TC-16 |
| FR-020 | From the Options Provider form only, let the user fetch model IDs from the validated Provider base URL (`/models`). Require the exact optional host origin permission in the click gesture; send only `Authorization: Bearer` and `Accept: application/json` without draft or conversation content; reject redirects and credentials/query/fragment; enforce a 10-second timeout, cancellation, 512 KiB response limit, 500 models and 200-character IDs; return model IDs only, never the key or raw body; map failures to safe reasons; offer a selectable model list with a manual-entry switch; revoke a newly granted permission when an unsaved new Provider is cancelled and no saved Provider uses that origin. Fetching models does not acknowledge translation disclosure. | Trusted settings, Extension Runtime, OpenAI-compatible Provider, Product UI | TC-03, TC-08, TC-23 |
| FR-021 | Add an experimental, default-off Reply suggestions browser command (default Ctrl+Shift+7) that works only on enabled, authorized Discord and Instagram chat composers while conversation context is on with non-zero message and token limits; Universal Mode and other sites are not eligible. On the explicit command, treat the entire composer text as the reply request (ignoring any active text selection or selection-translation setting) and send only that request, the active context window, the target language, the current style and, only when rephrasing an unchanged previous suggestion, that previous suggestion to the configured Provider. Present either exactly three distinct candidate replies (the draft changes only after the user picks one) or one direct replacement; pressing the command again on an unchanged direct replacement rephrases it. Preserve the draft on every failure, cancellation or stale state, never send messages, never persist suggestion state, and keep the existing single-use verified Undo. | Translation Core, Extension Runtime, Website Integration, Product UI | TC-26 |
| FR-008 | Cancel or supersede an earlier task for the same composer. Independent composers proceed independently. Network, credential, provider, timeout, cancel, interrupted streaming, invalid response and empty output preserve the draft. Provide clear feedback and a deliberate retry. Context failure downgrades to draft-only. | Task orchestration, Provider, Product UI | TC-02–TC-05, TC-08, TC-15 |
| FR-009 | Replace only a completed success for the latest task, in the original, still-valid composer and conversation, with its original text and revision intact. Preserve new typing and composition. A verified successful write persists in the host site's editor state and remains editable. | Runtime orchestration, Website Integration | TC-04–TC-06, TC-10–TC-15 |
| FR-010 | Provide Undo by button and shortcut after a verified replacement. Keep a volatile original/result snapshot, bound to the same unchanged composer and conversation. Invalidate it when the page, editor, conversation, or revision changes. | Website Integration, Extension Runtime, Product UI | TC-05, TC-06, TC-09–TC-15, TC-18 |
| FR-011 | Provide translation and Undo through Chromium Commands. In Settings, list only the browser-managed extension commands read-only, detect Chrome, Edge or an unknown browser, open the matching internal shortcut-settings page with copy-address fallback, and let each assigned command row run a three-second in-page recognition test through the background command listener without writing storage or making network requests. Page-local shortcuts are removed; query only this extension’s commands. | Extension Runtime, Product UI | TC-09–TC-15, TC-18, TC-24, TC-25 |
| FR-012 | The user manually submits chat. Extension UI and every success, failure, retry, cancel, and Undo path avoid clicking Send, dispatching sending keys, submitting forms, or invoking site send APIs. | Website Integration, Product UI | TC-05, TC-06, TC-08, TC-10–TC-15 |
| FR-013 | Default to English (`en`) regardless of browser settings. Support explicitly selected Simplified Chinese (`zh-CN`). Persist the choice and apply it across open product surfaces without a reload or interference with settings, tasks, or draft content. Cover all user-visible copy and English fallback. | Product UI, localization, Infrastructure | TC-07, TC-17, TC-18 |
| FR-014 | Provide clear first-run setup, site permission and shortcut guidance, and a third-party data disclosure. Users can see which service receives their draft and necessary context when they translate. Handle unavailable access through a clear, localized flow. | Product UI, Extension Runtime | TC-07–TC-09, TC-15, TC-17–TC-19 |

## Nonfunctional requirements

| ID | Acceptance | Planned module and cases |
| --- | --- | --- |
| NFR-001 | Use least privilege, local configuration, privileged credential and network handling, untrusted-context isolation, and sanitized diagnostics. Keep full chat, draft, and translation history out of persistent storage and debug logs. Use no developer translation backend or unauthorized content analysis. | Runtime, Infrastructure, Translation Core · TC-02, TC-03, TC-07, TC-08, TC-15, TC-16 |
| NFR-002 | The interface is simple, restrained and responsive across states and both locales. Preserve input focus and IME, provide keyboard access and legible contrast, and honor reduced motion. Verify with actual visuals and measured performance. | Product UI and Integration · TC-05, TC-06, TC-17, TC-18 |
| NFR-003 | Use strict TypeScript, real lint/build checks, reproducible CI, auditable boundaries, deterministic tests, and independent browser, site, and Provider evidence. Document failures, risk, and acceptance accurately. | All domains · TC-01–TC-19 |
| NFR-004 | Keep an English project baseline, synchronized Simplified Chinese README, current handoff records, build and release evidence, an English development workflow, and verified release disclosures. Publish only after release requirements are met. | Repository and release · TC-15, TC-17–TC-19 |

## Key flows

1. **First run.** English is visible. The user selects a target language, configures their Provider, receives the data-disclosure and permission guidance, and can switch interface language in settings.
2. **Translate.** A valid focused draft is snapshotted on a user action. Collect currently available context from that conversation. Dispatch to the selected Provider. Show bounded progress without changing the draft.
3. **Instant Replace.** Commit only the verified full result after the draft and task checks. Offer Undo while the replacement remains valid. The user may edit or send.
4. **Preview Before Replace.** Show original, complete translation, and read-only context for that request. Confirm rechecks the same invariants. Cancel, a superseding task, and invalidated editors cannot commit.
5. **Recovery.** Cancel, edit conflict, stale state, network interruption, missing permission and incompatible responses leave the user's draft intact. Show an actionable state, use draft-only fallback when context is unavailable, and create a new snapshot on explicit Retry.

## Scope boundaries and decisions

MVP focuses on draft translation. Incoming-message and full-page translation, automatic sending, history, cloud sync, OCR, voice and attachment parsing, a developer backend, unauthorized analytics, and a Provider plugin ecosystem are outside scope. Export/import, site-specific preferences, richer model profiles, and additional locales are evaluated as future capabilities. [User scenarios](USER_SCENARIOS.md) provide representative acceptance flows.

Outstanding owner decisions cover host grants, endpoint transport, exact Reddit and X conversation surfaces, and timing of third-party disclosure. See Q-01 through Q-04 in the [risk audit](../development/PROJECT_RISK_AUDIT.md). The context hard ceiling, browser floor, provider-specific completion evidence and supported editor write paths require technical testing. Apache-2.0 and the supplied icon were explicitly confirmed by the owner.

## Approved addendum · Version 1.1 · 2026-12-14

This addendum resolves the four outstanding product decisions in the reconstructed 1.0 baseline above and adds FR-015. The owner selected the recommended options for Q-01, Q-03 and Q-04 and selected the loopback HTTP option for Q-02. Acceptance results remain pending implementation and verification.

| Decision | Approved behavior |
| --- | --- |
| Q-01 | Request optional permission when the user enables an individual supported site. Request access to the configured Provider host in a separate explicit action. Respect denial and revocation. |
| Q-02 | Accept HTTPS Provider endpoints and explicitly configured HTTP loopback endpoints on the user's own machine. Remote or LAN HTTP and automatic redirects are outside the approved transport scope. Verify with TC-21. |
| Q-03 | Reddit Chat and X private direct-message/Chat composers are required in the respective dedicated launch integrations. Generic draft translation in other eligible fields is governed by FR-015. |
| Q-04 | Show the receiving Provider destination and the data types during setup and before first transfer to each new or changed destination. Subsequent transfers use the user's deliberate Translate action without repeating the onboarding disclosure. |

| ID | Requirement and observable acceptance | Planned module | Cases |
| --- | --- | --- | --- |
| FR-015 | Provide a persisted Universal Mode switch in Settings, on by default for profiles without any saved settings record; saved explicit values are preserved and older v1 records missing the field stay off. Users can disable it; runtime still activates only on an explicit Translate action through temporary active-tab access. When enabled, Translate can use the focused eligible text editor on a regular web page, including sites without a dedicated adapter. Browser access and a supported editor are prerequisites. Capture only that field's draft on an explicit Translate action, use the configured Provider, and apply the existing mode, safety checks, cancellation, Preview and Undo. Pending generic tasks and Undo become invalid when the user turns the mode off. | Product UI, Extension Runtime, Website Integration, Infrastructure | TC-07, TC-08, TC-15, TC-17, TC-18, TC-20 |

Universal Mode covers ordinary editable text fields and compatible rich-text editors, including non-chat fields. Protected browser UI and pages, inaccessible frames, and identified sensitive fields such as passwords, authentication codes and payment entries are ineligible. A page or editor that cannot support a verified safe write receives localized unavailable guidance. The extension never submits a form or sends a message.

Use an eligible site-specific adapter when its site permission and conversation scope are valid. That path keeps its approved bounded chat context. The generic path sends only the focused field's draft, with no adjacent fields, page text or guessed conversation. Both paths use the same translation settings and valid result checks. A Provider host grant does not confer Website Integration eligibility. [Technical proposal](../architecture/ADR/0010-universal-input-translation.md)

### Owner-approved selection translation · 2026-12-15

The default-off Selection translation setting lets an explicit Translate action operate on the selected substring of a supported field: only that substring is sent and replaced, with matching range-only Undo, and no conversation context is captured. With no selection the existing whole-field behavior applies. Supported scope is native text, search, URL and telephone inputs, textareas, the standalone plaintext contenteditable shape and the Discord composer; email inputs remain whole-field only because Chromium exposes no selection offsets. Sensitive fields remain ineligible. The owner also approved removing the mandatory first-invocation refocus for ordinary typing while retaining blocking for an observed composition. [ADR-010](../architecture/ADR/0010-universal-input-translation.md#selection-translation-and-one-step-invocation--2026-12-15)

### Owner-approved experimental context and supported-site settings · 2026-12-15

The owner directed that conversation context for draft translation be an experimental feature, off by default, and that Settings show the currently adapted sites with their icons. Schema v8 adds a default-off `experimentalContextEnabled` switch. Conversation context is captured for a dedicated Discord translation only when this switch is on and the existing limits allow a non-zero budget; the current defaults of 10 recent messages and 2,000 estimated tokens apply only after explicit opt-in. Selection translation still omits conversation context. Turning the switch off invalidates existing preparation leases and pending context. This addendum overrides FR-006's default context behavior for the current candidate until the owner approves general availability.

Settings lists currently adapted sites; Discord server channels is the only dedicated site in this candidate, with its mark and scope shown in a Supported sites section. Universal Mode remains a separate opt-in path for ordinary fields. All schema v1-v7 records migrate with the experiment off and preserve their existing settings. [ADR-010](../architecture/ADR/0010-universal-input-translation.md#experimental-context-and-supported-sites--2026-12-15)

## Owner-approved milestone scope · 2026-12-14

The current delivery focuses on the dedicated Discord adapter, verification in Chrome and Microsoft Edge, and local delivery closeout. Dedicated Telegram Web, Reddit, X and WhatsApp Web integration work is deferred for this milestone. The existing opt-in Universal Mode retains its own eligible-editor scope and draft-only privacy boundary. [Milestone plan](../development/IMPLEMENTATION_PLAN.md#current-discord-only-delivery)

## Owner-approved release scope · Version 1.2 · 2026-12-14

The first release candidate is limited to Discord server channels. Discord direct messages and threads are deferred to later milestones. Dedicated Telegram Web, Reddit, X and WhatsApp Web integrations remain deferred. The five-site requirement in FR-001 remains the long-term product target and does not describe the current release candidate. Universal Mode remains a separate opt-in path for eligible focused webpage fields.

For the current release candidate, Discord acceptance covers server-channel routing, scoped context, Preview Before Replace, Instant Replace, guarded Undo, cancellation, permission loss and no automated submission. Do not claim direct-message, thread or other dedicated-site support until their separate implementation and acceptance work is complete.

## Owner-approved settings controls · Version 1.3 · 2026-12-15

The user requested and approved direct Provider connection testing and editable in-page shortcuts in Settings. This additive update does not change the release's Discord server-channel site scope.

| ID | Requirement and observable acceptance | Planned module | Cases |
| --- | --- | --- | --- |
| FR-016 | Let the user test each saved OpenAI-compatible Provider from Settings. After an explicit Test action, send only a fixed synthetic connection-check request through the trusted runtime, bound to that saved Provider revision, exact disclosed endpoint and browser host grant. Never include a draft or conversation context. Validate a complete response, show a localized sanitized outcome, support cancellation and disclose that the service may charge. | Trusted settings, Extension Runtime, OpenAI-compatible Provider, Product UI | TC-23, TC-25 |
| FR-017 | **Superseded 2026-12-17:** page-local Translate/Undo shortcuts are removed. Settings shows only browser-managed extension shortcuts (see FR-011); v10 migration drops the old page-shortcut preferences while preserving all other settings. | Settings, Extension Runtime, Product UI | TC-24, TC-25 |

Provider connection testing reuses the saved Provider and does not change which Provider handles translations. A test request may incur Provider usage charges. The Provider's own data policy applies to that synthetic request. Browser-managed commands remain configured by Chrome or Edge. Page-local shortcuts do not grant new website access.

## Owner-approved Instagram direct-message addendum · Version 1.4 · 2026-12-15

The owner asked to add Instagram to the adapted sites and authorized observation and testing in their signed-in Microsoft Edge window, with the explicit rule that no message may be sent. This addendum extends the release site scope to **Discord server channels and Instagram direct messages**. Earlier Discord-only statements describe the pre-addendum candidate; the five-site list in FR-001 remains the long-term target beyond this addendum.

| ID | Requirement and observable acceptance | Planned module | Cases |
| --- | --- | --- | --- |
| FR-018 | Add an Instagram Direct Messages adapter for exact `https://www.instagram.com/direct/t/<numeric-thread-id>/` routes. Enable it with its own default-off Settings switch and exact optional host grant, separate from Discord. Translate the focused plain Lexical composer draft through the shared Preview / Instant Replace / one-use Undo / browser-Command behavior. Do not read the transcript or send conversation context in this version; a non-collapsed selection fails closed instead of falling back to the whole draft. Never click Send, dispatch Enter, submit, or mutate the message list. | Website Integration, Extension Runtime, Product UI, Settings | TC-22, TC-25 |

The v1 Instagram adapter accepts a single plain Lexical paragraph only and always returns `context: {kind: 'omitted'}`. Chat history is windowed, has no stable message identifiers or timestamps, and does not expose reliable sender roles, so this slice never reads or scrolls it. Preview defaults, Provider credentials, conversation-context preferences (Discord-only), selection settings, browser Commands remain unchanged; switching threads within one tab is subject to the existing Chromium sender-URL limitation and may require a reload. No automatic submission or message-list mutation is part of this adapter.

## Owner-approved Instagram conversation-context addendum · Version 1.5 · 2026-12-16

The owner asked that Instagram also support reading conversation context. This addendum extends the Instagram adapter for the next release: the existing default-off experimental conversation-context setting and limits may include bounded recent messages from the current Instagram direct-message thread when the user explicitly translates a whole draft. The shared switch and limits remain the only gate. The 0.1.0 package currently in Microsoft Edge Add-ons review is unchanged and remains draft-only; any new package needs a new version and refreshed privacy/listing review.

| ID | Requirement and observable acceptance | Planned module | Cases |
| --- | --- | --- | --- |
| FR-019 | With experimental conversation context enabled, an explicit whole-draft Instagram direct-message translation may read only currently mounted visible message articles inside the current `IGDMessagesList` and send at most the configured message-count and token budget, in chronological order, using the existing Preview. Do not scroll or load hidden history. Skip media-only, hidden, non-message and outside-list content. Do not resolve quoted replies, do not infer sender names, and do not add selection context. With the setting off or either limit zero, return omitted context and read no message text. | Website Integration, Extension Runtime, Product UI, Settings | TC-22, TC-25 |

The Instagram resolver shares the `ConversationResolver` and `captureConversation` contract with Discord. Visible message articles are ordered by their current DOM order (observed oldest to newest) and receive capture-local opaque IDs. The shared text reader is bounded at 64 ancestors after the live tree measured 37 levels. No new permission, storage, telemetry, history or network behavior is added. See [INSTAGRAM_CONTEXT_PLAN](../development/INSTAGRAM_CONTEXT_PLAN.md).


## Owner-approved issue batch · Version 1.6 · 2026-12-17

On 2026-12-17 the owner approved Q-01 – Q-09 for the next release (0.1.0 frozen artifacts remain unchanged). This addendum records the product-facing changes; implementation detail is in [ISSUE_BATCH_2026-12-17_PLAN](../development/ISSUE_BATCH_2026-12-17_PLAN.md).

- **Popup quick settings (Q-01/Q-02):** the 360px Popup reads and writes only `targetLanguage` and `styleId` plus the default Provider selection; it shows Provider summaries and read-only access state, never API keys or style guidance. Settings destinations (`#providers`, `#custom-style`) focus the relevant control.
- **Named custom styles (Q-02):** schemaVersion 10 stores up to 20 named custom styles, migrates valid legacy custom guidance into one unnamed entry lazily, and atomically falls back to Natural when the selected style is deleted.
- **Provider page and model discovery (Q-03):** redesigned Provider cards, localized placeholders, host-based brand icons with a generic fallback, and the FR-020 model-list request from Options. Brand icons come from Simple Icons (CC0) paths, LobeHub Icons (MIT) paths and official marks listed in [THIRD_PARTY_NOTICES](../release/THIRD_PARTY_NOTICES.md); fetching models requires exact optional host permission and never equals translation disclosure.
- **Shortcut settings (Q-04):** page-local shortcuts and their preferences are removed in schemaVersion 10; the Settings section shows read-only browser shortcuts, browser-specific open/copy entry points and a three-second recognition test in Options.
- **Context copy and site icons (Q-05/Q-06):** the conversation-context description uses generic wording with a labeled supported-sites icon row; Discord and Instagram share one 24px site mark in Sites & permissions and Context settings. Status messages still name sites when action is needed.
- **Universal Mode default (Q-07):** new profiles default to on; explicit saved values and v1 missing-field fallback (off) are preserved; runtime permissions and temporary active-tab behavior are unchanged. The live privacy policy and store listing remain frozen for 0.1.0 and must be updated before submitting the next version.
- **Universal overlay isolation (Q-08):** the shadow host mounts on `document.documentElement` with `!important` isolation and an opaque panel; the entry animation uses a small translate only. This also fixes the hidden panel observed on Instagram direct messages.
- **Device-language style samples (Q-09):** the style preview source sentence follows `navigator.languages` across 39 languages with `lang` and `dir="auto"`, falling back safely and showing a same-language note when source and target match.

## Owner-requested translation context notice · 2026-12-17

After a verified replacement succeeds, the applied notice reports whether conversation context was referenced: it shows `Chat context referenced ({count} messages).` / `已参考聊天上下文（{count} 条消息）。` only when the experimental conversation-context setting was enabled for that task and at least one effective context message was actually included in the outgoing prompt. The count is display-only and excludes message IDs and text; with the setting off, Universal Mode, selection translation or an empty effective context the line stays hidden. Preview's existing read-only context region is unchanged. No permission, storage, retention or Provider scope changes. This is an observability refinement of FR-006 and FR-014 for the next release; the frozen 0.1.0 package and live privacy policy remain unchanged until the owner submits a later version.
