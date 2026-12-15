# Pre-release Verification

Updated 2026-12-14. This record separates local observations from remaining release acceptance. It does not authorize publishing or make a browser-store support claim.

The December 15 local candidate supersedes the packages and open items in this historical record. Use the [current release checklist](RELEASE_CHECKLIST.md), [candidate hashes and reviewer steps](../release/RELEASE_NOTES_0.0.1.md) and [authenticated Discord evidence](DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15).

## Findings before changes

| Check | Observation |
| --- | --- |
| Default Edge build path | `.output/edge-mv3` was last written at 03:09 and contained the early settings-only manifest with `storage` permission. Edge showed only the display-language section from this stale build. |
| Current Edge package | `.output/discord-local-2026-12-14-4f48fd/edge-mv3` contains the current implementation. In a fresh isolated profile, Microsoft Edge 159.0.4402.55 opened the full Options page from Popup, displayed seven settings sections, saved `zh-CN`, and reported no page errors. |
| Default Chrome build path | `.output/chrome-mv3` had the same old build timestamp and settings-only manifest. Both default build paths require rebuilding. |
| Popup | At a 126 px initial viewport, `.popup-page` computed to 126 px. The title, language label and Settings button wrapped. The cause was the width rule using the initial viewport width. |
| Dependency scan | `pnpm audit --audit-level=high` completed with `No known vulnerabilities found` on 2026-12-14. |
| GitHub CI | `.github/workflows/ci.yml` exists locally. The public repository is empty and has no hosted workflow run. |
| Local toolchain | The installed system Node.js was 24.17.0. The repository pins Node.js 24.24.0 and pnpm 12.29.0. |

## Current release scope

The owner approved Discord server channels for the current release candidate. Discord direct messages, threads, Telegram Web, Reddit, X and WhatsApp Web are deferred. Universal Mode remains independent and off by default.

The Edge settings smoke used a fresh isolated browser profile and a local packaged extension. It did not inspect or change the owner's existing Edge profile. It did not request Discord access, send a Provider request or edit a Discord draft. The Playwright extension harness remains fixture evidence and does not replace actual browser and site acceptance.

## Verification after approved changes

All local project checks used Node.js 24.24.0 and pnpm 12.29.0. The Node.js binary's SHA-256 matched the official v24.24.0 Windows x64 checksum. No source behavior changed during this closeout. The popup regression file received a formatting-only Prettier correction.

| Check | Result |
| --- | --- |
| WXT preparation | `pnpm prepare:extension` passed. |
| Chrome and Edge MV3 builds | `pnpm build:chrome` and `pnpm build:edge` passed from current source. Both default `.output` paths now contain the current 13-file builds. |
| Prettier | `pnpm format:check` passed after `pnpm exec prettier --write tests/e2e/popup-layout.spec.ts`. |
| ESLint and strict TypeScript | `pnpm lint` and `pnpm typecheck` passed. |
| Unit tests | `pnpm test` passed 175 tests across 12 files. |
| Integration tests | `pnpm test:integration` passed 67 tests across 8 files. |
| Full Playwright suite | `pnpm test:e2e` passed 216 tests across the Chrome and Edge package targets. These use the Playwright Chromium harness and synthetic pages. |
| Popup layout regression | `pnpm exec playwright test tests/e2e/popup-layout.spec.ts --workers=2 --reporter=line` passed in both package targets. The 320 px screenshots show the full title and Settings action without overflow. |
| File-size scan | `check_file_sizes.py` scanned 130 source and test files. None exceeded 300 or 500 lines, and no entry file exceeded 100 lines. |
| Dependency vulnerability scan | `pnpm audit --audit-level=high` reported `No known vulnerabilities found`. |
| Production dependency licenses | `pnpm licenses list --prod --json` found React, React DOM, scheduler and Zod, all MIT. The bundled WXT helper and browser binding were separately checked and are MIT. [Notices](../release/THIRD_PARTY_NOTICES.md) |
| GitHub private vulnerability reporting | Enabled on the public repository and verified through GitHub's repository API. The [security policy](../../SECURITY.md) gives the private reporting steps. |
| CI workflow | YAML parsed with 12 verification steps. The three pinned GitHub Action commit SHAs were verified against GitHub. The same project commands passed locally. |
| GitHub-hosted workflow | Not run. The public repository still has no commit or hosted workflow run. |

### Branded browser Settings checks

Chrome 158.0.8127.109 and Microsoft Edge 159.0.4402.55 loaded the rebuilt package in isolated temporary profiles. Both displayed the full Options page, started in English, switched to Simplified Chinese, retained the selection after reload, and produced no page errors. At a 360 px viewport, document width matched viewport width and no controls extended beyond it. Edge also passed the popup width check at 320 px. These checks cover extension UI and settings storage. They do not establish live Discord translation, permission acceptance or a minimum supported browser version.

Screenshots are stored under the ignored `test-results/` directory for review:

- Edge full Options and Popup: `test-results/edge-manual-mX04JD/`
- Edge 360 px English and Chinese Options: `test-results/edge-narrow-P5Sy2k/`
- Chrome 360 px English and Chinese Options: `test-results/chrome-native-cdp-NCgXRk/`
- Playwright Popup layout screenshots: `test-results/popup-layout-keeps-the-too-f8aad--initial-viewport-is-narrow-chrome-mv3/` and the corresponding `edge-mv3/` directory.

### Local review archives

Two local development archives contain the current extension files, Apache-2.0 `LICENSE` and third-party notices. Each has 15 files. They are review packages for version 0.0.1, not store submissions or final release candidates.

| Package | SHA-256 |
| --- | --- |
| `.output/review-packages/0.0.1-development/chatdraft-translator-0.0.1-chrome-review.zip` | `7a785c57a41e7f88f8ff5de745ec98d502f4ea55b01e81fc9b70dcbdf1fba8bc` |
| `.output/review-packages/0.0.1-development/chatdraft-translator-0.0.1-edge-review.zip` | `5bc4f2864b207b0590dc8a856eb13612b4fb5271b3f4b6b754c1ef5ee13db527` |

## Release evidence still required

- Live packaged Discord server-channel acceptance in Chrome and Edge, including permission, Provider disclosure, translation, Preview, Undo, failure recovery, IME, typing after replacement and no automated sending. On December 15, 2026, Edge 159 delivered the browser Translate command but omitted the active tab URL from the command event and `tabs.get`. The existing route stopped before translation and Provider egress. The exact synthetic draft was cleared without sending. P7-04 owner review is required for the proposed optional `tabs` permission. Chrome live acceptance remains open.
- A supported minimum browser version backed by real Chrome and Edge checks.
- Full accessibility, screen-reader, zoom, keyboard and performance review for the release surfaces.
- Store screenshots from the accepted package using synthetic content.
- A public privacy policy URL and support contact. Private vulnerability reporting is enabled, but its Security tab link should be checked after the first public commit.
- A hosted GitHub workflow run after the first public commit.
- A clean versioned release candidate and separate owner approval for public distribution.

See the [release checklist](RELEASE_CHECKLIST.md), [task board](TASK_BOARD.md#pre-release-closeout-checkpoint), and [compatibility matrix](../quality/COMPATIBILITY.md).

## Edge 159 keyboard and zoom follow-up · 2026-12-15

The authenticated Settings tab was checked at 200% Edge zoom. Fourteen consecutive Tab presses reached the primary settings controls, Provider test, Provider edit/removal, and page-shortcut controls. The focused controls were visible in the UI Automation tree. Browser zoom returned to 100% after the check. This does not provide screen-reader output or extension-specific process resource data. Edge 140 was not installed locally. The resource measurement and screen-reader review remain open.
