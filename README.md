<div align="center">
  <img src="assets/brand/chatdraft-translator-cutout.png" alt="ChatDraft Translator icon" width="96" />
  <h1>ChatDraft Translator</h1>
  <p><strong>Write naturally. Chat globally.</strong></p>
  <p>
    <a href="https://github.com/magicapple123/chatdraft-translator/actions/workflows/ci.yml"><img src="https://github.com/magicapple123/chatdraft-translator/actions/workflows/ci.yml/badge.svg?branch=main" alt="Verify extension CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/magicapple123/chatdraft-translator.svg" alt="License: Apache-2.0" /></a>
  </p>
  <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a></p>
  <p>Development preview · Chrome and Microsoft Edge · Manifest V3 · Apache-2.0</p>
</div>

ChatDraft Translator translates an unsent draft inside the chat composer you already use. Review the proposed translation, decide whether to replace your draft, then send it yourself.

> **Development preview.** Version 0.0.1 is not published on the Chrome Web Store or Microsoft Edge Add-ons, and no release has been published. The repository is public for review and development.

## Features

- Translate a draft in place, with guarded replacement and one-use Undo.
- Preview the original, complete translation, and any available conversation context before replacing.
- Choose a target language, six built-in styles (Natural, Casual, Friendly, Playful, Professional, Literal), or your own custom guidance.
- Use your own OpenAI-compatible Provider and API key. Test each saved Provider from Settings.
- Set and test page-local Translate and Undo shortcuts; browser-wide shortcuts are configured in the browser’s extension shortcut manager.
- Optionally enable Universal Mode to translate an eligible focused field on another website.
- Keep control: the extension never sends a message for you, and it does not keep chat or translation history.

## Supported sites

Dedicated site adapters in this preview:

| Site                                                                                                               | Scope in this preview                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="assets/sites/discord.svg" width="24" height="24" alt="Discord logo" /> **Discord server channels**       | Dedicated adapter. Whole-draft or selected-text translation with optional experimental conversation context.                                                                                          |
| <img src="assets/sites/instagram.svg" width="24" height="24" alt="Instagram logo" /> **Instagram direct messages** | Dedicated adapter (v1). Exact `/direct/t/<numeric-id>/` thread routes only. Whole single-paragraph plain-text drafts only; no transcript reads, no conversation context and no selection translation. |

Universal Mode is a separate opt-in path for eligible focused fields on other websites; it is draft-only and excludes sensitive fields.

Discord direct messages and threads, Instagram inbox/feed/comments, and dedicated Telegram Web, Reddit, X or WhatsApp Web integrations are not part of this preview.

[Sites & permissions](docs/design/INTERACTION_SPEC.md) are explicit opt-ins. Requesting access asks only for the exact site origin or Provider host involved. See [Privacy and control](docs/security/PRIVACY.md) for the data boundary.

## Privacy and control

Translation starts only when you choose Translate. The draft, or your selected substring in Selection translation, and the necessary context go to the Provider you configured. Conversation context is experimental and off by default; when enabled, it applies to Discord server-channel translation only. Instagram DM translation never reads the message list or sends conversation context. Local settings are stored in the extension. The Provider’s data practices apply. Read the [privacy specification](docs/security/PRIVACY.md).

## Try a development build

Use Node.js 24.24.0 and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm prepare:extension
pnpm build:chrome
pnpm build:edge
```

In the browser extension management page, enable Developer mode and load `.output/chrome-mv3` in Chrome or `.output/edge-mv3` in Edge. In Settings, choose a target language, save and test your Provider, then enable Discord access or Instagram access. Focus the channel composer or Instagram DM composer and use Translate. Store installation is not available yet.

## Development

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm check:sizes
pnpm test
pnpm test:integration
pnpm exec playwright install chromium
pnpm exec playwright test --workers=2
```

`pnpm build:chrome` and `pnpm build:edge` produce the loadable extension directories. The GitHub Actions workflow `Verify extension` runs formatting, lint, strict TypeScript, the source-size check, dependency audit, unit and integration tests, both builds, and packaged Chrome/Edge fixture E2E on every push to `main` and every pull request.

## Project documents

[Product requirements](docs/product/PRD.md) · [Technical design](docs/architecture/TDD.md) · [API contracts](docs/architecture/API_CONTRACTS.md) · [Compatibility](docs/quality/COMPATIBILITY.md) · [Testing](docs/quality/TESTING.md) · [Privacy](docs/security/PRIVACY.md) · [Task board](docs/development/TASK_BOARD.md) · [Changelog](docs/development/CHANGELOG.md) · [Agent guide](AGENTS.md)

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request. Use synthetic text and test credentials only; never include chat messages, API keys, or browser profile data. Report vulnerabilities privately through GitHub’s [Security tab](https://github.com/magicapple123/chatdraft-translator/security/advisories/new) as described in [SECURITY.md](SECURITY.md).

## License

Apache License 2.0. See [LICENSE](LICENSE).
