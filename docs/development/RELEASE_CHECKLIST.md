# Release Readiness

> **Post-Instagram scope note · 2026-12-15:** The owner added Instagram direct messages after this checklist snapshot. The scope, counts and evidence below predate that feature and are not current candidate claims. Rebuild and re-verify the packages, update the store listing and counts, and reissue hashes before submission. See [CURRENT_STATE](CURRENT_STATE.md#instagram-direct-messages-and-settings-v9--2026-12-15).

Updated 2026-12-15. The current release candidate is limited to Discord server channels. Conversation context is an experimental setting, off by default, and Universal Mode remains a separate opt-in. Discord direct messages and threads, plus dedicated Telegram Web, Reddit, X and WhatsApp Web adapters, are deferred. No store submission or public release has been made.

## Current evidence

| Area | Status |
| --- | --- |
| Product scope | Discord server channels only for this candidate. Conversation context is experimental and off by default. Universal Mode is separate and off by default. |
| Chrome and Edge Settings | Pre-follow-up packages passed Options, English/Chinese switching, restart persistence and the 360 px layout in branded Chrome and Edge 140; installed Chrome 158 and Edge 159 settings checks also passed. The new Supported sites and Experimental context UI is covered only by the synthetic package tests so far. |
| Popup | The 320 px width fix passed in the Chrome and Edge Playwright package targets. Screenshots show the title and Settings action on one line. |
| Automated checks | After the 2026-12-15 selection hardening and experimental-context follow-up, the synthetic suite passes 194 unit, 84 integration and 276 Playwright E2E cases in rebuilt Chrome and Edge packages; typecheck, ESLint, Prettier, both MV3 builds and `pnpm audit --audit-level=high` pass. No new branded or live run has been made for the follow-up. The earlier 34-case branded run was a separate subset of the pre-follow-up 240. |
| Provider, context and shortcut settings | Schema v8 adds default-off experimental conversation context; per-Provider synthetic connection checks, bilingual shortcut capture, duplicate validation and timeout feedback remain implemented and tested. The Settings UI shows Supported sites with the Discord mark. A delayed shortcut focus restoration no longer steals focus from another group. No user credential or chat content was used in the Provider UI E2E run. |
| Local packages | The pre-follow-up 0.0.1 Chrome and Edge review archives contain 13 extension files, `LICENSE` and third-party notices. Each is 289,399 bytes and their identical SHA-256 is `7866e017177c8d5ef607284d80132f407cf201569c493b94fc50f5af4d4b0aab`. They do NOT include the 2026-12-15 selection-translation, one-step-invocation, selection-hardening or experimental-context follow-ups; reissue the archives and hashes before treating them as current candidate evidence. |
| Dependency licenses | The six bundled components identified for the current build use MIT. [Third-party notices](../release/THIRD_PARTY_NOTICES.md) are included in both local review archives. |
| GitHub CI | The workflow's three commit pins resolved in the upstream repositories. The build, type, lint, test, dependency and package checks ran locally. The public repository has no commit yet, so hosted validation is pending. |
| Version and browser floor | This is 0.0.1. Chrome and Edge 140 both passed a native Provider grant, Translate and Undo shortcut flow using a synthetic local editor. [Exact tested versions and coverage](../quality/COMPATIBILITY.md#branded-140-native-workflows--2026-12-15) |
| Discord site acceptance | Live DeepSeek draft translation, Preview, Cancel and Undo passed in both authenticated browsers. Edge also passed reply recognition and failure checks with a local receiver. No test submitted a Discord message. [Live record](DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15) |
| Visual and performance evidence | Eleven synthetic screenshots cover the English and Chinese Popup, Settings, Provider, shortcut and Preview states. Edge 159 Settings passed 200% zoom, 14 keyboard focus stops and bilingual Narrator announcements. The packaged fixture reports warm median timing of 29 ms to loading and 31 ms from the local response to replacement feedback. [Benchmark](../quality/BENCHMARK.md) |

## Required before store submission

- Rebuild the Chrome and Edge packages for the final release version. The 0.0.1 review archives predate both the selection-translation and selection-hardening/experimental-context follow-ups and are not store release candidates. Reissue the candidate and hashes after branded verification.
- Preserve the distinction between the authenticated plain-text workflow and the remaining live Discord coverage for multiline drafts, rich mentions, and additional server-channel layouts. Run the relevant checks for the final package version.
- Keep Universal Mode's separate default-off, focused-field, sensitive-field and permission revocation checks in the release run. Verify that experimental conversation context stays off by default, is invalidated when switched, and shows the adapted-site icon and settings at 360 px and 200% zoom.
- Re-run branded Chrome/Edge and live Discord checks for the selection hardening, changed-range invalidation, caret placement, selection-unavailable guidance and the new experimental context/site UI; reissue screenshots and archives after those pass.
- Keep the Chrome 140 and Edge 140 floor tied to the tested browser and workflow matrix.
- Finish any remaining accessibility checks in the [compatibility matrix](../quality/COMPATIBILITY.md), including the new Supported sites and Experimental context sections, and repeat the keyboard, compact, zoom and reduced-motion paths on the final version.
- Capture store screenshots from the accepted candidate using synthetic content. Review the text, icons, permission explanations and data-use claims against the final package. The current settings and popup screenshots are local QA evidence, not store artwork.
- Publish a user-facing privacy policy at a public URL and provide a support contact. GitHub private vulnerability reporting is enabled for the public repository. Verify that the link works after the repository's first commit.
- Run the hosted GitHub workflow after the owner creates the repository's first commit. Confirm the workflow and dependency audit both pass.
- Finalize the versioned release note and archive hashes, then use the [candidate reviewer steps](../release/RELEASE_NOTES_0.0.1.md). Get separate approval before any public push or store submission.

## Prepared drafts

- [English and Simplified Chinese store listing](../release/STORE_LISTING_DRAFT.md)
- [Public privacy policy draft](../release/PRIVACY_POLICY_DRAFT.md)
- [Third-party notices](../release/THIRD_PARTY_NOTICES.md)
- [Security policy](../../SECURITY.md)
- [Contribution instructions](../../CONTRIBUTING.md)
- [Issue and pull request templates](../../.github/)

## Deferred work

Discord direct messages and threads, and the dedicated Telegram Web, Reddit, X and WhatsApp Web integrations, remain on the future roadmap. Do not describe them as supported in this release.
