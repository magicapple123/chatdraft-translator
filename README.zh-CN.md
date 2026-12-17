<div align="center">
  <img src="assets/brand/chatdraft-translator-cutout.png" alt="ChatDraft Translator 图标" width="96" />
  <h1>ChatDraft Translator</h1>
  <p><strong>Write naturally. Chat globally.</strong></p>
  <p>
    <a href="https://github.com/magicapple123/chatdraft-translator/actions/workflows/ci.yml"><img src="https://github.com/magicapple123/chatdraft-translator/actions/workflows/ci.yml/badge.svg?branch=main" alt="Verify extension CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/magicapple123/chatdraft-translator.svg" alt="License: Apache-2.0" /></a>
  </p>
  <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a></p>
  <p>0.1.0 版 · Chrome 与 Microsoft Edge · Manifest V3 · Apache-2.0</p>
</div>

ChatDraft Translator 可以直接翻译你正在使用的聊天输入框里的草稿。你先检查译文，再决定是否替换，最后由你自己发送。

> **0.1.0 版已提交 Microsoft Edge 加载项审核**（2026 年 12 月 16 日）；对应的 [GitHub Release v0.1.0](https://github.com/magicapple123/chatdraft-translator/releases/tag/v0.1.0) 已经可用。Chrome Web Store 将在后续步骤提交。Instagram 对话上下文及后续工作不属于当前送审的 0.1.0 包。

## 功能

- 在输入框中翻译草稿，校验后替换，并支持一次性撤销。
- 替换前可预览原文、完整译文和可用的聊天上下文。
- 校验替换成功后，仅在开启对话上下文且实际参考了聊天消息时，简要提示参考的消息数量。
- 选择目标语言、六种内置风格（自然、随意、友好、俏皮、专业、直译），或保存最多 20 个命名自定义风格，并在设置页或快捷弹窗中选择；风格示例原文按设备语言匹配 39 种语言。
- 使用自己的 OpenAI 兼容翻译服务与 API Key；可在设置中测试每个已保存的服务，并一键从已配置服务获取模型列表（也可切回手动输入）。
- 在设置中只读查看由浏览器管理的“翻译草稿 / 撤销翻译”快捷键，打开 Chrome 或 Edge 的快捷键设置页（失败时可复制地址），并对已分配的快捷键做 3 秒识别测试。
- 实验性回复建议（Discord 与 Instagram，默认关闭）：在输入框写下回复要求后按 Ctrl+Shift+7，可从 3 条候选中点选一条，或让快捷键直接替换草稿；未改动时再次按快捷键可换种说法。扩展绝不会发送消息。
- **Emoji 查找（实验性，默认关闭）**：在面板中描述心情、语气或反应，配置的服务商返回最多六个候选；选中后经校验写入流程与一次性撤销在光标处插入表情。离开设备的只有面板描述与界面语言；草稿、选区和聊天记录从不读取或发送。
- 新用户默认开启通用模式（已有保存值保留），仅在显式触发翻译时处理其他网页中符合条件且聚焦的输入框；可随时在设置中关闭。
- 由你掌控：扩展不会替你发送消息，也不保存聊天或翻译历史。

## 已适配的站点

下表对应当前源码分支；0.1.0 审核包仅包含 Discord 服务器频道与 Instagram 私信，其余界面为未发布的下一候选版本工作。

| 站点 | 支持范围 | 验证状态 |
| --- | --- | --- |
| <img src="assets/sites/discord.svg" width="24" height="24" alt="Discord 图标" /> **Discord** | 服务器频道；本批次新增 1:1/群组私信、线程与论坛帖。 | 服务器频道已实机验证；其余界面夹具 E2E，实机待验 |
| <img src="assets/sites/instagram.svg" width="24" height="24" alt="Instagram 图标" /> **Instagram** | 私信；本批次新增帖子/Reels 评论框。 | 私信已实机验证；评论框夹具 E2E，实机待验 |
| **Telegram** | Web A（`/a/`）与 Web K（`/k/`）聊天、群组、私信、机器人私聊、Saved Messages。 | 夹具 E2E；实机待验 |
| **X** | 私信与回复框；新帖撰写框不在范围内。 | 夹具 E2E；实机待验 |
| **Reddit** | 评论、回复、新帖表单、Reddit Chat。 | 夹具 E2E；实机待验 |
| **TikTok** | 评论、回复、私信、文案。 | 仅夹具：无账号，未在真实页面验证 |
| **Facebook** | 评论、回复、Messenger 私信、撰写框、Story 回复。 | 仅夹具：无账号，未在真实页面验证 |
| **WhatsApp Web** | 1:1 与群组聊天输入框。 | 仅夹具：无账号，未在真实页面验证 |
| **YouTube** | 评论、回复、直播聊天。 | 夹具 E2E；实机待验 |
| **Threads** | 回复、评论、网页版开放的私信。 | 夹具 E2E；实机待验 |

Reddit 在主来源之外申请已批准的伴生来源 `chat.reddit.com`；Facebook 申请 `facebook.com` 与 `messenger.com`；Threads 申请 `threads.net` 与 `threads.com`。伴生来源与同一站点的主来源一并授权。

通用模式面向其他网站，无已保存设置的新配置默认开启且用户可关闭，只处理符合条件且聚焦的输入框，并排除敏感输入框。

站点与权限均为明确的可选授权：请求访问时只申请对应站点或翻译服务的精确来源权限。收集到的实机证据均使用合成草稿，不发送任何消息、评论、帖子或聊天。数据边界见[公开隐私政策](https://magicapple123.github.io/chatdraft-translator/privacy-policy/) 和[隐私规范](docs/security/PRIVACY.md)。

## 隐私与控制

只有你主动触发翻译后，扩展才会处理草稿；开启划词翻译时，只有选中的子串会发给服务。对话上下文是默认关闭的实验性功能，开启后适用于 Discord 服务器频道和 Instagram 私信的整段草稿翻译。它只读取数量有限的最近消息；其中 Instagram 只读取当前已加载、可见的消息文字，不滚动加载历史，也不解析回复引用。设置保存在扩展本地；开启回复建议后，只有显式按快捷键才会把你的回复要求、当前上下文范围、目标语言、风格以及换措辞时的上一条建议发送给你配置的翻译服务，草稿在你点选候选或接受直接替换前保持不变。数据如何处理还取决于你选择的翻译服务。详见[公开隐私政策](https://magicapple123.github.io/chatdraft-translator/privacy-policy/) 和[隐私规范](docs/security/PRIVACY.md)。

## 安装 0.1.0

可以直接从 [GitHub Release v0.1.0](https://github.com/magicapple123/chatdraft-translator/releases/tag/v0.1.0) 下载安装包：下载 `chatdraft-translator-0.1.0-edge.zip`（或 `chatdraft-translator-0.1.0-chrome.zip`），按 Release 说明校验 SHA-256，解压后把文件夹作为“已解压的扩展”加载到浏览器。Microsoft Edge 加载项正在审核中，过审后这里会补上商店链接。

从源码构建请使用 Node.js 24.24.0 和 pnpm 12.29.0。

```sh
pnpm install --frozen-lockfile
pnpm prepare:extension
pnpm build:chrome
pnpm build:edge
```

在浏览器扩展管理页开启开发者模式，Chrome 加载 `.output/chrome-mv3`，Edge 加载 `.output/edge-mv3`。进入设置选择目标语言，保存并测试翻译服务，再启用 Discord 访问或 Instagram 访问。聚焦频道输入框或 Instagram 私信输入框后即可触发翻译。Microsoft Edge 加载项正在审核中；本次尚未提交 Chrome Web Store。

## 开发

```sh
pnpm install --frozen-lockfile
pnpm prepare:extension
pnpm exec playwright install chromium
pnpm verify:agent
```

`pnpm verify:agent` 会运行格式检查、ESLint、严格 TypeScript、源码大小、导入边界、文档和 Agent 契约检查、单元与集成测试、两个浏览器构建，以及完整的 Chromium 夹具 E2E。`pnpm agent:context` 会输出当前检出状态、发布事实、校验命令和阅读路径。`pnpm build:chrome` 和 `pnpm build:edge` 生成可加载的扩展目录；`pnpm package:chrome` 和 `pnpm package:edge` 生成发布压缩包。

GitHub Actions 的 `Verify extension` 工作流会在每次推送到 `main`、每个 Pull Request 和手动触发时运行上述校验，并额外运行 `branded-installed` 任务：构建 WZIP 压缩包并解压，安装 Google Chrome 与 Microsoft Edge，然后在已安装的包上运行完整 E2E 套件（`CHATDRAFT_TEST_BRANDED=1`、`CHATDRAFT_TEST_EXTENSION_ROOT`）。`pnpm verify:scenarios` 会证明 `tests/scenario-manifest.json` 中每个用户可见场景在两个浏览器项目中都通过。夹具页面和回环翻译服务代替真实站点与账号；浏览器原生权限弹窗和真实翻译服务调用仍属于人工验收。

## 项目文档

[产品需求](docs/product/PRD.md) · [技术设计](docs/architecture/TDD.md) · [接口契约](docs/architecture/API_CONTRACTS.md) · [兼容性](docs/quality/COMPATIBILITY.md) · [测试](docs/quality/TESTING.md) · [隐私](docs/security/PRIVACY.md) · [任务板](docs/development/TASK_BOARD.md) · [变更记录](docs/development/CHANGELOG.md) · [Agent 指南](AGENTS.md) · [Agent 上下文](docs/agent/CONTEXT.md) · [Agent 上下文审计](docs/development/AGENT_CONTEXT_AUDIT.md)

## 参与贡献与安全

提交 Issue 或 Pull Request 前请先阅读[贡献指南](CONTRIBUTING.md)。请只使用虚构文本和测试凭据，不要包含聊天消息、API Key 或浏览器配置文件数据。如发现安全问题，请按 [SECURITY.md](SECURITY.md) 的说明，通过 GitHub 的[安全选项卡](https://github.com/magicapple123/chatdraft-translator/security/advisories/new)私下报告。

## 许可证

Apache License 2.0，详见 [LICENSE](LICENSE)。
