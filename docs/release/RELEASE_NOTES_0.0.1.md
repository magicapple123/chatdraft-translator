> **Historical local-review note.** The current release is [RELEASE_NOTES_0.1.0.md](RELEASE_NOTES_0.1.0.md).

# ChatDraft Translator 0.0.1 · Local review

> **Follow-up notice · 2026-12-15:** These review archives predate the owner-approved Selection translation, one-step invocation, selection-hardening and experimental-conversation-context changes. They are not built from the current source and their hashes below are not current candidate evidence. Rebuild and reissue the archives before sharing them.

December 15, 2026. Chrome and Microsoft Edge Manifest V3 development builds. Recommended browser floor is Chrome 140 and Edge 140. See the [compatibility record](../quality/COMPATIBILITY.md) for the tested versions and workflows.

## What reviewers can try

- Translate and Undo a draft in a Discord server-channel composer. Choose Instant Replace or review the original, complete translation and selected context before replacing. The extension prioritizes a verified reply when the quoted message is available.
- Save multiple OpenAI-compatible services. Choose one default and run a connection test from Settings with a fixed sample.
- Set and test page shortcuts in Settings. Browser-level commands can be assigned in the browser's extension shortcut manager.
- Select English or Simplified Chinese for the interface and configure the target language independently. Enable Universal Mode separately to try a supported focused field with draft-only translation.

Discord direct messages, threads and the dedicated Telegram Web, Reddit, X and WhatsApp Web adapters remain deferred. The tested authenticated workflows used plain single-line drafts. The user sends every message manually.

## Local packages

The folder `.output/discord-0.0.1-verified-2026-12-15/` holds both unpacked packages, local review ZIPs and synthetic screenshots. Either ZIP contains the Manifest V3 extension, the Apache-2.0 license and third-party notices. The two builds are byte-for-byte identical for this version.

| Archive | Size | SHA-256 |
| --- | ---: | --- |
| `chatdraft-translator-0.0.1-chrome-review.zip` | 289,399 bytes | `7866e017177c8d5ef607284d80132f407cf201569c493b94fc50f5af4d4b0aab` |
| `chatdraft-translator-0.0.1-edge-review.zip` | 289,399 bytes | `7866e017177c8d5ef607284d80132f407cf201569c493b94fc50f5af4d4b0aab` |

## Reviewer steps

1. Check the SHA-256 and unzip the matching archive into a new folder. In the browser's extension manager, enable Developer mode and load the folder containing `manifest.json`.
2. Open Settings from the toolbar popup. Choose a target language. Save a test Provider, check the exact receiving endpoint, grant access and use **Test connection**.
3. Enable Discord access. In a server channel, type a synthetic draft and use Translate. Follow the refocus prompt if it appears. Confirm the replacement and use Undo. Verify that the exact original returns and no message is posted.
4. Switch to Preview Before Replace. Use an active reply to a known synthetic message and check the read-only context. Cancel Preview and confirm that the draft stays intact. Cancel the reply and repeat on the channel.
5. Set and test a page shortcut in Settings. Separately enable Universal Mode and try it in a local text field. Confirm that its request is draft-only.

Use the [release checklist](../development/RELEASE_CHECKLIST.md), [testing record](../quality/TESTING.md) and [privacy specification](../security/PRIVACY.md) for sign-off. Public GitHub distribution and browser-store submission are separate from local review.
