# Phase 2 Verification

2026-12-14. The product owner approved [P2-01 and P2-02](PHASE_2_MODULE_PLAN.md). This record covers the unreleased 0.0.1 development scaffold.

## Delivered scope

The Chrome and Edge MV3 packages contain a background worker, a read-only popup and standalone Options. Options can switch display language from English to Simplified Chinese. The selection persists and both connected pages update in place. The settings worker validates a version-one record, checks revisions, verifies writes and returns only the safe locale and revision. Fresh records and valid records with an omitted Universal Mode preference resolve to off. The manifests request only `storage`. Translation, Provider setup, page access, Commands and the Universal Mode opt-in control remain later milestones.

All 38 approved paths were created. The [file list](PHASE_2_MODULE_PLAN.md#files-and-ownership) maps the worker, store, client, catalogs, pages, configurations and tests to their owners. The exact direct dependencies are in the [package manifest](../../package.json). The [lockfile](../../pnpm-lock.yaml) records the resolved graph. No extra dependency or install-script exception was required.

## Commands and observed results

Local Windows runs used Node.js 24.24.0 and invoked the pinned pnpm commands below through `corepack pnpm@12.29.0`.

| Command | Evidence |
| --- | --- |
| `node --version` and `corepack pnpm@12.29.0 --version` | Node 24.24.0 and pnpm 12.29.0. The extracted official Node archive matched its published SHA-256. |
| `pnpm install --no-frozen-lockfile` and `pnpm install --frozen-lockfile` | Initial install and separate clean-directory install passed. The frozen run retained lockfile SHA-256 `3C6F65B1414D27244E290D4149EC03293D25942C951E41DFFDF3C14B43E55D54`. |
| `pnpm prepare:extension`, `pnpm format:check`, `pnpm lint` and `pnpm typecheck` | WXT generation, formatting, lint and strict project and test typing passed. |
| `pnpm test` | 16 unit cases passed, covering v1 record validation, default and omitted values, unknown fields and locale fallback and parity. |
| `pnpm build:chrome` and `pnpm build:edge` | Both production MV3 builds passed with WXT 0.21.5 and Vite 8.4.2. Each output has 427,723 raw file bytes, or 130,276 bytes when summing individually gzip-compressed files. |
| `pnpm test:integration` | 25 cases passed, including both manifest checks, revision conflicts, failed read-back, invalid sender and message denial, fail-closed storage, disconnect and redaction. |
| `pnpm exec playwright install chromium` and `pnpm test:e2e --output <new-output-directory>` | Eight cases passed with Playwright 1.66.0 and bundled Chromium 160.0.8195.19. Each package verified English under a Chinese browser locale, live switching, browser restart, v1 normalization, future-schema preservation and recovery after disconnect. |
| CI configuration | The [workflow](../../.github/workflows/ci.yml) was parsed locally and checked for pinned action revisions, read-only access and the planned checks. There has been no GitHub-hosted run. |

The first unit run lacked the WXT-generated TypeScript base. Creating the entrypoints and running WXT generation resolved it. Strict checking caught test message narrowing and browser API typing defects. The first browser run discovered that Node's URL origin accessor returns a null origin for the extension scheme. The fixture now constructs the address from the checked worker URL's protocol and host. An idle-page check found that obsolete save feedback could mask a disconnected state. The updated Options status and packaged recovery regression verify the correction.

## Browser and visual verification

| Environment | Observed evidence | Boundary |
| --- | --- | --- |
| Chrome 158.0.8127.109 | Loaded the final Chrome artifact with a disposable profile. The popup document opened a new Options tab. The locale switched live on both pages and saved with Universal Mode off. A separate idle test observed worker termination after about 30 seconds and a new worker reading the saved setting. | DevTools accepted the toolbar action. Its native headless popup was not observable, so the popup document was separately exercised. |
| Microsoft Edge 159.0.4402.55 | Equivalent Edge artifact, live locale and new Options tab. A separate idle run observed a different worker reading the saved configuration after about 30 seconds of inactivity. | The native toolbar popup was not observable. The idle probe used the browser binary with its compatibility-layer relaunch disabled for the isolated process. |
| Chrome for Testing 140.0.7339.207 | Loaded the Chrome package, confirmed the trusted storage method, rendered the settings control and switched the locale. | Earlier Chromium sample with external DNS disabled. |
| Chrome for Testing 113.0.5672.0 | Loaded and displayed a localized settings-unavailable state with editing disabled. Direct worker inspection found `chrome.storage.local.setAccessLevel` undefined. | The CSS compatibility floor is insufficient to determine the extension floor. The common branded Chrome and Edge minimum remains open. |

To repeat the branded check, load the appropriate directory through the browser's developer-mode Load unpacked flow in a disposable profile. Open the popup, follow its Settings action, switch the locale and reopen Settings. The automated branded runs used the browser's DevTools unpacked load command with pipe transport and verified the popup document. For natural wake, close the Options tab with the worker inspector detached, observe the service-worker target disappear, reopen Options and confirm the saved value and new worker target.

The Playwright suite writes both locales, narrow 320 px views, keyboard focus and the disabled recovery state to its test output. Local screenshot review checked legibility, text fit and focus without user data. The native popup chrome, live site editors and translation overlays have separate acceptance cases.

[Chrome Load unpacked](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) · [Edge sideloading](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) · [Playwright extension testing](https://playwright.dev/docs/chrome-extensions)

## Source sizes and open work

The modular-code-planner scanner exited 0 for 34 handwritten source, markup and configuration files. No file exceeded 300 or 500 lines, and no entrypoint exceeded 100. All five WXT entries were explicitly checked at 12 to 20 lines. The longest is `tests/integration/settings-runtime.test.ts` at 210 lines. That suite and `src/ui/extension.css` at 124 lines exceed their initial estimates after coverage and formatting changes. Both remain within policy and retain their approved responsibilities.

The scan used TypeScript, TSX, MJS, CSS, HTML, JSON, YAML and YML. It excluded Git metadata, dependencies, generated `.wxt` and `.output`, reports, coverage, browser test output, the generated lockfile, and other non-source types. No exceptions or splits are pending.

P1-04 retains real update and credential-bearing lower-trust tests. P1-05 retains the common browser floor and locale behavior during a translation. Native Commands, interactive permissions, five authenticated sites, and hosted Provider evidence also remain open. See the [task board](TASK_BOARD.md).
