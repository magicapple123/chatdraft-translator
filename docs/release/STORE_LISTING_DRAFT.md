> **Superseded for 0.1.0.** The submitted listing is [STORE_LISTING_0.1.0.md](STORE_LISTING_0.1.0.md). The pre-Instagram text below is kept for history and must not be submitted.

# Store Listing Draft

Status: Draft for owner review. Do not submit. This draft predates the owner's 2026-12-15 Instagram direct-message addendum; its Discord-only scope, copy and permissions descriptions must be updated before use as current candidate listing text. Follow-up branded and live acceptance remains pending; use the current compatibility and release records, not earlier closeout snapshots.

## Product details

| Field | Draft |
| --- | --- |
| Name | ChatDraft Translator |
| Tagline | Write naturally. Chat globally. |
| Current scope | Discord server channels |
| Browsers | Chrome and Microsoft Edge |
| Extension format | Manifest V3 |
| License | Apache-2.0 |

## English listing

### Short description

Translate a draft in Discord server channels with your own AI provider. Review, replace, undo, and send when you are ready.

### Full description

ChatDraft Translator helps you write across languages in Discord server channels. Keep your usual chat workflow. Type a draft, choose Translate, review the result, and decide whether to replace it. You always send the message yourself.

Use your own OpenAI-compatible service and API key. Choose a target language and a translation style. Use Instant Replace or preview the original, complete translation, and available context first. Undo a verified replacement while it remains valid. Optionally translate only selected text inside a supported input field; Selection translation is off by default.

Conversation context is experimental and off by default. If you turn it on, the extension reads Discord context only when you translate; context is limited to the current server-channel conversation and your configured message and token limits. Selection translation never sends conversation context. Universal Mode is a separate optional setting for eligible focused webpage fields. It starts off and sends only the focused draft.

Your draft (or selected text), any applicable context and instructions are sent to the Provider you configure. The Provider's own data practices apply. ChatDraft Translator does not keep chat or translation history and never sends a message for you.

Current release scope is Discord server channels. Direct messages, threads and dedicated integrations for Telegram Web, Reddit, X and WhatsApp Web are planned for later.

### Permission explanations

| Permission | User-facing explanation |
| --- | --- |
| `storage` | Save your settings and Provider configuration in the browser extension. |
| `activeTab` | Temporarily access the active page after you explicitly invoke translation. |
| `scripting` | Run the focused-field translation flow for an eligible page after your action. |
| Optional host access | Grant access separately to the selected Provider and, when enabled, Discord. These grants can be reviewed and revoked in browser settings. |

## 简体中文商店文案

### 简短介绍

在 Discord 服务器频道里翻译聊天草稿。使用自己的 AI 服务，检查并替换译文，最后由你决定是否发送。

### 详细介绍

ChatDraft Translator 帮助你在 Discord 服务器频道中跨语言交流，同时保留熟悉的聊天流程。输入草稿并主动选择翻译，检查译文后再决定是否替换。消息始终由你手动发送。

你可以使用自己的 OpenAI 兼容服务和 API Key，选择目标语言与翻译风格。支持立即替换，也可以先预览原文、完整译文和可用上下文。成功替换后，在撤销仍然安全有效时可以恢复原文。也可以在受支持的输入框里只翻译选中的文字；划词翻译默认关闭。

对话上下文是默认关闭的实验性功能。只有你主动翻译并开启它时，扩展才会读取上下文。Discord 上下文只来自当前服务器频道，并受你设置的消息数和 Token 上限约束。划词翻译始终不会发送对话上下文。通用模式是独立的可选设置，只处理当前聚焦且符合条件的网页输入框，默认关闭。

草稿（或选中的文字）、适用的上下文和指令会发送到你配置的翻译服务。服务提供方自身的数据处理规则同样适用。ChatDraft Translator 不保存聊天或翻译历史，也不会替你发送消息。

当前版本范围为 Discord 服务器频道。私信、线程，以及 Telegram Web、Reddit、X、WhatsApp Web 的专用适配列入后续计划。

## Screenshot plan

Capture these from the accepted candidate package with synthetic content only.

1. Popup with the full product name, language and Settings action visible.
2. English Options page showing target, mode, Universal Mode and Discord controls, the Supported sites icon card and the Experimental conversation-context section (off by default).
3. Discord server-channel Preview with a synthetic draft and bounded read-only context after explicitly enabling the experiment.
4. Confirmed replacement with the available Undo action.

The screenshots are not ready. Capture them after live packaged server-channel acceptance and confirm each image matches the final store build. Never use a real user's conversation or account details.

## Submission checks

- Recheck each store's current field and image requirements in its submission dashboard.
- Match browser, site, permission and data-use claims to the accepted package.
- Publish the privacy policy and support contact before entering their public locations in a store.
- Keep direct messages, threads and the other dedicated sites out of the current listing.
- Do not submit until the privacy, permission, screenshots, license and browser acceptance gates are closed.
