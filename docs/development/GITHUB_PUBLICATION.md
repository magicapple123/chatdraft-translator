# GitHub Publication and CI

**Published: 2026-12-16 (Asia/Shanghai).** Repository: [magicapple123/chatdraft-translator](https://github.com/magicapple123/chatdraft-translator), public, default branch `main`.

## Initial upload

- Initial commit: `271334e9dcdd9975e0af87cd8e3eb0d5423c3932` — `chore: establish public repository and verification pipeline`.
- 286 files, 36,104 insertions. Tracked content is source, tests, documentation, assets, and repository configuration. The initial commit also contained eight design prototypes; they were moved out after owner review (see below). Excluded via `.gitignore`: `node_modules/`, `.wxt/`, `.output/`, `test-results/`, `playwright-report/`, `coverage/`, `node_modules`, and the local installers `MSEDGE.PACKED.7Z` and `SETUP.EX_`.
- Commit identity uses the GitHub noreply address (`78581469+magicapple123@users.noreply.github.com`), not the local email. The real Instagram thread ID was replaced with synthetic numeric test IDs and the owner’s actual draft text was removed from public docs before commit. No secrets, credentials, profile data, or live chat transcript are tracked.
- Repository metadata was initially set to a site-naming description and 12 topics; it was later refreshed to the generic, search-oriented About text and 20 topics described under [README site icons and About refresh](#readme-site-icons-and-about-refresh--2026-12-16). Secret scanning and push protection are enabled. Issues use the existing templates; security reports use GitHub private vulnerability reporting.
- Added `.github/CODEOWNERS` (`@magicapple123`), GitHub Actions Dependabot, and a security/help link in the issue-template chooser. Issue templates now include Instagram direct message as a surface and `CONTRIBUTING.md` reflects the current site scope and source-size check.

## README and public surface

Both `README.md` and `README.zh-CN.md` now carry a Verify extension CI badge and license badge, the development-preview disclaimer (not on any store, no release), a site-icon Supported sites table with explicit limits, privacy/control, developer setup and test commands, project-document links, contributing/security links, and the Apache-2.0 license link.

## CI

Workflow `.github/workflows/ci.yml` (`Verify extension`) runs on pushes to `main`, pull requests and manual dispatch. It uses Node 24.24.0 (`.node-version`) and pnpm 12.29.0, pnpm caching, read-only `contents` permission, a 30-minute timeout and cancel-in-progress concurrency. Steps: frozen-lockfile install; `pnpm audit --audit-level=high`; `pnpm prepare:extension`; `pnpm format:check`; `pnpm lint`; `pnpm typecheck`; `pnpm check:sizes`; unit tests; Chrome and Edge builds; integration tests; Chromium install; 302 packaged Chrome/Edge E2E tests with `--workers=2`. A failure-only artifact upload keeps `test-results/` and `playwright-report/` for 7 days. All action references are full-SHA pinned and the pnpm setup now runs before Node caching.

The first main-branch run for commit `271334e` was [49586589618](https://github.com/magicapple123/chatdraft-translator/actions/runs/49586589618): **success in 3m30s**, with all verification steps passing; the failure-only artifact step was skipped. No tag, GitHub Release, npm package publish, store submission, or deployed website was created.

## Source-size gate

`scripts/check-file-sizes.mjs` (`pnpm check:sizes`) scans handwritten `.ts`, `.tsx`, `.js` and `.css` under `src`, `tests` and `entrypoints`. It reports 171 files / 23,060 lines and fails the workflow if any file exceeds 300 lines or an `entrypoints` file exceeds 100 lines. Current scan: 0 over 300, 0 over 500, no entrypoint over 100; two files sit exactly at 300.

## Dependabot note

Dependabot initially proposed a grouped npm update that jumped `@types/node` 24.19.5 → 26.6.12. Its update run reported `dependency_file_not_resolvable` for TypeScript peer configuration and its PR CI failed. PR #1 was closed as out of scope for the Node 24 pin, and `.github/dependabot.yml` was narrowed to GitHub Actions updates only. A dependency update must remain a reviewed, deliberate change; no dependency was upgraded in this publication. The main `Verify extension` workflow is the required green signal.

## Prototype cleanup · 2026-12-16

Owner review confirmed the eight root `settings-*.html` files are local design references, not shipped source. They were moved to `local-reference/settings-prototypes/` (ignored by Git, with a local README) and removed from tracked `main` in a follow-up commit. Documentation now refers to the Settings prototype as local-only and no longer links to a missing repository file.

An audit of the remaining GitHub tree found no `node_modules`, `.output`, `.wxt`, `test-results`, `playwright-report`, coverage, installers, logs or screenshots. Remaining brand assets are referenced by the README, Settings header, docs or extension icons. Four stale `public/icon/*.png` duplicates, superseded by the `assets/brand/extension/icon/` WXT publicDir, were also moved to `local-reference/legacy-public-icons/`; builds use the `assets/brand/extension` copies. No other files were removed. The earlier commits still contain the prototype blobs; purging the Git history would require an owner-authorized force-push rewrite.

## README site icons and About refresh · 2026-12-16

The README pair now has a dedicated **Supported sites** / **已适配的站点** section. Locally stored Discord and Instagram SVGs (`assets/sites/discord.svg` and `assets/sites/instagram.svg`) appear beside the matching scope rows, with source and trademark notes in `assets/sites/README.md`. The table still states the exact limitations for each adapter and keeps Universal Mode separate.

The GitHub About description was rewritten for discovery without naming specific sites: "Open-source AI translation browser extension for Chrome and Edge. Translate chat drafts in place with your own OpenAI-compatible provider — private, fast, no auto-send." The site-specific topics `discord` and `instagram` were removed and broader topics were added. The 20 topics are: `ai-translation`, `browser-extension`, `chat-translation`, `chrome-extension`, `edge-extension`, `llm`, `manifest-v3`, `multilingual`, `open-source`, `openai`, `openai-compatible`, `privacy`, `privacy-first`, `react`, `text-translation`, `translation`, `translation-extension`, `typescript`, `wxt`, `writing-assistant`.

## Release 0.1.0 and Pages · 2026-12-16

GitHub Pages was enabled from `main` `/docs`; the public privacy policy is live at https://magicapple123.github.io/chatdraft-translator/privacy-policy/. Version 0.1.0 was built, tagged and released as GitHub Release v0.1.0 with Edge/Chrome ZIPs and checksums. The Edge Add-ons submission was made the same day and is In review. See [CURRENT_STATE](CURRENT_STATE.md#release-010-and-edge-submission--2026-12-16) and [EDGE_SUBMISSION_0.1.0.md](../release/EDGE_SUBMISSION_0.1.0.md).
