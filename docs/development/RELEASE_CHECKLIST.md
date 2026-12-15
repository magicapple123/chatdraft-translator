# Release Readiness — 0.1.0

Updated 2026-12-16. **0.1.0 has been submitted to Microsoft Edge Add-ons for certification** and is **In review**. The GitHub Release v0.1.0 carries the same Edge package and a Chrome package for manual installation. Chrome Web Store has not been submitted.

## Release scope

- Discord server channels: whole-draft or selected-text translation with optional conversation context (off by default).
- Instagram direct messages v1: exact direct-message thread routes only, whole single-paragraph plain-text drafts; draft-only, no message-list/context reads and no selection translation.
- Universal Mode: separate opt-in mode for eligible focused fields; draft-only and excludes identified sensitive fields.
- English and Simplified Chinese interface. No chat or translation history; no automatic sending.

## Release artifacts

| Artifact | Detail |
| --- | --- |
| Version | `0.1.0` (`package.json`, manifest, tag) |
| Edge store ZIP | `chatdraft-translator-0.1.0-edge.zip`, 309,165 bytes, SHA-256 `bb24b3c59a059b006dda4b713c576800d89832d0d96569ea5a7f95821195837b` |
| Chrome manual ZIP | `chatdraft-translator-0.1.0-chrome.zip`, 309,165 bytes, SHA-256 `1ee84dfb3596450c54aefdbe7aefdd69a888fef35d47a08746f1fa80f2c6d1dc` |
| Checksums | [SHA256SUMS_0.1.0.txt](../release/SHA256SUMS_0.1.0.txt) |
| Release notes | [RELEASE_NOTES_0.1.0.md](../release/RELEASE_NOTES_0.1.0.md) |
| Edge submission record | [EDGE_SUBMISSION_0.1.0.md](../release/EDGE_SUBMISSION_0.1.0.md) |
| Store listing record | [STORE_LISTING_0.1.0.md](../release/STORE_LISTING_0.1.0.md) |
| Public privacy policy | https://magicapple123.github.io/chatdraft-translator/privacy-policy/ |
| GitHub Release | https://github.com/magicapple123/chatdraft-translator/releases/tag/v0.1.0 |

ZIPs contain the built extension files with `manifest.json` at the ZIP root plus `LICENSE` and `THIRD_PARTY_NOTICES.md`.

## Verification

- Local: 199 unit tests, 85 integration tests, 302 packaged Chrome/Edge E2E tests, format:check, lint, typecheck, source-size gate, both builds and dependency audit passed for the 0.1.0 source.
- GitHub Actions: `Verify extension` passed for the 0.1.0 source commit `13690fd` (run 49602003623) and is required green on every main change.
- Live: owner-authorized Discord server-channel draft translation in Chrome and Edge, and one Edge 159 Instagram 1:1 DM thread; no message was sent. Details remain in the testing and compatibility records.
- Manual 0.1.0 checks: the release ZIP was unpacked/validated and the uploaded Edge package passed Partner Center validation before submission.

## Edge submission fields already set

- Visibility Public; all 241 markets plus future markets.
- Category Productivity; website https://github.com/magicapple123/chatdraft-translator; support contact 1540796514@qq.com.
- Privacy policy URL set; single purpose, all three permission justifications and data-use certifications submitted. Data categories: Authentication information, Personal communications, Website content. Remote code: No.
- English (United States) listing with 3,005-character description, seven search terms, logo, three screenshots, small tile and large tile. Submission IDs are in [EDGE_SUBMISSION_0.1.0.md](../release/EDGE_SUBMISSION_0.1.0.md).
- Certification notes include a temporary DeepSeek-compatible test Provider path; the reviewer API key exists only in the private Partner Center field and is not in Git.

## Remaining work

- Wait for the Microsoft Edge Add-ons certification result (official guidance: up to 7 business days). If changes are requested, address them in a new package version rather than modifying the submitted package.
- After approval: add the public Edge Add-ons listing URL to the README, repository metadata and release notes; record the final store listing state here.
- Rotate the temporary reviewer API key after the review finishes. Do not commit it.
- Chrome Web Store remains a separate future submission; no Chrome store listing exists for this release.
- Manual GitHub ZIP installs do not auto-update; users can reinstall later releases.

## Next-release branch note · 2026-12-16

`feature/instagram-context` adds opt-in Instagram conversation context. It is **not** part of the 0.1.0 package submitted for Edge review. After the review outcome, a future version must update the public privacy policy, Edge listing description/screenshots, README, version, package hashes and GitHub Release before submission. Do not submit while 0.1.0 is pending.
