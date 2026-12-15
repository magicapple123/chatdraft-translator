> **Superseded.** The published policy is [docs/privacy-policy.md](../privacy-policy.md), live at https://magicapple123.github.io/chatdraft-translator/privacy-policy/. The text below is the pre-Instagram draft kept for history.

# Privacy Policy Draft

Status: Draft for publication review. A public URL, support contact and final review are required before store submission.

**Last updated: December 15, 2026**

## Information handled by the extension

ChatDraft Translator handles the settings you enter, including your interface language, target language, translation preferences, Provider details and API key. The API key is stored in the browser extension's local storage. Browser local storage is not described as an encrypted vault.

When you explicitly choose Translate, the extension reads the eligible draft. Conversation context is an experimental setting, off by default. If you enable it, Discord server-channel translation may also read a limited set of messages from the same channel and a relevant quoted message when it can identify one safely. When enabled, the default context limit is 10 messages and 2,000 tokens, and you can change both limits. If the setting is off, either limit is zero, or context cannot be collected, the extension translates the draft alone.

Selection translation is off by default. When it is enabled and you select text inside a supported input field, the extension reads that field to map the selected range and sends only the selected text to your Provider. Only that selected span is replaced, and conversation context is not sent.

Universal Mode is off by default. When enabled and explicitly invoked, it reads only the focused eligible field. It does not collect nearby fields or conversation context. Identified sensitive fields and unsupported browser pages are excluded.

## Where translation data goes

The draft, applicable context and selected translation instructions are sent to the Provider configured by the user. The extension sends no translation data to a ChatDraft Translator developer service. The configured Provider receives and processes the data under its own policies. The extension cannot control that Provider's retention, onward use or service availability.

The extension does not keep chat or translation history. Drafts, context, translations and Undo snapshots are held in memory only as needed for the active task. The extension does not use content analytics or telemetry.

## Permissions

The extension uses browser storage for settings. Translation actions use temporary access to the active page. The user separately grants access to the configured Provider and enables Discord access in Settings. Access can be reviewed or revoked in the browser's extension settings.

## Your choices

You choose when to translate, which Provider to use, the target language, the translation style and whether to replace the draft. You send every message yourself. You can edit or remove a saved Provider and its API key in Settings, disable Universal Mode, disable Selection translation, disable experimental Conversation context, disable Discord access or remove the extension.

Revoking access stops future requests that require that access. It cannot recall a request already received by a Provider.

## Changes and contact

We will update this document if the extension's data handling changes. A public support and privacy contact must be added before publication.

## 简体中文

### 扩展处理的信息

ChatDraft Translator 会处理你填写的设置，包括界面语言、目标语言、翻译偏好、服务信息和 API Key。API Key 保存在浏览器扩展本地存储中。我们不会将浏览器本地存储描述为加密保险箱。

只有你主动选择翻译时，扩展才会读取符合条件的草稿。对话上下文是默认关闭的实验性设置。开启后，Discord 服务器频道翻译还可能读取当前频道中数量有限的消息，并在能够安全识别时优先读取被引用的消息。开启时默认上限为 10 条消息和 2,000 tokens，两项都可以调整。如果该设置关闭、任一上限为 0，或无法采集上下文，扩展只翻译草稿。

划词翻译默认关闭。开启并在受支持的输入框中选中文字后，扩展会读取该输入框以映射选区，只把选中的文字发送到你配置的服务；只替换该选中片段，且不会发送对话上下文。

通用模式默认关闭。开启后，只有在你主动使用翻译时，扩展才会读取当前聚焦且符合条件的输入框。它不会收集附近的其他输入框或聊天上下文。可识别的敏感输入框和浏览器不支持的页面不会处理。

### 翻译数据的接收方

草稿、适用的上下文和所选翻译指令会发送到用户配置的翻译服务。扩展不会把翻译数据发送给 ChatDraft Translator 开发者的服务器。服务提供方会按照自己的规则处理数据，扩展无法控制其保留时间、后续使用方式或服务可用性。

扩展不保存聊天或翻译历史。草稿、上下文、译文和撤销快照只会在当前任务需要时暂存在内存中。扩展不使用内容分析或遥测。

### 权限

扩展使用浏览器存储保存设置。翻译操作会临时访问当前网页。用户需要单独授予所选翻译服务的访问权限，并在设置中开启 Discord 访问。用户可在浏览器扩展设置中查看或撤销权限。

### 用户的选择

你决定何时翻译、使用哪个服务、选择哪种目标语言和翻译风格，以及是否替换草稿。所有消息都由你手动发送。你可以在设置中编辑或删除已保存的服务及其 API Key，也可以关闭通用模式、关闭划词翻译、关闭实验性的对话上下文、关闭 Discord 访问或移除扩展。

撤销权限会阻止后续需要该权限的请求，但无法撤回服务提供方已经收到的请求。

### 联系方式

如果数据处理方式发生变化，我们会更新本说明。发布前需要补充公开的支持和隐私联系渠道。
