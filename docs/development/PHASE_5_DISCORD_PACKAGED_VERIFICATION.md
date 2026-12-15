# P5-01D Packaged Discord Verification

December 14, 2026. The owner-approved package integration is implemented for Discord server-channel paths. Automated package fixtures pass. Authenticated live validation of the packaged route remains open. P5-01E remains blocked until separately consented direct-message and thread surfaces are available. [Approved plan](PHASE_5_DISCORD_PACKAGED_PLAN.md) · [Current state](CURRENT_STATE.md#discord-packaged-checkpoint)

## Implemented behavior

- Settings schema v5 persists discordEnabled, with false as the default and the migration value for older records.
- Options offers separate explicit Discord enablement and the browser's optional https://discord.com/* permission. The translation worker checks both the saved choice and the current grant.
- A dedicated translation invitation is admitted only for the focused, top-level server-channel surface recognized by the Discord adapter. A Provider grant alone cannot enable the site path.
- Context is collected for an admitted explicit translation only. Discord channel context is bounded by the saved message and token limits, uses a uniquely resolved reply when present, and falls back to draft-only context when ownership or collection is uncertain.
- Preview carries the effective context returned by the Provider worker as read-only content. Confirmation, cancellation, replacement and Undo continue through the existing per-composer task and writer guards.
- The dedicated route continues to support plain single-line drafts only. Other editor and route shapes fail closed.
- Universal Mode remains a separate, persisted, off-by-default workflow for eligible focused fields. Its requests remain draft-only.

## Verification

Verification ran in a fresh temporary mirror with Node.js 24.24.0 and pnpm 12.29.0 using the frozen lockfile.

| Check | Result |
| --- | --- |
| WXT preparation and strict TypeScript | Passed |
| ESLint and Prettier | Passed |
| Unit tests | 175 passed |
| Integration tests | 67 passed across 8 files |
| Chrome MV3 production build | Passed |
| Edge MV3 production build | Passed |
| Focused Discord, Universal Mode, host-writer and locale browser checks | 36 passed across the two package artifact projects |
| Full Playwright E2E suite | 214 passed |
| File-size scan | 129 handwritten source and test files. None over 300 or 500 lines. No extension entrypoint over 100 lines. No exceptions. |

The Playwright Discord tests load the built Chrome and Edge artifact paths in Playwright's Chromium harness. Their Discord-shaped page is synthetic, the browser site grant is mocked, and a local controllable receiver supplies complete or delayed translations. They verify default Instant Replace and one-use Undo, Preview's displayed quote and effective context, guarded replacement, explicit site opt-in, grant revocation, and isolation from a nearby Universal Mode field. This is packaged artifact coverage, not a live Discord or native browser permission result.

The two local development archives use package version 0.0.1 and contain the generated MV3 build, the project LICENSE, and third-party notices for the components inventoried for this test archive. Both archive SHA-256 values are b38db6cba5f0d9c39d409e733e27d3402b974550802333c90beaedfbdbfac1b8. They are local verification packages, not store release candidates. The complete distributed dependency-license review remains a release gate.

## Live acceptance and scope

The authenticated Edge window showed the approved Discord server-channel tab. The packaged extension was enabled in Edge. Its Options page did not keep the settings port available for a repeatable setup action, so no Discord permission was requested and site enablement was not confirmed. No Provider was added or changed. The DeepSeek environment-variable presence was checked, but its API-key value was not used, stored in extension settings or sent. No model request was made, and no Discord draft was typed, replaced, submitted or inspected by this package trial.

Consequently, the packaged route has not passed live Edge acceptance. Native Discord permission grant, denial and revocation, request disclosure, live context and reply ownership, Preview, host replacement, continued editing, Undo, and zero-send observations remain open for the installed package. The prior isolated Edge beforeinput evidence in [P5-01B](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment) remains separate and does not establish packaged acceptance.

Chrome's native package and permission lifecycle also remain unverified for P5-01D. Direct messages, thread panels, live IME and live multiline handling remain outside the verified surface matrix. The four other dedicated website adapters stay deferred for this milestone. [Compatibility matrix](../quality/COMPATIBILITY.md) · [Release checklist](RELEASE_CHECKLIST.md)
