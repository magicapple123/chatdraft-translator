# Provider Testing and In-Page Shortcut Plan

**Status: Approved by the product owner on 2026-12-15. Implementation and packaged page-shortcut route acceptance are complete. Live Edge Discord acceptance has a separate browser URL access issue tracked in [the Edge metadata plan](EDGE_TAB_METADATA_PLAN.md).**

## Objective and boundaries

Add a direct connection test for every saved OpenAI-compatible Provider and let users set and test in-page Translate and Undo shortcuts in Options. Keep Provider credentials and requests in the trusted extension worker. Keep tests independent from Discord drafts and conversation context. Preserve browser-managed Chromium Commands as a separate capability because the extension API does not expose a command reassignment method.

The saved Provider test sends one fixed, short synthetic request only after the user activates Test. It uses the configured Provider endpoint and model, validates a complete response, reports only a success state or sanitized error, and retains no prompt or response. The interface explains that the Provider receives this test request and may charge for it. Testing requires the same exact endpoint confirmation and optional host permission used for translation. Each saved Provider must expose its own access state so a non-default Provider can be tested safely.

The in-page shortcuts are separate from browser-level Commands. Options records and tests the user's chosen key chord. A page listens only after the user explicitly invokes the extension on that page and the resulting document-bound access is still valid. The shortcut acts only on an eligible focused editor, ignores IME composition, and does not request broad site access. It does not claim to detect conflicts with a website, browser, operating system, or another extension. Existing native Commands remain available and browser-managed.

No Provider credential, draft, conversation message, test prompt, or response is sent through a Content Script or written to logs. Testing does not send Discord messages. The manifest permission list does not expand.

## File-level plan

Estimated counts are post-change handwritten lines. The current measurements are included where checked. Files not listed remain unchanged.

| File | Change | Responsibility and estimate |
| --- | --- | --- |
| `src/settings/page-shortcuts.ts` | New | Validate, normalize, and match supported in-page key chords without browser dependencies. About 120 lines. |
| `src/settings/translation-preferences.ts` | Modify, 76 lines now | Add nullable Translate and Undo page shortcuts to the validated preferences and patch contract. About 100 lines. |
| `src/settings/settings-record.ts` | Modify, 172 lines now | Add schema version 6 and migrate v5 records with both shortcuts unset. About 205 lines. |
| `src/settings/settings-store.ts` | Modify | Persist validated shortcut changes using existing revision checks. About 205 lines. |
| `src/runtime/provider-access.ts` | Modify, 121 lines now | Describe, acknowledge, and authorize an exact saved Provider by ID, revision, and endpoint, including non-default entries. Keep translation authorization default-only. About 180 lines. |
| `src/runtime/settings-protocol.ts` | Modify, 114 lines now | Add typed Provider test start, cancel, and result messages, plus per-Provider redacted access state. About 190 lines. |
| `src/runtime/settings-client.ts` | Modify, 171 lines now | Correlate bounded test operations, cancellation, disconnect, and normal preference updates. About 245 lines. |
| `src/runtime/provider-test-service.ts` | New | Load one current saved configuration in the trusted worker, make the fixed synthetic request, enforce timeout/cancellation and return sanitized outcomes. About 150 lines. |
| `src/runtime/settings-worker.ts` | Modify, 162 lines now | Admit Provider tests only from Options, bind them to saved Provider revisions, cancel on disconnect/configuration change/permission change, and return redacted results. About 245 lines. |
| `src/runtime/universal-shortcut-router.ts` | New | Validate document-bound shortcut events from the injected content script and route Translate or Undo through the existing invocation path. About 130 lines. |
| `src/runtime/translation-wire.ts` | Modify, 234 lines now | Validate in-page shortcut configuration and messages, preserving exact tab, frame, document and lease identity. About 275 lines. |
| `src/runtime/universal-invocation.ts` | Modify, 298 lines now | Bind configured shortcuts into the existing document lease and connect the small router hook. Keep the file at or below 300 lines by placing new behavior in the dedicated router. |
| `src/runtime/universal-document.ts` | Modify, 296 lines now | Pass shortcut capture and dispatch to a cohesive helper while retaining editor ownership and IME checks. Keep the file at or below 300 lines. |
| `src/runtime/page-shortcut-listener.ts` | New | Listen for trusted key events in an already authorized document, match the stored chord, and invoke bounded callbacks only for the eligible focused editor. About 140 lines. |
| `src/ui/ProviderSettings.tsx` | Modify, 277 lines now | Compose provider rows without adding test behavior to the page-level component. About 200 lines after the related row extraction. |
| `src/ui/ProviderRow.tsx` | New | Render one saved Provider, its own destination access controls, and test action. About 110 lines. |
| `src/ui/ProviderConnectionTest.tsx` | New | Start, cancel, and display one Provider test with accessible progress and sanitized localized outcomes. About 120 lines. |
| `src/ui/ProviderAccess.tsx` | Modify | Keep the existing trusted-click permission and disclosure flow usable for each saved Provider. About 100 lines. |
| `src/ui/ShortcutSettings.tsx` | Modify, 85 lines now | Present separate page shortcuts and the immutable browser-managed command assignments. About 130 lines. |
| `src/ui/PageShortcutCapture.tsx` | New | Capture a supported chord, show it accessibly, and test it with the same pure matcher used by the page listener. About 120 lines. |
| `src/ui/Options.tsx` | Modify | Wire preference update and Provider test callbacks into focused settings components. Keep below 300 lines. |
| `entrypoints/options/main.tsx` | Modify | Connect Options to the new typed client operations. Keep below 100 lines. |
| `entrypoints/background.ts` | Modify | Construct the trusted Provider tester and register the focused shortcut router. Keep below 100 lines. |
| `src/i18n/en.ts` | Modify, 134 lines now | Add English copy for Provider testing, shortcut capture, limitations, progress and errors. About 175 lines. |
| `src/i18n/zh-CN.ts` | Modify, 130 lines now | Add matching Simplified Chinese copy. About 175 lines. |
| `tests/unit/page-shortcuts.test.ts` | New | Cover normalization, rejected browser-reserved combinations, IME and matching boundaries. About 120 lines. |
| `tests/unit/settings-v6-migration.test.ts` | New | Verify v5 migration, retained Provider data, defaults and invalid-record recovery. About 120 lines. |
| `tests/unit/provider-test-service.test.ts` | New | Verify the synthetic request, completion checks, timeout, cancellation and absence of content-dependent inputs. About 140 lines. |
| `tests/integration/provider-test-settings.test.ts` | New | Verify sender admission, exact Provider revision, permission/disclosure, redaction, cancellation and Provider changes. About 220 lines. |
| `tests/integration/page-shortcut-routing.test.ts` | New | Verify active tab/document/lease checks, focused Translate and Undo routing, stale requests and no broad injection. About 180 lines. |
| `tests/e2e/provider-and-shortcut-settings.spec.ts` | New | Exercise both locales, keyboard-only capture, in-page chord detection, saved Provider testing, denial, failure and cancellation. About 220 lines. |

Documentation changes after approval are limited to the existing PRD, TDD, API contracts, ADR index and relevant ADRs, test specification, task board, changelog, current state, handoff and compatibility notes. No duplicate policy or decision record will be created.

## Interfaces and dependency direction

- The settings domain owns the validated shortcut representation. UI and runtime import it, while the settings domain imports no UI, browser API, Provider, or DOM module.
- Options sends a Provider ID and saved revision only. The trusted worker re-reads the current record and obtains the API Key locally. A test result contains no Provider response text or secret.
- The Provider test service may call the existing OpenAI-compatible Provider with a fixed synthetic request. Translation Core and Provider code do not import settings UI or website adapters.
- Provider access checks the exact saved configuration and host grant. Translation dispatch retains its existing selected-default check. Provider access state is returned by Provider ID without exposing credentials.
- The page listener depends on the pure shortcut matcher and explicit callbacks. It has no Provider or storage access. Its messages bind to the active tab, frame 0, document ID, URL, lease ID, and current page.
- The shortcut router depends on the existing invocation and sender contracts. The invocation module passes it a read-only view and callback. The router does not import the invocation implementation, preventing a cycle.
- The existing worker, adapter, Provider, and UI boundaries remain intact. No global mutable cross-layer shortcut state is introduced.

## Implementation order and verification

1. Add the pure shortcut schema and tests, then v6 migration and settings-store tests. Run `pnpm test -- page-shortcuts` and `pnpm test -- settings-v6-migration`.
2. Add Provider-specific access checks and the trusted synthetic test service. Run `pnpm test -- provider-test-service` and `pnpm test:integration -- provider-test-settings`.
3. Add the typed settings protocol and UI client, then per-Provider access/test controls. Run the Provider settings unit and E2E cases in English and Simplified Chinese.
4. Add the active-document shortcut listener/router and settings capture UI. Run `pnpm test:integration -- page-shortcut-routing` and the targeted packaged browser cases in Chrome and Edge.
5. Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build:chrome`, and `pnpm build:edge`. Run the repository file-size scanner before and after the substantial change, including extension entrypoints.
6. In branded browsers, test one real configured Provider with the fixed test request, then test the assigned page shortcut on an explicitly armed synthetic editor. Confirm the Provider Key never reaches Content Scripts, tests never read channel content, and shortcut use never submits the page form.

## Risks and compatibility

- Provider test calls may consume Provider quota. The user must trigger the request and see a clear notice before testing. Permission and first-recipient disclosure remain mandatory.
- Per-Provider access adds optional host grants for a saved, non-default Provider only after its own explicit action. The exact request destination remains bound to the Provider revision and acknowledged endpoint.
- Schema v6 must preserve existing v5 settings and leave both new shortcuts unset after upgrade. Failed migration must keep the current fail-closed recovery behavior.
- A custom page chord cannot replace or edit the browser-level Commands assignment. It is available only after an explicit extension invocation has armed the current authorized document. A page test verifies key recognition, not conflicts with browser, OS, website, or other extension shortcuts.
- Browser and site event handling must ignore IME composition, not intercept unrelated controls, preserve user input, and bind results to the current document and editor. A real Discord check is required before claiming live compatibility.
- No all-sites permission, new Provider, backend, telemetry, history, or automatic submission is part of this plan.

## Implementation and verification · 2026-12-15

Implemented the schema-v6 migration, saved Provider connection test, per-Provider destination access, localized Settings controls, and in-page shortcut storage and capture. Unit and integration verification passes with 193 unit cases and 83 integration cases. TypeScript, lint, formatting and Chrome/Edge MV3 builds pass. Targeted packaged Settings cases pass across both browser targets, covering Provider success, authentication failure, cancellation, localized controls, shortcut capture, duplicate rejection, timeout feedback and the complete page-shortcut route.

The packaged end-to-end route now passes in both Chrome and Edge targets. The regression was in the test timing: it sent the page shortcut before the injected document had mounted its controls after the first invocation. The test now waits for the document-bound panel host before editing and sending the page shortcut. The completed route reaches the controlled Provider, replaces only the complete result, restores it with one-use Undo, preserves the draft during the flow, and records zero form submissions. No production access boundary or permission was changed.

## Settings reconnection follow-up · 2026-12-15

Installed Edge reproduced a Settings port disconnect after the Manifest V3 worker became unavailable. Options showed the recovery state until the user pressed Reload settings. `SettingsClient` now retries a read with bounded backoff while Options remains mounted and resets the delay after a successful response. The Chrome and Edge packaged locale suite passes all eight cases, including automatic recovery with the saved Simplified Chinese preference. `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, and both MV3 builds pass. The change adds no storage, permission, or worker keepalive behavior.
