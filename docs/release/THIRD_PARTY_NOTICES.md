# Third-Party Notices

This notice covers the ChatDraft Translator 0.1.0 release candidate built on December 16, 2026. The bundled production dependency graph was checked with `pnpm licenses list --prod --json`. The two WXT packages listed below are also included because application entrypoints import their runtime code. Build-only tools are not included in the extension archives.

## Bundled packages

| Package            | Version | License | Bundled role                            |
| ------------------ | ------- | ------- | --------------------------------------- |
| React              | 19.3.1  | MIT     | Popup and Options UI                    |
| React DOM          | 19.3.1  | MIT     | Browser UI rendering                    |
| scheduler          | 0.28.0  | MIT     | React scheduling                        |
| Zod                | 4.6.7   | MIT     | Runtime message and settings validation |
| `@wxt-dev/browser` | 0.3.10  | MIT     | Browser API binding                     |
| WXT                | 0.21.5  | MIT     | Background entrypoint helper            |

The package inventory contains six bundled components, all under the MIT License. Recheck the production dependency tree and bundled imports whenever dependencies or build entrypoints change.

## MIT License notices

### React, React DOM, and scheduler

Copyright (c) Meta Platforms, Inc. and affiliates.

### Zod

Copyright (c) 2025 Colin McDonnell.

### WXT and `@wxt-dev/browser`

Copyright (c) 2023 Aaron.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Brand marks

Site names and marks are used only to identify the dedicated integrations in Settings and the README; inclusion does not imply endorsement. Each mark is a local inline SVG glyph (see `src/ui/site-mark-paths.ts`); the glyph paths follow the Simple Icons dataset, published under CC0 1.0. The README keeps local copies of the Discord and Instagram marks under `assets/sites/`.

| Site mark | Trademark owner |
| --- | --- |
| Discord | Discord Inc. |
| Instagram | Meta Platforms, Inc. |
| Telegram | Telegram FZ-LLC |
| X | X Corp. |
| Reddit | Reddit, Inc. |
| TikTok | TikTok Inc. |
| Facebook | Meta Platforms, Inc. |
| WhatsApp | WhatsApp LLC |
| YouTube | Google LLC |
| Threads | Meta Platforms, Inc. |

The other platform names and logos in this section are the property of their respective owners.

### Provider icons (next version)

The Options provider card inlines local SVG glyphs for the following services; no remote assets are loaded at runtime. Glyph paths come from Simple Icons (`https://simpleicons.org`, npm package `simple-icons`, latest release at build time), which publishes the path data under CC0 1.0. All product names, logos, and brands are trademarks or registered trademarks of their respective owners and are used only to identify the corresponding service; inclusion does not imply endorsement.

| Icon id        | Service                    | Source                      | Trademark owner |
| -------------- | -------------------------- | --------------------------- | --------------- |
| `deepseek`     | DeepSeek                   | Simple Icons `deepseek`     | DeepSeek        |
| `openai`       | OpenAI                     | Simple Icons `openai`       | OpenAI          |
| `anthropic`    | Anthropic / Claude         | Simple Icons `anthropic`    | Anthropic       |
| `googlegemini` | Google Gemini              | Simple Icons `googlegemini` | Google          |
| `x`            | xAI                        | Simple Icons `x`            | X Corp.         |
| `mistralai`    | Mistral AI                 | Simple Icons `mistralai`    | Mistral AI      |
| `openrouter`   | OpenRouter                 | Simple Icons `openrouter`   | OpenRouter      |
| `perplexity`   | Perplexity                 | Simple Icons `perplexity`   | Perplexity AI   |
| `moonshotai`   | Moonshot AI / Kimi         | Simple Icons `moonshotai`   | Moonshot AI     |
| `qwen`         | Qwen                       | Simple Icons `qwen`         | Alibaba Group   |
| `minimax`      | MiniMax                    | Simple Icons `minimax`      | MiniMax         |
| `alibabacloud` | Alibaba Cloud / DashScope  | Simple Icons `alibabacloud` | Alibaba Group   |
| `baidu`        | Baidu Qianfan              | Simple Icons `baidu`        | Baidu           |
| `bytedance`    | ByteDance / Volcengine Ark | Simple Icons `bytedance`    | ByteDance       |
| `ollama`       | Ollama                     | Simple Icons `ollama`       | Ollama          |
| `lmstudio`     | LM Studio                  | Simple Icons `lmstudio`     | Element Labs    |
| `nvidia`       | NVIDIA NIM                 | Simple Icons `nvidia`       | NVIDIA          |
| `groq`         | Groq                       | LobeHub Icons `groq`          | Groq            |
| `siliconcloud` | SiliconFlow / SiliconCloud | LobeHub Icons `siliconcloud`  | SiliconFlow     |
| `zhipu`        | Zhipu AI / BigModel        | LobeHub Icons `chatglm`       | Zhipu AI        |
| `hunyuan`      | Tencent Hunyuan            | Simple Icons `tencenthy`      | Tencent         |

Groq, SiliconCloud, and ChatGLM/Zhipu glyph paths come from `@lobehub/icons-static-svg` (LobeHub Icons, MIT License, Copyright (c) LobeHub), used here only to identify the corresponding service. Hosts without an entry in this table fall back to the generic cube glyph drawn in `src/ui/provider-icons.tsx`. The generic cube is original artwork created for this project. Matching uses only the validated endpoint hostname; the user-entered service name never selects an icon. The DeepSeek and Ollama glyphs shown in the design preview originate from the same Simple Icons dataset.
