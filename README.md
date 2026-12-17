<div align="center">
  <img src="assets/brand/chatdraft-translator-cutout.png" alt="ChatDraft Translator icon" width="96" />
  <h1>ChatDraft Translator</h1>
  <p><strong>Write naturally. Chat globally.</strong></p>
  <p>
    <a href="https://github.com/magicapple123/chatdraft-translator/actions/workflows/ci.yml"><img src="https://github.com/magicapple123/chatdraft-translator/actions/workflows/ci.yml/badge.svg?branch=main" alt="Verify extension CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/magicapple123/chatdraft-translator.svg" alt="License: Apache-2.0" /></a>
  </p>
  <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a></p>
  <p>Version 0.1.0 · Chrome and Microsoft Edge · Manifest V3 · Apache-2.0</p>
</div>

ChatDraft Translator translates an unsent draft inside the chat composer you already use. Review the proposed translation, decide whether to replace your draft, then send it yourself.

> **Version 0.1.0 is in review for Microsoft Edge Add-ons** (submitted December 16, 2026). A matching [GitHub Release v0.1.0](https://github.com/magicapple123/chatdraft-translator/releases/tag/v0.1.0) is available now. Chrome Web Store submission is planned for a later step. Instagram conversation context and later work are not part of the 0.1.0 review package.

## Features

- Translate a draft in place, with guarded replacement and one-use Undo.
- Preview the original, complete translation, and any available conversation context before replacing.
- After a verified replacement, a brief success notice reports how many chat context messages were referenced, only when conversation context is enabled and actually used.
- Choose a target language, six built-in styles (Natural, Casual, Friendly, Playful, Professional, Literal), or save up to 20 named custom styles and pick one in Settings or the quick-settings Popup. Style preview source sentences follow your device language across 39 languages.
- Use your own OpenAI-compatible Provider and API key. Test each saved Provider from Settings, and fetch model IDs from the configured service with one click (or enter them manually).
- View the browser-managed Translate draft / Undo translation shortcuts in Settings, open your Chrome or Edge shortcut page (with copy-address fallback) and run a three-second recognition test for each assigned command.
- Experimental reply suggestions (Discord and Instagram, off by default): type a reply request in the composer, press Ctrl+Shift+7, then pick one of three suggested replies or let the shortcut replace the draft directly; press again on an unchanged direct suggestion to rephrase it. Nothing is ever sent.
- **Emoji finder (experimental, off by default):** describe a feeling, tone or reaction in the panel; the configured Provider returns up to six candidates, and a pick inserts the emoji at the caret through the verified write and one-use Undo path. Only the panel description and UI locale leave the device; the draft, selection and chat history are never read or sent.
- Universal Mode is on by default for new profiles (existing choices are kept) and translates an eligible focused field on another website only when you explicitly invoke Translate; you can turn it off in Settings.
- Keep control: the extension never sends a message for you, and it does not keep chat or translation history.

## Supported sites

The registry below reflects the current source branch; the 0.1.0 review package includes only Discord server channels and Instagram DMs. Other surfaces are unreleased next-candidate work.

| Site | Scope | Verification status |
| --- | --- | --- |
| <img src="assets/sites/discord.svg" width="24" height="24" alt="Discord logo" /> **Discord** | Server channels; 1:1/group DMs, threads and forum posts added in this batch. | Live-verified on server channels; other surfaces fixture E2E, live pending |
| <img src="assets/sites/instagram.svg" width="24" height="24" alt="Instagram logo" /> **Instagram** | Direct messages; post/Reels comment boxes added in this batch. | Live-verified on DMs; comment boxes fixture E2E, live pending |
| **Telegram** | Web A (`/a/`) and Web K (`/k/`) chats, groups, DMs, bot DMs, Saved Messages. | Fixture E2E; live pending |
| **X** | DMs and reply boxes; the new-post composer is out of scope. | Fixture E2E; live pending |
| **Reddit** | Comments, replies, new-post form, Reddit Chat. | Fixture E2E; live pending |
| **TikTok** | Comments, replies, DMs, captions. | Fixture-only: no account, unverified on real pages |
| **Facebook** | Comments, replies, Messenger DMs, composer, Story reply. | Fixture-only: no account, unverified on real pages |
| **WhatsApp Web** | 1:1 and group chat input. | Fixture-only: no account, unverified on real pages |
| **YouTube** | Comments, replies, live chat. | Fixture E2E; live pending |
| **Threads** | Replies, comments, DMs where the web version exposes them. | Fixture E2E; live pending |

Reddit requests its primary origin plus the approved companion `chat.reddit.com`; Facebook requests `facebook.com` plus `messenger.com`; Threads requests `threads.net` plus `threads.com`. Companion origins are granted together with the primary origin for the same site.

Universal Mode is on by default for profiles with no saved settings, remains user-controllable, and handles eligible focused fields on other websites; it is draft-only and excludes sensitive fields.

[Sites & permissions](docs/design/INTERACTION_SPEC.md) are explicit opt-ins. Requesting access asks only for the exact site origin or Provider host involved. See [Privacy and control](docs/security/PRIVACY.md) for the data boundary. Live evidence, when collected, uses synthetic drafts and sends no message, comment, post or chat.

## Privacy and control

Translation starts only when you choose Translate. The draft, or your selected substring in Selection translation, and the necessary context go to the Provider you configured. Conversation context is experimental and off by default; when enabled, it applies to whole-draft translation in Discord server channels and Instagram direct messages. It reads a bounded set of recent messages; for Instagram only currently mounted visible message text is read, with no scrolling or quoted-reply resolution. Local settings are stored in the extension. When reply suggestions are enabled, only an explicit shortcut sends your reply request, the active context window, target language, style and (when rephrasing) the previous suggestion to the Provider you configured; the draft stays intact until you pick a suggestion or accept a direct replacement. The Provider’s data practices apply. Read the [public privacy policy](https://magicapple123.github.io/chatdraft-translator/privacy-policy/) and the [privacy specification](docs/security/PRIVACY.md).

## Install 0.1.0

You can install the release build from the [GitHub Release v0.1.0](https://github.com/magicapple123/chatdraft-translator/releases/tag/v0.1.0). Download `chatdraft-translator-0.1.0-edge.zip` (or `chatdraft-translator-0.1.0-chrome.zip`), verify its SHA-256 against the release notes, unzip it, then load the unzipped folder as an unpacked extension in your browser. The Microsoft Edge Add-ons listing is in review; its link will be added here after approval.

To build from source, use Node.js 24.24.0 and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm prepare:extension
pnpm build:chrome
pnpm build:edge
```

In the browser extension management page, enable Developer mode and load `.output/chrome-mv3` in Chrome or `.output/edge-mv3` in Edge. In Settings, choose a target language, save and test your Provider, then enable Discord access or Instagram access. Focus the channel composer or Instagram DM composer and use Translate. Microsoft Edge Add-ons review is in progress; the Chrome Web Store listing is not submitted in this release.

## Development

```sh
pnpm install --frozen-lockfile
pnpm prepare:extension
pnpm exec playwright install chromium
pnpm verify:agent
```

`pnpm verify:agent` runs formatting, ESLint, strict TypeScript, source-size, import-boundary, documentation and agent-contract checks, unit and integration tests, both builds, and the full Chromium-harness E2E suite. `pnpm agent:context` prints the current checkout, release facts, gate commands and reading routes. `pnpm build:chrome` and `pnpm build:edge` produce the loadable extension directories; `pnpm package:chrome` and `pnpm package:edge` create the release archives.

The GitHub Actions workflow `Verify extension` runs those gates and a `branded-installed` job on every push to `main`, every pull request and manual dispatch. That job builds the WZIP archives, extracts them, installs Google Chrome and Microsoft Edge, and runs the complete E2E suite against the installed packages (`CHATDRAFT_TEST_BRANDED=1`, `CHATDRAFT_TEST_EXTENSION_ROOT`). `pnpm verify:scenarios` proves that every user-visible scenario in `tests/scenario-manifest.json` passed in both browser projects. Fixture pages and a loopback Provider stand in for live sites and real accounts; native permission prompts and live Provider calls remain manual gates.

## Project documents

[Product requirements](docs/product/PRD.md) · [Technical design](docs/architecture/TDD.md) · [API contracts](docs/architecture/API_CONTRACTS.md) · [Compatibility](docs/quality/COMPATIBILITY.md) · [Testing](docs/quality/TESTING.md) · [Privacy](docs/security/PRIVACY.md) · [Task board](docs/development/TASK_BOARD.md) · [Changelog](docs/development/CHANGELOG.md) · [Agent guide](AGENTS.md) · [Agent context](docs/agent/CONTEXT.md) · [Agent context audit](docs/development/AGENT_CONTEXT_AUDIT.md)

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request. Use synthetic text and test credentials only; never include chat messages, API keys, or browser profile data. Report vulnerabilities privately through GitHub’s [Security tab](https://github.com/magicapple123/chatdraft-translator/security/advisories/new) as described in [SECURITY.md](SECURITY.md).

## License

Apache License 2.0. See [LICENSE](LICENSE).
