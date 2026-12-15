# ChatDraft Translator 0.1.0

Released December 16, 2026. Chrome and Microsoft Edge · Manifest V3 · Apache-2.0.

This is the first public release. It includes Discord server-channel translation and new Instagram direct-message support, plus the optional Universal Mode.

Microsoft Edge Add-ons status: **In review** (submitted December 16, 2026). The GitHub Release provides the matching 0.1.0 package for manual installation while the store review is pending. Chrome Web Store has not been submitted.

## Highlights

- Translate an unsent chat draft in place, with guarded replacement and a one-use Undo.
- Preview the original, optional conversation context, and the complete translation before replacing.
- Choose a target language, six built-in styles (Natural, Casual, Friendly, Playful, Professional, Literal), or your own custom guidance.
- Use your own OpenAI-compatible Provider and API key. Save multiple Provider profiles and run a connection test from Settings.
- Set and test page-local Translate and Undo shortcuts; browser-wide shortcuts use the browser’s extension shortcut manager.
- Optional Selection translation for supported fields, off by default.
- Optional Universal Mode for eligible focused fields on other websites, off by default.
- Use English or Simplified Chinese for the interface. The extension keeps no chat or translation history and never sends a message for you.

## Supported sites in 0.1.0

| Site | Scope |
| --- | --- |
| Discord server channels | Whole-draft or selected-text translation. Optional conversation context (off by default) is limited to the current server-channel conversation and configurable message/token limits. |
| Instagram direct messages | Draft-only v1 for single-paragraph plain-text direct-message threads. No message-list reading, no conversation context and no selection translation. |
| Universal Mode (other websites) | Separate opt-in mode for eligible focused fields; draft-only; identified sensitive fields are excluded. |

Not included: Discord direct messages and threads, Instagram inbox/posts/comments, and dedicated Telegram Web, Reddit, X or WhatsApp Web integrations.

## Packages

| File | Size | SHA-256 |
| --- | ---: | --- |
| `chatdraft-translator-0.1.0-edge.zip` | 309,165 bytes | `bb24b3c59a059b006dda4b713c576800d89832d0d96569ea5a7f95821195837b` |
| `chatdraft-translator-0.1.0-chrome.zip` | 309,165 bytes | `1ee84dfb3596450c54aefdbe7aefdd69a888fef35d47a08746f1fa80f2c6d1dc` |

Both ZIPs contain the same manifest, icons, scripts and UI files (manifest at ZIP root), plus the Apache-2.0 `LICENSE` and `THIRD_PARTY_NOTICES.md`. The Edge ZIP is the package submitted to Microsoft Edge Add-ons.

## Install from GitHub Release

1. Download the ZIP for your browser and verify its SHA-256 against `SHA256SUMS_0.1.0.txt`.
2. Unzip it into a folder; keep that folder in place (loading an unpacked extension uses it).
3. Open `edge://extensions` in Microsoft Edge (or `chrome://extensions` in Chrome), enable Developer mode, choose **Load unpacked**, and select the folder containing `manifest.json`.
4. Open Settings from the extension, choose a target language, add your OpenAI-compatible Provider and API key, save it, and run **Test connection**.
5. Enable the site access you want, focus a supported composer and use Translate (default `Ctrl+Shift+9`). Undo is `Ctrl+Shift+8`.

### Microsoft Edge Add-ons

The 0.1.0 submission is in review. The store listing URL will be added to the README when certification completes. Store ID: `0RDCKDT841TD`; CRX ID: `phlakhfebbbpabdefcpgeabmpfnbdeej`.

## Verification

- `Verify extension` GitHub Actions CI: format, lint, strict TypeScript, source-size check, dependency audit, unit tests, Chrome/Edge builds, integration tests, and packaged Playwright tests for both targets.
- 199 unit tests, 85 integration tests, 302 packaged Chrome/Edge E2E tests, both builds, audit and source-size check passed for this release.
- Live checks with the owner-authorized accounts covered Discord server channels in Chrome/Edge and an Instagram direct-message thread in Edge, without sending messages.

## Known limits

- Instagram direct messages support only an exact direct-message thread composer and a single-paragraph plain-text draft; no message-list/context access or selection translation.
- Discord direct messages/threads and other dedicated site adapters are not included; Universal Mode is limited to eligible fields and excludes sensitive inputs.
- After switching Instagram threads in the same tab, a page reload may be needed because the browser can keep the original tab URL for an extension action.
- The 0.1.0 live Instagram check covered one Edge 1:1 thread; Chrome and other Instagram layouts are not live-verified. Live Discord coverage did not cover every rich layout or IME path.
- A supported Provider endpoint and API key are required; Provider availability, pricing and data practices are controlled by that Provider.

## Privacy and support

- [Privacy policy](https://magicapple123.github.io/chatdraft-translator/privacy-policy/)
- [Source repository](https://github.com/magicapple123/chatdraft-translator)
- Support and privacy contact: 1540796514@qq.com
- Security reports: use the repository’s [Security tab](https://github.com/magicapple123/chatdraft-translator/security/advisories/new).
