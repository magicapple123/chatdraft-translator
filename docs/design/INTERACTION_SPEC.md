# Interaction Specification

Phase 0 product interaction proposal. All UI copy and accessible names use the current product locale. Task state and editor state live outside transient view mounts.

## Entry and settings

- A fresh install displays English and directs the user to select a target independently of UI language. Setup presents Provider configuration, contextual data disclosure and the relevant permission action. Record owner decisions on access and disclosure before implementation. When required readiness is absent, show one appropriate setup or access action.
- Popup opens and closes through browser actions. Keep it fast to read. If it temporarily takes focus, a translate action requires a validated tab, frame, document and previously active candidate. Otherwise point the user to focus an eligible composer. No operation chooses a nearby editor by guesswork.
- Settings group translation language, mode and style, Providers, context, interface language, and shortcut/permission guidance. The interface language preference updates open surfaces and accessible status in place. Preserve draft contents, task settings, task progress and input focus. Keep viewport and keyboard position where practical.
- Browser Commands can initiate Translate and Undo. Display assignments for this extension, including missing assignments, and guide users to Chrome or Edge's own shortcut settings. Supplemental captures must be scoped to an eligible input, honor composition and browser/site-reserved events, and consume an event only when actually handled. Offer a visible keyboard-accessible alternative.

## In-page state behavior

| State | Presentation and safe action |
| --- | --- |
| Idle | Offer or guide discovery of Translate where a valid composer exists. Avoid a permanent obstructing overlay. Passive feedback never steals the caret. |
| Starting / Requesting | Show a localized progress label and Cancel. Keep optional partial text bounded and visually separate from inputs, and avoid announcing every token. Keep the user free to type and use IME. |
| Done, Instant Replace | Display Undo only after a fully verified write. Keep an appropriate focus and selection in the matching composer. The site handles message sending manually. |
| Done, Preview Before Replace | Render the request's original, complete result and selected effective context. Context is read-only. Confirm, Cancel and Escape on the open extension surface are operable by keyboard. Stale task, editor change and permission loss invalidate its actions. |
| Confirm | Run the same write guard as Instant Replace. Establish Undo only after the site accepts the result. If the composer became stale, preserve its current contents and offer a fresh Translate. |
| Cancel | Abort or invalidate the request, dismiss only the matching state, retain the draft and use quiet feedback. |
| Error | Map sanitized codes to concise localized guidance, such as Retry, focus an eligible composer, configure the Provider or restore permission. Gracefully dismiss invalid preview state. |
| Undo | Use the valid snapshot through the original editor pathway. Disappear when state is invalidated. Keep subsequent user typing. |
| Disabled / empty | Explain the missing prerequisite when actionable. Preserve standard controls, focus and accessibility on the host. |

## Focus and overlay geometry

Passive status uses a nonmodal extension surface near the active composer. An explicit interactive Preview or confirmation has an accessible name and appropriate dialog/region semantics. If a modal is used it contains keyboard focus while open, exposes an initial logical focus target and supports Escape. Return focus on close only if the original editor remains appropriate and the user has not moved elsewhere. Close or reanchor when the editor leaves the viewport or detaches. Clamp to the viewport. Keep host scrolling and normal edit gestures working. Test dense dialogs, mixed script, wrapped text and repositioning during viewport changes. Use a polite live region for start, completion and actionable error. User typing, resizing and scrolling must remain responsive.

## Motion

| Motion | Initial timing | Trigger and behavior |
| --- | --- | --- |
| Micro interaction | 80–120 ms | Small opacity or color changes on intentional state transitions. Focus and pointer affordances appear immediately. |
| State transition | 140–180 ms | One shared ease-out for status changes. Keep layout stable and Cancel immediately usable. |
| Overlay transition | 160 ms enter, 120 ms exit | At most 4 px position translation only; no opacity change. Do not change focus or block action. Popup container behavior belongs to the browser. |
| Loading feedback | Immediate text, restrained optional indicator | Never block keyboard or pointer events. Keep long-running feedback bounded. |

Use a shared ease-out token, initially `cubic-bezier(0.2, 0.65, 0.3, 1)`. For `prefers-reduced-motion: reduce`, remove displacement and looping effects and show state changes immediately. Do not attach crucial logic to animation completion. Use compact tooltip timing and dismiss on Escape or anchor loss. [UI guidelines](UI_GUIDELINES.md) · [Acceptance cases](../quality/TESTING.md)

## Universal Mode and Provider disclosure · 2026-12-14

Add a localized Universal Mode switch in Settings. Historically it started off; per the 2026-12-17 owner decision new profiles default to on while saved explicit values and v1 missing-field fallback (off) are preserved. Explain that enabling it makes Translate available in compatible webpage fields when invoked, and that this path sends only the focused text. Show protected or unavailable field guidance without displaying a sensitive value. Disabling the switch invalidates open generic requests, preview and Undo. Keep the dedicated adapter experience when its eligibility and permission checks pass.

On a supported generic editor, the existing shortcut is the candidate primary action. An explicit toolbar Translate action is the fallback candidate if the browser supplies a valid editor identity after the popup takes focus. Keep both paths behind the same state and focus checks. The user can review or cancel in Preview mode and retain control of the field and all submissions.

Identify a configured Provider as the recipient in setup and before first data transfer to a new or changed destination. Use the same localized access and disclosure flow for a local model. The site and destination actions are distinct. [PRD](../product/PRD.md) · [Universal Mode proposal](../architecture/ADR/0010-universal-input-translation.md)

## Packaged Universal Mode controls · 2026-12-14

A native Translate command after typing can capture immediately on first invocation; a composition observed by the attached observer still shows localized retry guidance until it ends. The floating panel shows working or receiving status without changing the draft. Preview exposes the original and complete translation, with explicit Replace and Cancel controls. The generic path has no conversation excerpt. Cancel aborts the request or dismisses Preview. When focus moved from the original editor into the controls, keyboard cancellation returns it to that editor. Pointer actions preserve the caret. A verified replacement exposes the Undo button and shortcut.

The overlay uses a fixed viewport position, constrained readable text and a short entrance transition. Reduced-motion preference disables that transition. Popup activation, site-anchored placement, viewport and zoom sweeps and the full in-page accessibility and visual matrix remain separate acceptance work. [Verification](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

## Verified setup and Preview placement · 2026-12-14

Options shows one missing setup step, with keyboard navigation to the existing target, Provider or destination controls. Display Language remains first in the tab order. Translate and Undo assignments reflect the browser's actual assignment or its unassigned state when Options becomes active again.

The Universal Mode Preview uses visible space adjacent to the active editor, with vertical placement preferred and sufficient side space available as a fallback. Keep the confirmation and cancellation row outside the scrollable text. If space becomes insufficient, preserve the draft and require an explicit retry after repositioning. A normal geometry update does not move focus. The working and feedback controls use their existing lifecycle. [Delivery](../development/PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md)

## Provider and page shortcut settings · 2026-12-15

Each saved Provider shows its own access status and a Test connection action after endpoint confirmation and host permission. Keep the fixed-sample cost and data notice visible beside the Provider. Show progress with a Cancel action, then a localized sanitized success or failure. Do not display or retain model test output.

Shortcut capture is keyboard-operable. Set shortcut enters capture mode, Escape cancels, and unsupported or duplicate chords retain the prior value with localized guidance. Test shortcut waits briefly for the configured chord, returns focus when the check ends, and explains when no key event arrives. Clearing a chord is explicit. These controls configure only page-local shortcuts. Browser Commands remain separately managed by Chrome or Edge. Respect reduced motion and preserve the focused editor caret.

## Selection safety and experimental context · 2026-12-15

Selection translation shows the selected substring as the Preview original and replaces only that span. If a non-collapsed selection cannot be mapped reliably, show the localized selection-unavailable status and send no request; never turn it into a whole-field request. If the selected range changes while a request is waiting or Preview is open, the attempt becomes stale and must not overwrite the field. Native text controls and the standalone plaintext editor place the caret after the replaced span. A selection action never includes conversation context.

Settings has a Supported sites section listing the adapted sites with their marks: Discord server channels and Instagram direct messages. Conversation context is a visibly Experimental section, off by default. Its switch is saved immediately, and its recent-message and token-limit inputs stay unavailable until the switch is enabled. With the switch off, dedicated site translation is draft-only and Preview reports that only the draft was sent. Enabling it restores the bounded context limits for non-selection Discord and Instagram requests. Changing the switch invalidates old preparation and this influence is reflected in existing stale-state guidance.

## Settings prototype · 2026-12-15

This owner-approved model is defined by the local `settings-polished.html` prototype (kept outside Git in `local-reference/settings-prototypes/`) and supersedes earlier Settings layout, section grouping, tab-order and controlled-site statements in this document. The popup, in-page surfaces and Preview behavior remain as described elsewhere.

- The Settings shell is a header plus five-category navigation. Navigation uses real buttons with `aria-pressed` for the current category and updates the `h1` and the visible panel in place. All five panels stay mounted; inactive panels and their focusable content are `hidden`. Exactly one category panel is visible. Category changes scroll to the top; mobile navigation scrolls the chosen category into view.
- Language & translation: target language, translation mode and Selection translation save immediately and update their helper text. The translation-style tabs update a local example only; no Provider request is ever made for the preview. Selecting Custom shows the saved custom-style list with New custom style; create/edit/delete open a modal with name, guidance textarea, 1,024-byte counter and validation. Style selection uses Save style / Undo changes and a pending dot on the Language nav until saved; the preview hides for Custom and for targets without a sample. Interface is a section in this page.
- Sites & permissions: the Discord switch requests the real browser host grant inside the trusted click. It never presents a successful on-state without a grant; a missing/revoked grant shows recovery guidance and the restore action. Universal Mode saves immediately. The protective note follows the effective state (Universal, Discord active, or both off).
- Experiments: Include recent messages saves immediately; the status strip and site link reflect enablement, the actual grants, the flag and the saved limits. The feature is active when either enabled site has its grant; the link targets the sole enabled site or Discord otherwise. Limits are disabled while the feature is off, accept whole numbers in the displayed ranges, and use Save/Discard with a pending dot. `任一上限为 0` or no enabled/granted site yields the draft-only/off/retained message; revoking a grant updates the view and restores the linked missing-grant guidance.
- Provider and page-shortcut management use native modal dialogs with a labelled heading, initial focus in the first field or close control, internal scrolling, scroll-lock, Escape and backdrop close, and focus return to the opener. Existing CRUD, disclosure, permission, connection-test and capture/test/clear flows remain intact; dialog errors stay inside the dialog. Closing a dialog is cancel, not a save.
- Setup guidance is a compact `.status` strip at the top of the main content, shown only while one of target language, default Provider or destination access is incomplete. Its button switches category and focuses the target control, Provider title, Add button or Provider entry as appropriate. It hides automatically when setup is complete.
- State preservation: switching category or interface language never discards an unsaved style or context-limit draft; target-language changes also keep the style draft and recalculate the preview. Pending dots include the localized unsaved-change phrase in the nav accessible name and a tooltip. Saving clears the dot only after a successful write; discard restores the saved values; a conflict keeps the draft, surfaces the localized error at the top, and retrying after the refreshed revision succeeds.
- Feedback and keyboard: success confirmations use the bottom toast and clear after a short pause; save/recovery errors persist in an alert with Reload settings where appropriate. GitHub is the first tab stop, followed by the five nav buttons and then the active page content. Display-language is not disabled while its save is in flight, so it keeps focus after the live locale change. Dialogs trap focus natively; the provider and shortcut states expose status/alert regions with stable names.
- Responsive behavior: 60/52px header, 190–216px sidebar (216px at 1440), and 760px centred content reproduce the prototype at 2560, 1920, 1440, 1280, 1024 and 390px widths. Below 840px the sidebar becomes a horizontal top rail; below 520px the product text is reduced and the Settings suffix hides. Long content wraps without horizontal page overflow, and dialog content scrolls inside the viewport.

## Universal notice auto-dismiss · 2026-12-15

Non-blocking Universal notices (the applied `Draft translated.` bubble, status/error guidance, and the no-room Preview message) close automatically after 6 seconds. A placed Preview and in-flight working state never auto-close; they still require Confirm/Cancel or finish naturally. Close remains available for immediate dismissal. Auto-dismiss uses the normal close path (focus returns to the editor only if the panel owned it), clears only the visible panel and preserves field Undo state and the two-minute tab lease, so the browser-level Undo command can restore after the bubble has disappeared. The applied notice is a convenience, not the sole Undo route.

## Repeated input and IME readiness · 2026-12-15

Once a field has been prepared, a later composition is blocked while the candidate is still active, but committing or cancelling it with the browser's `compositionend` immediately restores readiness even when Chromium marks that end event untrusted (as Windows Microsoft Pinyin does). The next Translate shortcut then reads the current field without requiring a mouse click outside or a refocus. A trusted non-composing key release remains a fallback. The existing hint remains for genuinely active composition.

## Provider test latency · 2026-12-15

A successful connection test appends `Latency: N ms` / `延迟 N ms` to the localized success feedback, measured for that fixed test request by the trusted worker. The value is display-only and clears when another test starts, fails, or is cancelled; failed and cancelled outcomes never show a latency. No response text, draft, chat context or credential is exposed.

## Instagram direct messages and site access · 2026-12-15

Settings → Sites & permissions shows Discord and Instagram as separate switch rows with their own icons, descriptions, permission-restore actions and denial feedback. Enabling a row requests only its exact host (`https://discord.com/*` or `https://www.instagram.com/*`). Both rows use the shared context status text: draft-only when the switch or a limit is off, active when context is active, and grant/off guidance otherwise. If both dedicated sites are enabled with grants, the site note uses the general enabled-sites line; the existing per-site notes remain for single-site state. Universal Mode remains a separate third switch. Conversation-context settings apply to both dedicated sites.

On an exact Instagram direct thread, focusing the only Lexical composer and invoking Translate uses the shared Preview / Instant Replace / Undo / shortcut behavior. With conversation context enabled and limits non-zero, whole-draft translation reads only currently mounted visible message text from the current `IGDMessagesList` and includes it in Preview and the request, within the shared message/token budget. It never scrolls, loads history, reads hidden/outside content, or resolves quoted replies. Context stays off by default; with it off, or either limit zero, the request carries no messages. Selection translation is not available for Instagram; a non-collapsed selection is refused with the existing selection-unavailable message and is never replaced by a whole-draft translation. Only a single plain paragraph draft is eligible; unexpected editor shapes or duplicate composers are refused. The Send control is never clicked and no Enter/submit occurs. The existing same-tab thread-switch sender-URL limit and reload caveat remain.

## Issue batch Q-01 – Q-09 interaction changes · 2026-12-17

- **Popup (Q-01/Q-02/Q-09):** 360px wide; compact layout fits within the browser's 600px popup height without vertical scrolling and shrink-wraps to its content (no forced viewport minimum height or trailing blank space), with sections tightly spaced, underline style tabs, and Add a service beside the provider heading; target language select; seven style buttons (built-in selections remain pending until Save style and can be reverted with Undo changes; choosing Custom reveals a saved-style select that saves the chosen style immediately when selected, plus an empty hint and New custom style link); local preview follows device language with `lang` and `dir="auto"` and a same-language note. API key & model service shows a Provider select (name · model), read-only access dot/text, Add a service link and Open settings; no API key, guidance or provider mutation controls. New custom style / Add a service open `options.html#custom-style` / `options.html#providers`, where the destination section opens and focuses `#custom-style-create` / `#add-provider`.
- **Custom styles (Q-02):** Options keeps seven style options; selecting Custom shows the saved-style radio list (empty hint, edit/delete per row, New custom style). Create/edit/delete use a modal with name, guidance textarea and 1,024-byte counter; create selects the new style immediately; deleting the selected style warns that Natural will be used and atomically switches to Natural. Radio changes are committed by Save style / discarded by Undo changes.
- **Provider cards (Q-03):** white 8px-radius cards with 12px gaps, same border for default and non-default; the default service has only a pale blue badge beside the name; non-default cards put Set as default (text) and Manage service in the header. Base URL is shown in full in a single label/value row. Access status (green/amber dot) and Test connection share one row, feedback appears below, and the test notice appears once below the list. The add/edit dialog uses four localized placeholders (edit keeps the blank-key placeholder); Fetch models shows a model select with Enter manually after success and maps failures to localized reasons while preserving manual entry.
- **Shortcuts (Q-04):** Settings shows one Browser shortcuts section with read-only keycaps for Translate draft / Undo translation, browser-specific copy and an open-settings button (Chrome or Edge) with Copy address fallback; unknown browsers show both addresses and no open button. Each assigned row has Test: it expands an inline 3-second waiting state with Cancel test (Esc also cancels), disables the other row, and reports success or timeout in a `role="status"` line. The page-local shortcut section is removed.
- **Context and site icons (Q-05/Q-06):** Context settings uses generic description copy without site names; beneath it a small muted Supported sites label and two 24×24 white, 1px-bordered, rounded site marks form a single `role="img"` row with localized title tooltips. Sites & permissions uses the same marks for Discord and Instagram. Status messages continue to name sites when action is needed.
- **Universal Mode and overlay (Q-07/Q-08):** Universal Mode starts checked for profiles without saved settings and shows the universal site note; turning it off persists. Status/Preview/Undo panels are opaque, isolated from page ancestors and enter with a small translation only.

## Translation context reference notice · 2026-12-17

When a verified replacement succeeds (Instant Replace or Preview Confirm), the applied notice shows `Draft translated.` and, underneath it, `Chat context referenced ({count} messages).` / `已参考聊天上下文（{count} 条消息）。` only when the experimental conversation-context setting was enabled for that task and the effective outgoing context contained at least one message (quoted message included). When the setting is off, the effective context is empty (for example Universal Mode or selection translation), or the count is zero, the secondary line is absent. Preview's read-only effective-context region is unchanged. The notice keeps the existing 6-second auto-dismiss, Undo, Close and focus behavior; the count is display-only and never includes message IDs or text.

## Reply suggestions interaction · 2026-12-17

- **Settings:** the Experiments page shows a Reply suggestions group after Conversation context. The toggle defaults off and is disabled, with an explanatory status line, until conversation context is active (context enabled, an enabled and authorized Discord or Instagram site, and both limits above zero); the saved value is kept when the dependency later turns off. When available, the toggle saves immediately, and the Presentation select offers Show 3 suggestions (default) or Replace the draft directly, each with a short description and a note that suggestions work only on enabled, authorized Discord and Instagram pages with context on and that nothing is ever sent. Its description uses generic copy without site names and ends with the same muted `Supported sites` icon row as Conversation context (Discord and Instagram marks with localized titles). The group follows both UI locales and wraps at 360px without horizontal overflow.
- **Shortcuts:** Settings lists the browser-managed rows in the order Translate draft, Suggest a reply (default `Ctrl+Shift+7`), Undo translation, each with its own Test action and shared three-second testing state.
- **Entry and eligibility:** only the explicit Suggest a reply command acts, and only on an enabled, authorized Discord or Instagram dedicated composer while conversation context is enabled with non-zero limits and the focused field is eligible. Universal Mode and other websites never trigger it. Reply suggestions always use the entire focused composer text as the request; an active text selection or the selection-translation setting is ignored and never narrows the request. When reply suggestions are off or conversation context is off, the overlay shows the matching localized status and sends no Provider request; the draft is untouched.
- **Request and result:** the composer text is the reply request. Choosing the shortcut starts one task; the working panel shows a progress label and Cancel. In `choose-candidates` mode a successful result replaces the working panel with three real suggestion buttons plus Cancel; the draft stays unchanged until the user clicks a suggestion or presses Escape/Cancel, which closes the panel and keeps the request. In `direct-replace` mode the completed suggestion replaces the draft immediately and shows the inserted notice with Undo and Close; pressing the shortcut again on the unchanged suggestion rephrases it using the previous suggestion, while any trusted edit, conversation change or undo makes the old rephrase state stale and the next press treats the current text as a new request.
- **Failure and safety:** empty context (`NO_CONTEXT`), invalid provider output, timeout, cancel, stale task and provider failures all show localized status, keep the draft intact and allow a deliberate retry; cancellation aborts the network request. Every path avoids sending, submitting or dispatching Enter, and verified replacement keeps the existing single-use Undo rule.

## Emoji finder, expanded site surface and selection exceptions · 2026-12-18

### Emoji finder companion button and panel

The Emoji finder is an experimental, default-off feature. On an enabled and authorized dedicated composer, or an eligible Universal Mode field, the companion row shows a 😊 button alongside the existing translation companion button. The button does not steal focus, never covers the host Send control, and disables or hides when translation readiness fails (missing target language, no default Provider, feature off, or an unauthorized surface).

Clicking the button (or the `find-emoji` shortcut, default `Ctrl+Shift+6`) opens the extension-owned panel. The panel contains:

- A description input asking for the feeling, tone or reaction, plus short example chips.
- A Match button and a Cancel button; the panel can be closed by Escape.
- A pending state while the request is in flight, an empty-result state when the Provider returns no legal candidate, and a sanitized failure state on invalid configuration, timeout, Provider or transport error. No raw model text, request details or credentials are shown.
- Up to six candidate rows, each with the emoji and a short localized label; labels are rendered as text only.

Only the description typed in the panel and the UI locale leave the device; the draft, selection, chat history and page content are never read or sent. The description, candidates and pending state are not persisted. Clicking a candidate inserts the emoji at the bound caret (adding one leading space when needed) and the shared applied-notice and one-use Undo flow follows. If the target composer has switched, the editor is lost or the eligibility changed while the panel is open, the panel reports the rejected action without touching the draft. The query aborts when the panel closes, the document unloads, or the user cancels.

Nothing is recommended while typing; the first request follows an explicit panel action. Enter inside an active IME composition is not treated as a submission.

### Expanded dedicated-site settings and supported-sites icon row

The Site access settings list the ten registered dedicated sites in order: Discord, Instagram, Telegram, X, Reddit, TikTok, Facebook, WhatsApp Web, YouTube, Threads. Each row keeps the existing off-by-default toggle and the Grant access / Revoke control. The three companion origins (`chat.reddit.com`, `messenger.com`, `threads.com`) are requested together with the site's primary origin in the same gesture; the user-facing row does not expose separate companion toggles.

The conversation-context settings card shows a supported-sites icon row for the sites where context is eligible, and a short note clarifying that Instagram comment boxes never read comments as context. The context toggle remains experimental and off by default.

### Selection translation per-site exceptions

- Instagram direct messages keep the existing refusal: a non-collapsed selection is rejected and the user is asked to position the caret.
- Instagram post/Reels comment boxes, and the other dedicated sites, support selection translation only when the range maps reliably; otherwise the action fails closed and the caret fallback is used.
- The expanded Discord surface (1:1 and group DMs, threads, forum posts) and the new sites follow the same shared selection and context rules; no adapter expands the selection or invents a range.

### Verification status in the UI

User-visible copy must not claim live verification for surfaces that have only fixture or packaged-browser coverage. Per-site live Edge and real-Provider acceptance is recorded in the testing evidence; the WhatsApp Web, TikTok and Facebook entries are fixture-only until the owner has accounts and the real pages are checked. The composer stays silent about this status; the Settings and documentation records carry the boundary.
