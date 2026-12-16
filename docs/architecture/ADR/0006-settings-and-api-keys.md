# ADR-006 — Local settings, migrations and API Keys

**Status · Proposed**

## Context and problem

Local settings contain user credentials and choices that must survive updates. Chromium local extension storage is normally exposed to content scripts unless access is restricted. Interrupted migration, an unsupported new schema, or competing settings writes can lose configuration.

## Options considered

- Use unversioned independent keys with updates from every surface. Simple at first, with costly reconciliation after a partial update or collision.
- Use a validated versioned settings envelope and one trusted mutation owner. Allows single-key logical replacement and straightforward validation.
- Split preferences and secrets into separate stores. Useful if isolation requirements or recovery tests justify the extra consistency work. Separate keys in the same storage area do not create separate browser access levels.

## Proposed decision

Start with one small versioned envelope in `chrome.storage.local`, protected deliberately with `setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })` for the entire area. Fail closed before saving, reading or using credentials if that access restriction cannot be established. Verify access-level timing on fresh install, update, worker restart, and already-running content contexts. Keep options trusted and return redacted view models. Expose safe preferences through a validated runtime route, not by granting local storage access to content. No encryption or vault claim.

Use structural schema versions plus a current revision precondition. Run deterministic ordered migrations and validate the complete candidate before replacing one key. Serialize writes through the trusted owner and read the actual revision inside that sequence. A browser storage operation is not treated as a general transaction or compare-and-swap API. Prove what remains after failure and retry. Preserve the existing value on failed validation, unknown versions and failed writes. Keep a recovery state that blocks dispatch on unknown or corrupt data. Render redacted guidance, avoid overwriting with defaults, and require user control before reset or removal. Verify the authoritative value after a write and reinitialize from persisted data after worker restart.

Schema migrations explicitly map old fields and validate on the new version. Additive changes made within a version must preserve supported unknown safe fields when applying patches or reject the write without alteration. Do not forward unknown values into requests or privilege checks. Test upgrades, future versions, corruption, write rejection, recovery and interrupted/concurrent writes. Cache validation and version decisions only while the current worker lives. Avoid extra persisted copies of raw credentials. Use a proposed recovery journal or backup only if the browser evidence makes it necessary and the resulting retention receives review.

Settings resolution in MVP is system defaults followed by validated globals. Use stable opaque Provider and custom style IDs. Validate default Provider references as part of one mutation and require deliberate new selection if they are no longer valid. Keep version identity and pure validation independent of storage for possible future portability. Defer an export format and secret export, site/input scopes, and cloud sync.

## Consequences and migration

Versioning and tests cost a small amount before the first release and avoid high-cost upgrades after users have settings. One trusted owner simplifies conflict handling and schema migration. Split storage later only with an explicit compatible read/write migration and verified secret isolation. Feature-wide changes in Key storage, retention, or export require product approval. `chrome.storage.local` is extension-scoped local storage, not encrypted secure storage.

## Revisit and verify

P1-04 and TC-07, TC-08 and TC-15 probe actual storage access levels, multiple trusted clients, interrupted writes and downgrade handling. Revisit if access timing or transaction behavior cannot satisfy the contract, or a future portability requirement justifies a new format. [Storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)

## 2026-12-14 settings amendment

The owner added FR-015. Treat Universal Mode as a validated global boolean with default `false`. The default also applies when the field is absent in a preexisting profile. Allow an explicit change through the versioned trusted settings route and expose only the safe boolean to content. Test migration and concurrent updates so an omitted or malformed value cannot enable generic access. Verify runtime invalidation of generic tasks, previews and Undo when the user disables the setting. [Universal Mode design](0010-universal-input-translation.md) · [Tests](../../quality/TESTING.md)

## Phase 1 evidence - 2026-12-14

A synthetic marker became inaccessible to Content Scripts after `TRUSTED_CONTEXTS` in both fixture browsers while the workers retained access. Chrome also showed this after idle wake. Edge showed it after extension reload. The proposed Phase 2 slice tests access startup, redacted settings, optimistic revisions, uncertain writes and future-schema recovery with no credential fields. Recheck timing during actual upgrades and with lower-trust code before later credential features. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## Accepted for settings-only storage - 2026-12-14

The approved scaffold restricts local storage to trusted contexts before operations. It validates the v1 record, serializes revision-checked updates, verifies persisted values and exposes redacted settings views. It preserves unsupported records and treats an unconfirmed write as a separate recovery state. Verify actual updates and repeat lower-trust isolation tests before adding credentials to the store. [Phase 2 verification](../../development/PHASE_2_VERIFICATION.md)

## Implemented v2 translation settings · 2026-12-14

Use the same protected local key for the versioned record. Preserve valid v1 locale and explicit Universal Mode choices. A real write upgrades the schema with an unset target and default Provider, Instant Replace, and an empty Provider list. The serialized writer validates every complete candidate, checks the expected settings revision, advances a modified Provider's revision, and verifies the stored record before confirming. The Options view reports the configured key flag and safe configuration metadata. Popup receives only the locale and settings revision. An unconfirmed write requires recovery by reread. Removing a Provider removes its stored key. Revisit storage protection when the production content path ships, including the installed extension update and already-running content instances. [Settings verification](../../development/PHASE_6_TRANSLATION_SETTINGS_PLAN.md#delivery-and-verification)

## Implemented v3 Provider destination confirmation · 2026-12-14

Keep an additive endpoint confirmation map in the same protected envelope. An empty map on v1 or v2 migration preserves prior settings without assuming consent. Use the same verified revisioned write and validate each confirmation against its Provider's exact canonical endpoint. Deleting a Provider or changing its receiving destination clears the matching entry in the same mutation. Keep the separate browser grant in the browser's permission system. Revisit if a future permission or portability change requires a different representation or policy. [v3 contracts](../API_CONTRACTS.md#implemented-v3-provider-access-settings)

## Version-four settings evolution

Version four adds the validated customization fields and preserves prior preferences, credentials and endpoint acknowledgements. Version-three acknowledgement checks run during migration. The serialized settings owner validates the full candidate and reads back after a successful mutation. Records from an unsupported future schema remain intact. Both installed browsers persisted v4 from pre-existing records in isolated profiles. Edge also persisted v4 under the same unpacked ID after explicit reload started the verified new worker. Chrome same-ID activation and store upgrade cases retain their separate validation gates. [Verification](../../development/PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md)

## Version-six page shortcut preferences · 2026-12-15

Version six adds nullable page-local Translate and Undo shortcuts to the validated global preferences. A v5 migration preserves Providers, credentials, disclosures and existing preferences, and leaves both shortcuts unset. Revision-checked writes reject malformed or duplicate chords. Unit and integration coverage passes. Existing user profiles and branded extension update migration have not been exercised in this task. [Migration and implementation verification](../../development/SETTINGS_TEST_CONTROLS_PLAN.md)

## Addendum · 2026-12-17 batch (Q-01/Q-02/Q-04)

The Popup is now a limited settings participant rather than read-only: it may call `settings.get`, `settings.update` restricted to `targetLanguage`/`styleId`, and `settings.provider` with `select` only; all other Popup requests disconnect. The worker projects a redacted Popup view (no API keys, no custom guidance; custom styles are id + name). Options remains the sole writer for Provider disclosure, host permission requests, connection tests, custom-style add/edit/delete and model-list fetches. Settings schema v10 adds named custom styles and removes legacy `customGuidance` plus page-local shortcut fields in one lazy migration. See [API contracts](../API_CONTRACTS.md#issue-batch-2026-12-17-settings-v10-popup-writes-model-lists-and-shortcut-tests).
