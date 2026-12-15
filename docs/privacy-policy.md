---
title: ChatDraft Translator Privacy Policy
permalink: /privacy-policy/
---

# ChatDraft Translator Privacy Policy

**Last updated: December 16, 2026**

ChatDraft Translator is an open-source browser extension for Chrome and Microsoft Edge (the "extension"). This policy explains what information the extension handles when you use it, where that information goes, and the choices you have. The extension is not affiliated with Discord, Instagram, Microsoft, or any translation service provider.

## Short version

- The developer does not operate a server that receives your drafts, context, translations, API keys, or usage data.
- The extension has no telemetry, analytics, advertising, or developer-operated backend. It does not keep chat or translation history.
- When you choose Translate, the draft or selected text you submit, the applicable instructions, and any context you enabled are sent directly from your browser to the OpenAI-compatible service (the "Provider") that you configured.
- You can review a translation before replacing the draft, undo a replacement while it remains valid, and send all messages yourself.

## Information the extension handles

### Settings and Provider configuration

The extension stores the settings you enter in the browser extension’s local storage: interface language, target language, translation mode, style and custom guidance, page-shortcut preferences, per-site enablement, experimental context limits, and the Provider details you choose (name, base URL, model, and API key). These settings stay in your browser until you edit them or remove the extension. They are not synced by the extension to any developer service.

### Drafts, selections, and instructions you translate

When you explicitly invoke Translate, the extension reads the focused eligible draft, or the text you selected for Selection translation. It sends that text, along with the instructions needed for the request (such as target language and style), to the Provider you configured. The response is used to show a preview and, when you confirm or choose Instant Replace, to replace the draft. You always send the message yourself.

### Optional conversation context

Conversation context is an experimental setting that is off by default and applies to whole-draft translation in Discord server channels and Instagram direct messages. If you turn it on, the extension may read a limited set of recent messages from the current conversation. For Discord server channels, it may also read a relevant quoted message when it can be identified safely. For Instagram direct messages, it reads only the message text currently shown in the thread’s mounted message list; it does not scroll to load older messages and does not resolve quoted replies. The default limits are 10 messages and 2,000 tokens; both are configurable. With the setting off, either limit at zero, or context unavailable, the extension translates the draft alone. Selection translation never sends conversation context.

### Universal Mode

Universal Mode is off by default. If you enable it and explicitly invoke Translate, the extension reads only the focused eligible field. It does not read nearby fields or conversation context. Identified sensitive fields and unsupported pages are excluded.

### Provider responses and Undo data

Translation responses and the temporary data needed for a task and one-use Undo are held in memory only while the task needs them. They are not written to translation history. If you edit the draft, switch conversations, turn off a relevant setting or permission, or the task becomes stale, the replacement and Undo may be invalidated.

## Where information is sent

The extension sends the draft or selected text, applicable instructions, and conversation context you enabled directly to the Provider configured in Settings. The extension does not send that content to a developer-operated service. Your Provider processes the information under its own privacy policy and retention practices; the extension cannot control those practices. The extension does not sell user data and does not use or transfer it for advertising or unrelated purposes.

## Retention and security

No chat, context, translation, or Undo history is retained by the extension beyond the in-memory task needs described above. Settings and Provider configuration, including the API key, remain in local extension storage until you change or remove them; browser local storage is not described as an encrypted vault. Requests to the Provider use HTTPS or an explicitly configured HTTP loopback endpoint on your own machine. You are responsible for choosing a Provider you trust and for protecting access to your browser profile and API key.

## Permissions

- `storage` — saves your settings and Provider configuration locally in the browser extension.
- `activeTab` — after you explicitly invoke the extension, provides temporary access to the active tab so the focused draft can be reached.
- `scripting` — runs the bundled translation flow in the active page after that explicit invocation; no remote code is executed.
- Optional host permissions — requested separately only for a supported site you enable or for the Provider endpoint you choose. Universal Mode may request temporary access to the active page after an explicit invocation. You can revoke access in browser settings or by removing the extension.

## Your choices

You choose when to translate, which Provider to use, the target language, the style, and whether to replace the draft. You can edit or remove a saved Provider and its API key in Settings, turn off Universal Mode, Selection translation or conversation context, disable Discord or Instagram access, or remove the extension. Revoking access stops future requests that need it; it cannot recall a request a Provider has already received.

## Microsoft Edge Add-ons data disclosures

For the Microsoft Edge Add-ons listing, the extension discloses that it handles **website content** (draft text, selected text, eligible focused fields, and page content you explicitly submit), **personal communications** (chat drafts and conversation context when you enable it), and **authentication information** (the API key you store for your Provider). It does not collect health or financial information, location, web history, or user-activity telemetry. These disclosures describe data handled by the extension and sent to your chosen Provider; the developer does not receive it.

## Changes to this policy

If the extension’s data handling changes, this page will be updated with a new date. The current version is maintained in the project’s public repository.

## Contact

For privacy questions or support, email [1540796514@qq.com](mailto:1540796514@qq.com) or open an issue at [github.com/magicapple123/chatdraft-translator](https://github.com/magicapple123/chatdraft-translator/issues). For security vulnerabilities, use the repository’s private Security tab as described in [SECURITY.md](https://github.com/magicapple123/chatdraft-translator/blob/main/SECURITY.md).

---

## 简体中文

**最后更新：2026 年 12 月 16 日**

ChatDraft Translator 是一款开源的 Chrome 和 Microsoft Edge 浏览器扩展（下称“本扩展”）。本政策说明本扩展处理哪些信息、信息会发送到哪里，以及你可以如何控制这些信息。本扩展与 Discord、Instagram、Microsoft 或任何翻译服务提供商均无关联。

### 简要说明

- 开发者不运营接收你的草稿、上下文、译文、API Key 或使用数据的服务器。
- 本扩展没有遥测、统计分析、广告或开发者后端，也不保存聊天或翻译历史。
- 当你主动选择翻译时，提交的草稿或选中文本、所需指令以及你开启的上下文，会直接从浏览器发送到你配置的 OpenAI 兼容翻译服务（下称“服务提供方”）。
- 你可以先查看译文再决定是否替换；在有效期内可以撤销替换；所有消息都由你手动发送。

### 本扩展处理的信息

**设置和服务配置：** 本扩展在浏览器扩展本地存储中保存你填写的设置，包括界面语言、目标语言、翻译模式、风格与自定义说明、页面快捷键、站点启用状态、实验性上下文上限，以及你选择的服务信息（名称、Base URL、模型和 API Key）。这些设置会保存在你的浏览器中，直到你修改或移除本扩展；本扩展不会把它们同步到开发者服务。

**你主动翻译的草稿、选区和指令：** 当你主动触发翻译时，本扩展会读取当前聚焦且符合条件的草稿，或划词翻译中选中的文字，并将其连同目标语言、风格等必要指令发送到你配置的服务提供方。译文只用于预览，并在你确认或选择立即替换后写入草稿。消息始终由你手动发送。

**可选的对话上下文：** 对话上下文是默认关闭的实验性设置，适用于 Discord 服务器频道与 Instagram 私信的整段草稿翻译。开启后，本扩展可能在主动翻译时读取当前对话中数量有限的消息。在 Discord 服务器频道中，还能在安全识别时读取相关引用消息；在 Instagram 私信中，只读取当前线程已加载消息列表中显示的文字，不滚动加载更早的消息，也不解析回复引用。默认上限为 10 条消息和 2,000 tokens，两项均可调整。设置关闭、任一上限为 0 或无法读取上下文时，本扩展只翻译草稿。划词翻译始终不发送对话上下文。

**通用模式：** 通用模式默认关闭。开启并主动触发翻译时，本扩展只读取当前聚焦且符合条件的输入框，不读取附近输入框或对话上下文；可识别的敏感输入框和不支持的页面会被排除。

**译文和撤销数据：** 译文响应和完成任务及一次性撤销所需的临时数据只在内存中保留当前任务所需的时间，不写入翻译历史。若编辑草稿、切换会话、关闭相关设置或权限，或任务失效，替换和撤销可能失效。

### 信息发送到哪里

本扩展会把草稿或选中文字、适用指令以及你开启的对话上下文直接发送到设置中配置的服务提供方，不发送到开发者运营的服务。服务提供方按其自身的隐私政策和保留规则处理信息；本扩展无法控制这些做法。本扩展不出售用户数据，也不会为广告或无关目的使用或转移数据。

### 保留和安全

本扩展不保留聊天、上下文、译文或撤销历史超出上述内存任务所需范围。设置和服务配置（包括 API Key）会保留在扩展本地存储中，直到你修改或删除；浏览器本地存储不应被视为加密保管箱。向服务提供方发送请求使用 HTTPS，或你本机明确配置的 HTTP 回环地址。你需要自行选择可信的服务提供方，并保护浏览器配置文件和 API Key。

### 权限

- `storage`：在浏览器扩展本地保存你的设置和服务配置。
- `activeTab`：在你主动调用本扩展后，临时访问当前标签页以定位聚焦草稿。
- `scripting`：在上述主动调用后，在页面中运行随扩展打包的翻译流程；不会执行远程代码。
- 可选站点权限：仅在你启用受支持站点或选择服务端点时单独申请。通用模式可在主动调用后临时访问当前页面。你可以在浏览器设置中撤销权限，或移除本扩展。

### 你的选择

你决定何时翻译、使用哪个服务提供方、目标语言、翻译风格以及是否替换草稿。你可以在设置中编辑或删除已保存的服务和 API Key，关闭通用模式、划词翻译或对话上下文，关闭 Discord 或 Instagram 访问，或移除本扩展。撤销权限会阻止之后需要该权限的请求，但无法撤回服务提供方已经收到的请求。

### Microsoft Edge 加载项数据披露

在 Microsoft Edge 加载项列表中，本扩展披露处理 **网站内容**（你主动提交的草稿、选中文本、符合条件且聚焦的输入框及页面内容）、**个人通信**（聊天草稿，以及你开启后的对话上下文）和 **身份验证信息**（你为服务提供方保存的 API Key）。本扩展不收集健康或财务信息、位置、网页浏览历史或用户活动遥测。这些披露描述的是本扩展处理并发送给你所选服务提供方的数据；开发者不会收到这些数据。

### 政策变更

如果本扩展的数据处理方式发生变化，本页面会更新日期。当前版本保存在项目的公开仓库中。

### 联系方式

隐私或支持问题请发送邮件至 [1540796514@qq.com](mailto:1540796514@qq.com)，或在 [GitHub Issues](https://github.com/magicapple123/chatdraft-translator/issues) 留言。安全问题请按照 [SECURITY.md](https://github.com/magicapple123/chatdraft-translator/blob/main/SECURITY.md) 的说明，使用仓库的 Security 选项卡私下报告。
