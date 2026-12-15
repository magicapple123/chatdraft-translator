# Pre-development Architecture and Product Risk Audit

Date 2026-12-14 · Phase 0 audit · Scope A–N

## Executive summary

The inspected local workspace and supplied public GitHub repository began empty. The owner handoff is the evidence for product intent. There is no extension implementation to verify against it. The team can retain the proposed WXT/React/TypeScript/MV3 shape while validating the places where a wrong contract would propagate through storage, runtime, UI and five adapters.

The critical exposures are cross-chat or stale writes, API Key disclosure through extension boundaries, and accepting truncated responses. Reduce those risks before building product features. Four choices need owner review: site and Provider grant behavior, allowed endpoint transport, the exact Reddit and X launch surfaces, and when users see the transmission disclosure. Apache-2.0 and the brand source are confirmed. Other technical choices remain proposals. The next authorized step after review is the agreed Phase 1 validation scope.

## Method and evidence

1. Inspected hidden/regular files, local Git metadata, installed tools and the supplied PNG. Queried GitHub metadata and refs read-only. The [project audit](PROJECT_AUDIT.md) is the intake record.
2. Compared the original handoff and its supplemental rules to what existed at intake. Reconstructed the absent PRD and established trace IDs in the [product baseline](../product/PRD.md).
3. Checked public platform, framework, API, store and license references. Mapped documented platform behavior separately from hypotheses about live browsers, sites and Providers. Candidate versions came from public registry metadata, with no install.
4. Assigned qualitative probability and impact to each risk of implementing without the proposed prerequisite. No probabilities or product test results were measured. Migration costs describe the change after implementation or first release. All findings remain open until their required evidence or decision exists. Fixture coverage cannot close a live validation item.

**Evidence language.** *Verified* describes the intake or an official platform/documentation fact. *Baseline* describes an owner requirement. *Hypothesis* describes an untested environment or integration behavior. *Proposal* describes a recommended technical or product choice. *Open* refers to missing approval or observed implementation evidence.

**Risk scale.** CRITICAL requires an invariant and launch-blocking negative tests. HIGH can break core behavior, security, compatibility, or introduce expensive rework. MEDIUM matters to maintainability, determinism or release planning. LOW represents a bounded deferred concern.

**Decision classes.** DECISION_REQUIRED needs a product or security decision. ARCHITECTURE_REQUIRED is early technical design and validation. IMPLEMENTATION_REQUIRED fits the approved scope without a new product decision. DEFERRED is a safe postponement recommendation. Owner-approved task deferrals are recorded in the task board.

## Architecture observations

The candidate has five domains and two live ownership boundaries. The Content Script owns the editor and context, including write eligibility and Undo. The trusted worker owns destinations, credentials, Provider requests and active network tasks. Versioned settings support evolution. A minimal normalized editor contract and Provider protocol keep site details out of translation logic and keep network behavior out of adapters. Existing code boundaries are unverified because no source existed. The [TDD](../architecture/TDD.md) and [contracts](../architecture/API_CONTRACTS.md) distinguish candidate mechanisms from the [frozen requirements](../product/PRD.md).

## Findings

### R-01 · A — Recoverable configuration evolution

**HIGH · ARCHITECTURE_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** No schema, storage code or released user data existed. FR-003, FR-005, FR-006, FR-007 and FR-013 require independent settings, stable configuration references and local BYOK. Chromium exposes an extension-wide local area and quota and supports area-level access controls. [Storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- **Risk and migration cost.** Anonymous records, competing writes, coercion of unknown data and failed migrations can drop defaults or credentials. Cost after launch is high due to reconstructing old shapes, upgrade paths and lost-user recovery.
- **Recommendation and impact.** Start with one validated global envelope, explicit schema version, independently incremented revision, stable opaque IDs, serialized trusted writer and single-key replacement. Evaluate this against separate records. Separate keys cannot impose different access levels within one area. Preserve on-disk data when migrations fail or a future version appears. Preserve supported same-version unknown safe fields or refuse an unsafe patch. Use sequential pure migrators and no automatic reset. This supports reversible upgrades and detects edit conflicts without a database.
- **Depends on and validates.** P1-04 → P2-02, ADR-006, TC-07, TC-08, TC-15. Real Chrome and Edge validate area restrictions, upgrade, revision handling and a failed write. Unit tests cover migration and corrupt envelopes.

### R-02 · B — Composer and conversation identity

**CRITICAL · ARCHITECTURE_REQUIRED · Probability High · Impact Critical**

- **Current situation and evidence.** Five independent site adapters are frozen. No controlled input, transcript or selector has been tested. The [adapter contract](../architecture/API_CONTRACTS.md) is proposed.
- **Risk and migration cost.** A generic editable selector can resolve a search box or another chat. A node can be reused on a route change. Later changing the scope ID would touch every adapter, task, preview and Undo path. Cost is high, with potential draft loss or cross-conversation disclosure.
- **Recommendation and impact.** Normalize editor lifetime, adapter-owned conversation identity, draft text, edit version and composition state. Keep DOM references and scope logic content-local. Generic lifecycle code handles observations and disposal. Let each adapter prove a focused eligible editor, known container and write strategy. Do not define per-site selectors as API contracts before comparing actual paths. Use empty context for a safely identified composer with unreliable extraction.
- **Depends on and validates.** P1-02, ADR-003, ADR-007, P4-01/02, P5-01–P5-05, TC-05/06 and TC-10–TC-14. Real five-site testing is required for focus, editor re-render, multiline/rich text, frames, shadow roots if encountered, virtual lists, quotes, conflicting editors and dynamic identity.

### R-03 · C — Credential and cross-origin boundary

**CRITICAL · ARCHITECTURE_REQUIRED · Probability High · Impact Critical**

- **Current situation and evidence.** Chromium documentation identifies default content-script access to local storage and support for `TRUSTED_CONTEXTS`. No packaged extension, credential store, network path or runtime boundary was available. NFR-001 prohibits leaked credentials or full content logs. [Storage](https://developer.chrome.com/docs/extensions/reference/api/storage) · [Cross-origin requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)
- **Risk and migration cost.** Binding request URLs or stored creds to content messages can turn privileged fetch into an arbitrary disclosure channel. A default local storage access level can expose stored Keys. Late separation has high migration cost and could require credential resets or incident response.
- **Recommendation and impact.** Apply trusted-only local access before using the store, fail closed on failure, and validate sender, site, frame, document and message scope. Derive the destination and Key in trusted code, reject credential-bearing redirects, and use redacted DTOs. Package and test the barriers. Site adapters perform no API requests, Providers have no DOM, and translation code receives already-bounded data. Logs use an allowlist instead of serializing exceptions or response bodies.
- **Depends on and validates.** P1-01/04, ADR-006, ADR-008, TC-07/08/15. Test trusted access and already-running content contexts at install, update and worker restart in both browsers. Inspect packaged manifests, IPC, error E2E and actual egress with synthetic credential/content canaries.

### R-04 · C — Grant timing, breadth and revocation

**HIGH · DECISION_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** Supported sites and least privilege are frozen. Initial grant timing, provider host pattern and re-consent are open. Chromium documents optional hosts and a user-gesture requirement. [Permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions) · [Match patterns](https://developer.chrome.com/docs/extensions/develop/concepts/match-patterns)
- **Risk and migration cost.** Broad install grants raise store and trust costs. Optional grants can cause denial, scope ambiguity and write races. A later manifest/access redesign carries high migration and user re-consent cost.
- **Recommendation and impact.** Put optional access in separate user actions for each enabled site and configured Provider host. Bind injection and network egress to validated exact targets and permissions. On loss, invalidate and abort affected work and show localized recovery. A manifest pattern for user-chosen HTTPS hosts may be wider than an individual runtime request. Document browser grant breadth and validate narrower runtime use.
- **Depends on and validates.** Q-01, ADR-008, P1-01 and TC-08/09/15. Real Chrome and Edge, including denial, browser-managed site access, port/path matching, already-running scripts and revoke during preview or a request.

### R-05 · C — Third-party disclosure timing

**HIGH · DECISION_REQUIRED · Probability Medium · Impact High**

- **Current situation and evidence.** The owner requires users to understand that draft and nearby scoped context go to their configured third-party Provider. The exact timing and repeat conditions remain open. [Privacy specification](../security/PRIVACY.md)
- **Risk and migration cost.** Disclosures that appear only after dispatch create an irreversible first transfer. Reworking readiness after launch has medium-to-high cost across onboarding, provider changes, dispatch and both locale resources.
- **Recommendation and impact.** Show the destination and data types during Provider setup and require that users see them before first egress to a new destination. Once presented, a deliberate Translate can proceed without a recurring modal. Avoid a separate analytics or consent history. It adds setup clarity and an explicit guard for endpoint edits.
- **Depends on and validates.** Q-04, P6-01/02, TC-08/17/18/19. E2E with a synthetic receiver and visual/legal review of both localized paths and store declarations.

### R-06 · D — Race-free write and Undo

**CRITICAL · ARCHITECTURE_REQUIRED · Probability High · Impact Critical**

- **Current situation and evidence.** FR-008 through FR-012 freeze supersession, manual send, guarded writes and volatile Undo. The concrete mechanisms are unimplemented. [Runtime and draft contracts](../architecture/API_CONTRACTS.md)
- **Risk and migration cost.** Out-of-order results, resets after typing, DOM replacement, same-text reverted edits, IME or an obsolete preview can cause irreversible draft corruption. Cost is high if later guards must traverse all UI and adapters.
- **Recommendation and impact.** Use explicit states, route identities and one current task per composer. Invalidate old ownership before aborting, guard terminal cleanup by task ID, and recheck complete success, editor, conversation, text, revision, composition and permission near the final synchronous edit. Verify host state before showing Undo. Bind Undo to the resulting revision and invalidate it on edits or scope loss. If write verification fails, restore only a still-verified just-written state using a tested site path.
- **Depends on and validates.** P1-01/02, ADR-002, ADR-007, P3-02, P4-01, TC-04–TC-06 and TC-10–TC-15. Deterministic race/driver tests plus real controlled editor re-render, IME, navigation and focus. A controlled edit path with uncertain draft safety remains unsupported until verified.

### R-07 · D — MV3 suspension and disconnection

**HIGH · ARCHITECTURE_REQUIRED · Probability Medium · Impact High**

- **Current situation and evidence.** Chrome documents inactivity and response-time conditions for worker termination and version-specific messaging behavior. The local browser binaries were inventoried. There is no extension test. [Service Worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
- **Risk and migration cost.** Worker suspension or delayed first response can orphan a request or preview. Durable saved drafts would increase privacy exposure and still cannot bind old DOM. Rewriting after UI integration has high coordination cost.
- **Recommendation and impact.** Keep volatile request state and dual deadlines, explicitly invalidate affected tasks on channel loss or a replaced document, and offer a fresh user-controlled retry. Treat automatic resumption as unsafe. Preserve independent composers and keep settings available through trusted persistence. Alerts use stable status codes.
- **Depends on and validates.** P1-01, ADR-002, TC-04/09/15. Verify slow first response, active long stream, forced worker stop, disconnect, fresh worker and extension update in the two branded browsers.

### R-08 · E — Positive proof of response completion

**CRITICAL · ARCHITECTURE_REQUIRED · Probability High · Impact Critical**

- **Current situation and evidence.** Streaming is baseline. OpenAI documents SSE, chunk structures and finish reasons. Independent compatible implementations and failure behavior are unverified. [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
- **Risk and migration cost.** EOF and nonempty text are compatible with broken connections. Using either as success can lead to partial draft replacement. Later enforcing valid success across UI and Providers has high migration cost if partial data and proved completion share a type.
- **Recommendation and impact.** Use a bounded UTF-8/SSE parser and separate progress and validated full-result types. Require a positive success terminal contract per verified dialect. Test finish reason, terminal framing, optional usage-only chunks, malformed data, filtering/length/tool outcomes and half-closed streams. Allow a full JSON path only where the response shape is fully validated and the request is sent deliberately. Never silently resend chats.
- **Depends on and validates.** P1-03, ADR-004, TC-03/04/16. Unit chunk permutations and separate live tests against OpenAI and an independent compatible Provider when credentials are available.

### R-09 · E — Provider endpoint transport and authority

**HIGH · DECISION_REQUIRED · Probability Medium · Impact High**

- **Current situation and evidence.** BYOK supports user-entered Base URL. No stored URL grammar or transport policy exists. Browser host permission syntax and application URL validation have different granularity. [Permissions ADR](../architecture/ADR/0008-permission-strategy.md)
- **Risk and migration cost.** Credential leakage on plain HTTP or redirects, mistaken path rewriting, and unbounded configurable headers or URL destinations. Changing a shipped policy can invalidate users' saved endpoints and host grants. High migration cost.
- **Recommendation and impact.** Start with HTTPS-only, no redirects or embedded credentials, and a documented normalized URL including explicit path-prefix handling. Keeps remote and storage boundaries small. A loopback-only HTTP exception is a distinct policy choice for local models.
- **Depends on and validates.** Q-02, P1-01/03, ADR-004, ADR-008, TC-08/15/16. Verify candidate grant behavior in both browsers and realistic Provider URL paths with synthetic credentials.

### R-10 · E — Minimum model capabilities and options

**MEDIUM · ARCHITECTURE_REQUIRED · Probability High · Impact Medium**

- **Current situation and evidence.** One OpenAI-compatible interface is planned. Compatibility for streaming support, output parameter names, input windows and usage fields is an untested hypothesis.
- **Risk and migration cost.** Guessing capabilities from model names or persisting raw vendor parameters can break requests and create medium schema and UX migration cost.
- **Recommendation and impact.** Use one Provider interface and internal, sparse, optional measured capabilities for a dialect, context window and supported request parameters. Keep validated request options allowlisted. Ship only measured behaviors and normalize error codes. Site code stays unchanged if another Provider is later added.
- **Depends on and validates.** P1-03 and P3-01, ADR-004, TC-03/16. Real service evidence is required for models, protocol options and fallback compatibility.

### R-11 · F — Context limits, ownership and untrusted input

**HIGH · ARCHITECTURE_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** FR-006 freezes 10 messages, 2,000 context tokens, quote priority, draft preservation, on-trigger collection, preview and fallback. No system ceiling or measured tokenizer error exists. [Context ADR](../architecture/ADR/0005-context-and-token-budget.md)
- **Risk and migration cost.** Large or borrowed messages can consume the model window or cross chat scope. Untrusted text can influence translation. Retrofitting message representation, budgets and data policy has high migration cost.
- **Recommendation and impact.** Capture only available scoped messages with local dedup identity, order, reliable role or unknown, and quote marker. Prioritize quotes, order the chosen excerpt chronologically, omit unnecessary author data, and keep the full draft separate. Set independent byte/message ceilings, output headroom and a conservative measured token safety ceiling. Report a long draft that cannot fit. Treat model input as data, preserve fixed rules, provide no tools, and validate output as plain text. This bounds egress and prevents cropping the source.
- **Depends on and validates.** P1-02/03, P3-02, ADR-003/005, TC-01/02/08/10–TC-14/16. Requires site scope checks and live Provider usage and quality evidence for CJK, emoji, long input and quoted messages. Any widening of collected data needs owner review.

### R-12 · G — Settings precedence

**MEDIUM · ARCHITECTURE_REQUIRED · Probability Medium · Impact Medium**

- **Current situation and evidence.** FR-003/005/006/007/013 specify global behavior and one default Provider. The checkout has no per-site or input override model.
- **Risk and migration cost.** Merging preferences separately in each view encourages inconsistent defaults and makes future site configuration expensive. Prebuilding every possible layer burdens every mutation and test now.
- **Recommendation and impact.** Provide one deterministic defaults → validated global settings resolver with stable keys and IDs. Document site and input contexts as future precedence extensions. Add no placeholder storage layers or user controls now. A tested additive migration can extend the resolver later at low-to-medium cost.
- **Depends on and validates.** P1-04, ADR-006, P2-02, TC-07/17. Unit verification and browser persistence tests support the initial scope.

### R-13 · K — Recovery and portability

**MEDIUM · DEFERRED · Probability Medium · Impact Medium**

- **Current situation and evidence.** There is no import, export or sync feature. FR-007 requires deletion and NFR-001 protects saved Keys. Versioned schema and corrupt-data recovery are required now through R-01.
- **Risk and migration cost.** Premature format commitments or secret exports expose credentials and constrain later migrations. Deferring portability has low cost while schema validation remains pure and IDs stay stable.
- **Recommendation and impact.** Defer the user-facing portability feature and a stable export format. When approved, use an independently versioned, sanitized format with preview, collision handling for duplicate Provider IDs, complete validation and no partially applied import. Omit Keys by default. Portable secrets or new retention need explicit consent and policy review.
- **Depends on and validates.** ADR-006, R-01 and TC-07 for current recovery. A future feature would need cross-version, invalid/duplicate input and atomic failure tests. No real-world export validation is required during this phase.

### R-14 · H — Stable styles and prompt regression

**MEDIUM · IMPLEMENTATION_REQUIRED · Probability High · Impact Medium**

- **Current situation and evidence.** FR-005 freezes Natural, Casual, Friendly, Playful, Professional and Literal, plus an independent custom style. No stable IDs, catalogs or prompts exist.
- **Risk and migration cost.** Using display strings as stored IDs couples settings to copy, translation and migration. Model prompt changes without a representative bilingual corpus can regress tone and fidelity. Medium cost later.
- **Recommendation and impact.** Use stable independent style IDs, per-locale label keys and explicit reviewed prompt versions. Validate custom style length and ownership while preserving the core prompt contract. Use deterministic structural snapshots plus bilingual meaning/tone tests for changes. Changes to display text can stay in the i18n layer.
- **Depends on and validates.** ADR-005, P3-02, TC-01/07/17. Human bilingual tests and live model samples validate style intent. Structural fixtures validate the contract.

### R-15 · I — Independent application locale

**MEDIUM · ARCHITECTURE_REQUIRED · Probability High · Impact Medium**

- **Current situation and evidence.** FR-013 freezes English default and opted-in `zh-CN`, with display changes independent of tasks and translation languages. No catalogs, renderer or persistence code existed. Browser metadata localization is controlled by browser capabilities. [Chrome i18n](https://developer.chrome.com/docs/extensions/reference/api/i18n) · [WXT i18n](https://wxt.dev/guide/essentials/i18n.html)
- **Risk and migration cost.** Hard-coded component copy or coupling UI locale to translation parameters spreads a high-cost rewrite across popup, settings and injected surfaces.
- **Recommendation and impact.** Evaluate a small typed catalog using Intl and a React owner against i18next, with persistence and safe broadcasts from trusted settings. CI checks key parity, interpolations, unknown fallback and unused keys where possible. Verify live updates while an active task and its editor survive. This keeps future locales and library migration local to the i18n layer.
- **Depends on and validates.** P1-05, ADR-009, P2-02/P6-01, TC-17/18. Real browser checks cover host locale differences, focus, accessible names, distinct UI contexts and English/Chinese layout.

### R-16 · J — Browser versions and real entry points

**HIGH · ARCHITECTURE_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** Chrome and Edge are frozen, but no minimum supported version or branded extension result exists. Official docs describe API differences, shortcut restrictions, worker behavior and Playwright side-loading constraints. [Compatibility matrix](../quality/COMPATIBILITY.md)
- **Risk and migration cost.** Selecting a browser floor before checking CSS/API/runtime behavior can disable core flows. Mistaking Playwright Chromium for branded Chrome and Edge evidence increases release risk. Raising an advertised floor after launch has high user compatibility cost.
- **Recommendation and impact.** Derive the shared minimum from required API and build/CSS support, then validate the oldest candidate and current stable Chrome and Edge. Check native command restrictions, injection, user grant/revoke, trusted storage, update and worker semantics. Do not claim dynamically configurable commands or detection of other extensions' shortcuts.
- **Depends on and validates.** P1-01/05, ADR-001/002/008, TC-09/15/19. Real browser and installed package results are necessary, with independent deterministic Playwright coverage.

### R-17 · L — Privacy-preserving diagnostics

**MEDIUM · IMPLEMENTATION_REQUIRED · Probability Medium · Impact High**

- **Current situation and evidence.** NFR-001 bans secret or content logs, and no logging infrastructure exists. The [privacy design](../security/PRIVACY.md) permits minimal transient operational metadata.
- **Risk and migration cost.** Logging raw network errors can disclose URL details, API Keys or chat. Persistent diagnostic habits are difficult to undo for logs already copied, though the initial API migration is medium effort.
- **Recommendation and impact.** Allowlist stable category, HTTP status class, elapsed bucket, cancellation reason and ephemeral task identity as needed. Avoid exceptions, headers, raw responses, user IDs and content. Optional build/browser versions can be recorded with verification evidence. No collection backend or default durable export. This keeps failures debuggable without creating chat history.
- **Depends on and validates.** P2-02, P7-02, ADR-004/006, TC-08/15/16. Test canary absence and review actual worker and content diagnostics using synthetic messages. A new diagnostic export needs its own review.

### R-18 · M — Evidence strategy and independent compatibility

**HIGH · IMPLEMENTATION_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** There are no implementation tests. All case and site cells in [testing](../quality/TESTING.md) and [compatibility](../quality/COMPATIBILITY.md) are pending.
- **Risk and migration cost.** A mock-only suite can approve unrepresentative editors, incorrectly scoped context, or missing terminal markers. Later creating fixtures and stable test hooks after features are coupled has high rework cost.
- **Recommendation and impact.** Build pure unit, storage, Provider and SSE fixtures, controlled-editor/browser integration, independent E2E, and a five-site × two-browser matrix. Cover empty inputs, rich/multiline, mixed language, emoji, IME, rebuilt nodes, multiple editors, cancellation, edits during requests, interrupted networks and Undo after edits. Document context and live Provider evidence separately. Include actual screenshots and performance measurements.
- **Depends on and validates.** P1-02/03, P2-02, P5-01–P5-05, P7-01/02, TC-01–TC-18. Real sites, supported browsers, human language review, visuals and live Provider runs require explicit evidence.

### R-19 · N — Release and open-source governance

**MEDIUM · IMPLEMENTATION_REQUIRED · Probability Medium · Impact High**

- **Current situation and evidence.** The supplied public GitHub repository was empty. The owner selected Apache-2.0 and the brand source. No packages, dependency notices, vulnerability channel, contribution templates or store artifacts exist.
- **Risk and migration cost.** Claims can exceed tested support, or expired permissions and dependency notices can delay approval. Security channels are harder to establish after distribution. Migration cost is medium.
- **Recommendation and impact.** Keep the approved license, use semantic versioning and a traceable Unreleased changelog, review dependency licenses and attribution, package/store policy, reproduce builds and validate privacy and permission explanations. Before distribution, prepare issue/PR templates, private vulnerability reporting, uninstall/recovery guidance and a store checklist. Confirm distribution rights for the supplied visual asset as part of release checks. Keep scope claims tied to the compatibility matrix.
- **Depends on and validates.** P8-01/02, TC-19. Requires verified packages in both browsers and release review. [Apache License](https://www.apache.org/licenses/LICENSE-2.0.txt) · [Chrome Web Store Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use) · [Edge publishing](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) · [GitHub private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository) · [SemVer](https://semver.org/)

### R-20 · B / M — Reddit and X launch composer scope

**HIGH · DECISION_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** Both websites are frozen. The handoff specifies chat inputs and leaves public comments/replies and exact entry routes unspecified. There is no live adapter evidence. [PRD](../product/PRD.md) · [Compatibility](../quality/COMPATIBILITY.md)
- **Risk and migration cost.** Including public composers changes context boundaries, surface expectations, permissions, fixtures and release claims. Changing supported surfaces later has high adapter and QA cost.
- **Recommendation and impact.** Define Reddit Chat and X private direct-message/Chat composers as the MVP launch surfaces. Validate the actual origins/variants first. Public posts, comments and replies can be a separately scoped product request. Both named platforms remain launch requirements.
- **Depends on and validates.** Q-03, P1-02, P5-03/04, TC-12/13. Actual accounts and real Chrome and Edge interactions are necessary.

### R-21 · G / I / L — Additional scopes, locales and diagnostics export

**LOW · DEFERRED · Probability Medium · Impact Low**

- **Current situation and evidence.** The product baseline is global settings and two locales, with minimal transient diagnostics. It has no site/input override UI or diagnostic export.
- **Risk and migration cost.** Speculative settings scopes and exporting long diagnostic records add storage, privacy and QA work before validated demand. Deferral is low cost while the resolver, locale catalog keys and diagnostic data classes remain explicit.
- **Recommendation and impact.** Defer site-specific and input-specific overrides, additional UI locales, rich model-profile registries, and sanitized diagnostic export to separate scope decisions. Remain compatible with additive versioned settings and catalog changes. Keep privileged egress and retention decisions independent of feature requests.
- **Depends on and validates.** ADR-004/006/009 and R-10/12/15/17. No real-world verification of deferred surfaces is needed now. Reassess only when a specific use case, retention policy, and implementation plan are approved.

## Owner decisions

Review the audit and authorize a bounded Phase 1 separately from these individual decisions. The owner has already confirmed both UI locales, defaults, five website targets, the license, and the icon. Technical experiments can resolve implementation choices inside the approved product scope.

| ID and exact question | Recommended option · benefit and drawback | Alternatives · benefit and drawback | Consequence of deferring |
| --- | --- | --- | --- |
| **Q-01. Should the MVP request access to each supported site when the user enables it, and access to the configured Provider host as a separate user action?** | Optional per-site grant and a separate scoped Provider host request. Explain why and how to revoke. Limits access at install and separates purposes. Adds explicit setup steps. | Offer a single optional grant for selected supported sites at setup. Fewer interruptions with broader availability before the first task. A temporary site grant through `activeTab` reduces persistence with more repeated actions and requires proof that Commands and overlays remain usable. | Permission declarations, injection and command behavior cannot be finalized. Relevant scaffold and UX work waits for the decision. |
| **Q-02. Should the MVP allow only HTTPS Provider endpoints, or also allow explicit HTTP loopback endpoints for local models?** | HTTPS only, with no automatic redirects. Removes cleartext Key and draft exposure as a policy and simplifies validation. Local HTTP-only setups need HTTPS or are unavailable. | Allow an explicitly configured HTTP loopback exception where supported. Enables local models, but adds scheme/address checks and security, browser, store and guidance verification. Remote HTTP would require a separate security decision. | Destination validation, Provider grant patterns, and support claims remain unsettled. Non-network core design can continue. |
| **Q-03. For Reddit and X, does launch acceptance cover Reddit Chat and X private direct-message/Chat composers, or also public post, comment and reply fields?** | Launch with the private chat composer surfaces on both. Matches the direct chat workflow and limits permissions, fixture count and ambiguity. Public replies need a later scope decision. | Include specified public composer surfaces in MVP. Covers more use cases but adds transcript boundaries, permissions review and independent acceptance for each surface. | We can inspect candidate routes after Phase 1 authorization. Adapter implementation, grant scope and completion claims depend on defining the supported surfaces. |
| **Q-04. When must the user see which Provider receives their draft and context before translation?** | Show it during setup and before first egress to each newly configured destination or changed destination. Use a deliberate translation action and no recurring modal. Keeps disclosure tied to recipient with added setup/change validation. | Show the disclosure and require explicit confirmation before each request. Maximizes visibility and slows the normal shortcut flow. A single setup disclosure plus static guidance is simpler, but recipients can change without an equally prominent reminder. | Onboarding, settings transitions, transmission readiness and localized release copy cannot be finalized. Existing privacy commitments still apply. |

## Phase 1 evidence gates

- **P1-01:** Two-branded-browser permission, worker, Commands, injection and task routing probes. Record cold worker, suspended worker, reloaded page, grant denial and revocation plus content storage attempts.
- **P1-02:** One live evidence record per site and browser variant. Capture editor kind, conversation identity, text/IME, scope and quote linkage, host edit/re-render and Undo. Compare focus and dynamic DOM to sanitized fixture proposals.
- **P1-03:** Compare real Provider protocol evidence with deterministic malformed/partial fixtures. Estimate multilingual and long-draft budgets, timing and headroom, and propose bounded safety maxima and completion conditions. Record missing credentials or difficult provider variants as pending.
- **P1-04:** Verify real storage access and recovery. Test rerun, downgrade, corrupt/current state, rejected writes, expected-revision conflicts and restart.
- **P1-05:** Compare locale approaches and build peers. Derive a browser floor, measure extension bundle and language-update behavior, and document exact compatible toolchain pins.
- **P1-06:** Reconcile evidence to ADRs and PRD-specific approvals. Submit a file-level Phase 2 implementation plan with responsibilities, ordering, risks and verification before scaffold code.

See the [implementation plan](IMPLEMENTATION_PLAN.md), [task board](TASK_BOARD.md) and [state snapshot](CURRENT_STATE.md) for sequencing and authorization.

## Owner resolutions and risk update · 2026-12-14

The four approval questions above are resolved. Q-01, Q-03 and Q-04 use the recommended options. Q-02 uses the explicitly configured HTTP loopback alternative alongside HTTPS. See the [PRD version 1.1 addendum](../product/PRD.md) for the approved decisions. R-04, R-05, R-09 and R-20 still require verified implementation evidence. R-09 now includes real loopback grants, exact port and path validation, and pre-transfer rejection of remote or ambiguous cleartext URLs. TC-21 specifies the cases.

### R-22 · B / C — Generic editor access and unintended transmission

**HIGH · ARCHITECTURE_REQUIRED · Probability High · Impact High**

- **Current situation and evidence.** The owner added FR-015, an explicitly enabled, persisted mode for eligible regular webpage editors. Chrome documents temporary access from toolbar actions and extension commands and allows programmatic injection with `scripting`. The app and browser compatibility remain untested. [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
- **Risk and migration cost.** A generic editor heuristic could read credentials, infer neighboring context or insert in the wrong field. A broad granted-permission design creates user re-consent and store-review cost. Retrofitting separate generic eligibility is high cost once preflight, write and Undo assume every editor is a chat.
- **Recommendation and impact.** Model the generic entry as a user-invoked single-document, single-editor path with metadata screening before value access, draft-only egress and verified writes. Keep the existing dedicated path ahead of it. Prove trusted permission and teardown semantics in both browsers before committing to the minimal access mechanism. Keep launch claims tied to supported editor and frame coverage.
- **Depends on and validates.** ADR-010, P1-07, P4-03, P6-03, TC-20 and the network/security assertions in TC-08. Live Chrome and Edge validation covers a fresh origin, focus, ordinary and sensitive fields, restricted pages, same-origin and inaccessible frames, same-origin navigation, and disable/revoke during tasks. A fixture verifies typed races, controls, context isolation and no submit.

Read-only design and URL parser checks support the updated proposals. Branded browser, real editor and Provider compatibility remain open. The approval of feature scope is distinct from approval of an implementation or prototype plan.

## Phase 1 evidence update - 2026-12-14

The [Phase 1 record](PHASE_1_VALIDATION.md) adds empirical evidence to the audit. Runtime and launch risks remain open.

- **R-02, R-06, R-18 and R-20.** Public routes and writing to a native fixture leave conversation ownership, real controlled writes, IME, further edits and Undo unverified. Test all five sites independently.
- **R-03, R-04, R-07, R-09, R-16 and R-22.** The fixture observations support exploring temporary access, trusted storage and numeric loopback. Verify actual grant separation, native Commands, revocation, product egress, Edge natural wake, popup focus and sensitivity filters before shipping the affected paths.
- **R-08, R-10 and R-11.** A truncated stream can emit a successful finish reason. Require terminal proof as well as validated text. Hosted services, further model limits and the separate system context ceiling need evidence.
- **R-01 and R-15.** Peer resolution, locale fallback and local access restrictions support reviewing the [proposed scaffold](PHASE_2_MODULE_PLAN.md). Upgrade safety, locale propagation and packaged browser support remain gated on actual artifacts.
