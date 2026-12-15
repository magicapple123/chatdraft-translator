# Edge Tab Address Access for Browser Commands

**Status: Deferred after the live recheck on 2026-12-15.**

The owner authorized the optional `tabs` permission if needed. The installed Edge package reported the correct server-channel URL through the native command, `tabs.get` and the isolated top frame with the existing Discord origin grant. The real translation and Undo route passed. Both manifests retain their existing privileges. Revisit this proposal if a direct, redacted-value probe reproduces the missing address. See the [live verification](DISCORD_LIVE_DRAFT_VERIFICATION.md#installed-edge-discord-server-channel-acceptance--2026-12-15).

## Observed failure

On December 15, 2026, the installed Microsoft Edge 159.0.4402.55 package received the real `translate-draft` command while the authorized Discord server-channel tab was active. The command event included the active tab ID and window ID, but the tab URL was an empty string. `chrome.tabs.get(tabId)` returned the same empty URL. A top-frame script probe returned the Discord document title but an empty `location.href`, `location.origin`, and `document.URL`. The browser address bar showed a Discord channel URL, and the current Discord optional origin grant was present.

The current command router requires a validated `http:` or `https:` URL before it prepares a document. It therefore stops safely before touching the draft or contacting the Provider. The synthetic Playwright route passes because its command fixture supplies the URL. This leaves a gap between fixture coverage and Edge behavior. The live draft stayed unchanged, the Provider received no request, and no message was sent.

## Decision required

Edge does not expose the active page URL to the extension without the `tabs` permission in this environment, including after the specific Discord origin grant. The `tabs` permission lets the extension read URLs and titles across browser tabs while it is granted. The proposed implementation would query only the active tab named by the browser command, retain its URL in memory for the current operation, and never store, log, or send it to a Provider.

**Recommended option:** declare `tabs` as an optional permission and request it in the same trusted Settings action that enables Discord or Universal Mode. Explain the browser-level scope in both locales. If the user declines, leave that feature disabled and provide the existing retry guidance.

**Alternative:** keep the current permission set and defer live Discord translation in Edge until a supported Chromium API exposes the active tab URL under the existing grants. Discord fixture tests remain useful, but they cannot complete Edge acceptance.

Granting `tabs` improves Edge command routing and preserves the current active-tab behavior. It also adds access to metadata for every tab while granted and may make some users decline activation. Postponing the decision leaves a release-blocking Edge acceptance gap and keeps the current command route safely inactive.

## Proposed file-level implementation plan

The plan covers the optional permission, explicit disclosure, command-tab resolution and regression coverage. It does not add chat or translation history, Provider transmission of page URLs, a backend, or another website adapter.

| File | Change | Responsibility and estimated final size |
| --- | --- | --- |
| `wxt.config.ts` | Modify | Declare `tabs` as optional. About 65 lines. |
| `src/runtime/discord-access.ts` | Modify | Request Discord host access and optional tab metadata access from the existing trusted user action. Keep the two grants explicit in the returned result. About 75 lines. |
| `src/runtime/command-tab.ts` | New | Resolve and validate the exact active command tab after `tabs` access, using its ID and window ID. Fail closed on stale, inactive, missing, or restricted tabs. About 75 lines. |
| `src/runtime/universal-invocation.ts` | Modify | Resolve the command tab before applying the existing Discord or Universal Mode route. Keep business behavior in the invocation module and the file at or below 300 lines. About 300 lines. |
| `src/ui/DiscordAccess.tsx` | Modify | Request both required grants from the explicit Discord enable action and report denial accessibly. About 95 lines. |
| `src/ui/TranslationSettings.tsx` | Modify | Request tab metadata access from the explicit Universal Mode enable action. Keep the feature off when the user declines. About 115 lines. |
| `src/i18n/en.ts` | Modify | Explain the browser-level URL access scope and denial guidance. About 180 lines. |
| `src/i18n/zh-CN.ts` | Modify | Add equivalent Simplified Chinese permission guidance. About 180 lines. |
| `tests/unit/command-tab.test.ts` | New | Verify URL validation, exact tab and window binding, inactive and restricted tabs, and missing permission results. About 140 lines. |
| `tests/integration/discord-access.test.ts` | Modify | Verify exact optional permission requests, denial, revocation and saved feature state. About 220 lines. |
| `tests/fixtures/translation-runtime/packaged.ts` | Modify | Let a packaged command fixture omit the event URL and exercise worker tab resolution. About 270 lines. |
| `tests/e2e/discord-dispatch.spec.ts` | Modify | Add the missing-command-URL regression and retain draft, provider-egress and no-submit assertions. About 300 lines. |

Update `docs/security/PRIVACY.md`, `docs/architecture/ADR/0008-permission-strategy.md`, `docs/architecture/API_CONTRACTS.md`, `docs/quality/TESTING.md`, `docs/quality/COMPATIBILITY.md`, `docs/development/TASK_BOARD.md`, `docs/development/CHANGELOG.md`, `docs/development/CURRENT_STATE.md`, and `docs/development/HANDOFF.md` if this option is approved. Keep the ADR decision proposed until the owner approves the permission.

## Dependencies and boundaries

- Product UI requests the optional permission only after the user explicitly enables Discord or Universal Mode.
- The permission utility and command-tab resolver belong to Extension Runtime. They depend on browser APIs and typed tab data only.
- `universal-invocation.ts` remains the composition point. It passes a resolved, validated tab to existing routing.
- Website Integration continues to own DOM access. Translation Core and Providers receive neither tab URLs nor browser permission details.
- The UI does not receive tab IDs or URLs. Page code and Content Scripts do not receive the `tabs` permission result.
- No imports flow from runtime into UI or from the command resolver into adapters. This avoids dependency cycles.

## Implementation and verification order

1. Add and unit-test the command-tab resolver with missing event URL data and current-tab validation.
2. Add the optional permission request and localized denial behavior for the two explicit activation controls.
3. Wire the resolver into the browser Commands route and add the packaged missing-URL regression.
4. Update the privacy, permission, contract, compatibility, task and handoff documents.
5. Run focused permission and command tests, then `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build:chrome`, and `pnpm build:edge`.
6. In installed Chrome and Edge, verify the permission prompt, denial, grant, revoke and real Discord server-channel flow. Confirm the exact active tab is queried, full translation is required before replacement, Undo restores the draft, and no message is submitted.
7. Run the project file-size scanner and review the complete source, permission and data-flow diff.

## Compatibility and risks

- Permission denial must keep Discord or Universal Mode disabled and must not start an injection or Provider request.
- Permission revocation must invalidate active tab-bound work and block new commands.
- Query only the active tab ID and window supplied by the browser command. Reject a mismatch or a restricted page.
- Do not persist, log, expose to page scripts, or send any tab URL to a Provider.
- The added optional permission may reduce activation rates. It is broader in metadata scope than the current host grant and needs an explicit owner decision.
- Chrome and Edge behavior must be checked separately. Existing Playwright fixture results do not establish the real Edge permission result.

## Approval gate

No implementation begins until the product owner approves the optional `tabs` permission and this file-level plan. If the owner declines, retain the current fail-closed behavior and record Edge live Discord translation as blocked by browser URL redaction.
