# ADR-008 — Site grants and Provider access

**Status · Provider authorization setup implemented. Website access and active-task integration have open validation. Owner decisions Q-01, Q-02 and Q-04.**

## Context and problem

Adapters need access to a small set of supported chat sites. The user can configure a Provider destination. Chromium distinguishes optional host grants, script injection and cross-origin requests. Browser host grants can be broader than the one endpoint, route or port the extension actually intends to use.

## Options considered

- Required access to all sites or both website and Provider grants at installation. Reduces setup and gives more browser access before the need exists.
- Request optional site access for a supported site and optional access for one configured Provider host when needed. Separates access by purpose and supports denial.
- Use `activeTab` alone. Gesture-based, temporary access needs runtime and Commands validation and cannot independently replace the Provider origin grant.

## Proposed decision

Declare the required extension API capabilities at scaffold review. Start with scoped `storage` and `scripting` where needed and browser Commands declarations. Use reviewed optional website origins per launch surface and request only the relevant target through an explicit user gesture. A user-configurable HTTPS Provider may require a generic HTTPS pattern in the optional declaration. Request only one normalized Provider host pattern per gesture. Browser grants may cover paths or ports beyond a configured endpoint. Independently enforce the exact URL, HTTPS transport, intended host/port/path, frames, domains and request body at runtime. Deny redirects and untrusted destination messages. No broad permanent access is proposed.

Use an approved targeted registration or injection strategy. Gate start and writes on current grants. On denial, show the localized restoration action. On removal, abort affected requests, invalidate preview and Undo, unregister the injected route where appropriate, and tear down already-running content instances. Unregistration alone does not stop a previously running content script. Check sender, frame, extension page, and browser-derived route information. Test races with revoke, timeout and navigation. Disclose external transfer as approved before egress.

## Consequences and migration

Optional grants add explicit setup actions and need recovery paths. Retrofitting least privilege later can require manifest changes, store re-review and user re-consent. Fixing exact endpoint normalization inside trusted code limits future migration. A change to permissions, site scope, cleartext transport or data disclosure requires owner review before the affected behavior is developed.

## Revisit and verify

P1-01 validates first grant, denied access, browser-managed access, persistence and removal, minimum manifest permissions, dynamic registration, commands, and reconsent in Chrome and Edge. P1-03 checks endpoint grants and HTTPS behavior. Revisit on unexpected store restrictions, port/scheme differences, provider compatibility or any new website. [Permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions) · [Match patterns](https://developer.chrome.com/docs/extensions/develop/concepts/match-patterns) · [Cross-origin requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)

## 2026-12-14 approved product constraints

The [PRD addendum](../../product/PRD.md) records the Q-01, Q-02 and Q-04 resolutions. Preserve separate optional grants for enabled dedicated sites and individually configured Provider hosts. The accepted Provider scheme policy is HTTPS plus explicit local loopback HTTP. Limit HTTP Provider match patterns to supported loopback hosts, with application validation of the configured scheme, host, port and path. Validate denial, revoke, browser-managed access and destination change. The user sees the destination and data types before first dispatch to it or to a changed destination.

The owner also approved opt-in Universal Mode. Evaluate `activeTab` with `scripting` for explicitly triggered injection. Chrome lists an extension toolbar action and Commands API shortcut as possible grant gestures. The temporary grant may survive same-origin navigation, so the app also binds an operation to one document and editor. Check same-origin and cross-origin frames, Chrome/Edge restricted pages, trigger focus, mode-off cancellation and access recovery. Do not use a Provider grant as an injection grant or tab access as Provider authorization. A permanent all-sites grant is outside this design. [Universal Mode proposal](0010-universal-input-translation.md) · [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)

## Phase 1 evidence - 2026-12-14

Both fixtures granted temporary tab access after a DevTools-triggered toolbar action and rejected a gestureless optional request. Interactive grants, denial and revocation, actual browser Commands and exact-Provider egress remain open. Phase 2 proposes only the storage permission for its settings scaffold. Provider, site and focused-tab capabilities belong to later scoped plans. [Phase 2 plan](../../development/PHASE_2_MODULE_PLAN.md) [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## Phase 2 manifest evidence - 2026-12-14

Both built MV3 manifests request only `storage`. The packaged permission checks cover the absence of host grants, optional permissions, content scripts, external messaging and commands. Browser grants and translation egress remain within the later scopes governed by Q-01, Q-02 and Q-04. [Phase 2 verification](../../development/PHASE_2_VERIFICATION.md)

## Packaged Provider permissions · 2026-12-14

Both development manifests declare optional HTTPS and HTTP loopback patterns for `localhost`, `127.0.0.1` and `[::1]`. Options requests one host pattern on an explicit gesture. A Provider confirmation binds the exact completion URL, including port and path, even when the browser grant is broader. Denial leaves the endpoint unconfirmed. Revocation blocks authorization. The current endpoint can be reconfirmed after a move to a new port or path under an existing host grant.

Native confirmation, denial, revocation and setup recovery were verified in separate Chrome and Edge profiles. The integration gate refuses a racing settings change or grant removal. Running-task cancellation and stale-result defense still require the production document route. Dedicated website access keeps its own acceptance. [Verification](../../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#provider-access-delivery-and-verification)

## Packaged Commands and runtime invalidation · 2026-12-14

Both builds declare `storage`, `activeTab` and `scripting`, with optional hosts for configured Providers. The accepted top-level Commands route acquires temporary source access through the browser and targets the exact document. The Worker separately requires the current Provider grant, acknowledged endpoint and configuration revision. The Chromium host permission can remain valid after a port or path edit. The stored acknowledgement must still match the exact destination.

With the unmodified build in Windows Chrome and Edge, revoking the Provider permission closed an in-flight response and blocked a fresh request. Editing the endpoint through Options also closed the active response and blocked a fresh request until a new acknowledgement, even with unchanged host permission. Both fixtures preserved the original draft. Dedicated-site grants and desktop popup focus remain open. [Verification](../../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

## Per-Provider connection-test access · 2026-12-15

Settings connection tests reuse the explicit saved-Provider endpoint confirmation and its individual optional host grant. The worker rechecks the Provider ID, saved revision, exact endpoint and grant before egress. Editing or deleting that Provider, revoking its grant, or disconnecting Options cancels its active test. The synthetic request carries no page text or chat context. No broader host pattern or permission was added. [Implementation](../../development/SETTINGS_TEST_CONTROLS_PLAN.md)

## Addendum · 2026-12-17 (Q-03 model list)

Fetching model IDs from the Options Provider form requests only the exact optional origin `${protocol}//${hostname}/*` for the validated Provider base URL, inside the click gesture, and reuses existing grants where present. The worker verifies the permission before sending only `Authorization: Bearer` and `Accept: application/json` to the derived `/models` endpoint, rejects redirects/credentials/query/fragment, enforces timeout/size/model/ID bounds, and returns only model IDs or safe reasons. The request never carries draft/context and does not acknowledge translation disclosure. A first-granted origin is revoked when an unsaved new Provider is cancelled and no saved Provider references it. No manifest permission or new host pattern is declared.
