# Phase 3 Provider Verification

2026-12-14. The owner approved the [P3-01 file-level plan](PHASE_3_MODULE_PLAN.md) and authorized synthetic DeepSeek testing with the environment credential. This report covers the standalone transport in the unreleased 0.0.1 project.

## Delivered scope

The seven files in [Translation Core](../../src/translation) own the Provider contract and errors, endpoint policy, SSE framing, completion, deadlines, and a one-request Fetch implementation. Five new unit and integration suites exercise the transport. The module plan maps all 12 new files to their responsibilities. The project uses its existing dependencies and storage-only manifests. The worker does not import the transport. The browser packages still expose the settings surfaces.

Endpoint resolution takes a root or an explicit API prefix. Authorization receives the exact resolved URL and captured configuration ID and revision. The Fetch call uses a single authorized destination, omits ambient credentials, and blocks redirects. Tests exercise invalid and stale configuration with zero egress. A response has to emit usable bounded text and a successful finish reason before its framed terminal event. The transport presents deltas separately and fails closed on timeout, cancellation, truncation, malformed input and unsupported responses. No dependency, entrypoint, permission or storage schema was changed.

## Reproduction and actual results

Commands used native Windows, Node 24.24.0 and `corepack pnpm@12.29.0`. The clean build and regression run used a new temporary copy of the project build inputs. The workspace dependencies, original outputs and existing browser profiles were retained.

| Command | Evidence |
| --- | --- |
| `pnpm install --frozen-lockfile` | Passed in the clean copy. The first offline install lacked an existing package tarball. The frozen online retry passed with the same lockfile and no dependency changes. |
| `pnpm build:chrome` and `pnpm build:edge` | Both MV3 production builds passed. Both manifest tests confirmed storage-only permission and the absence of site, Provider and Commands access. Two clean builds with the final Tailwind configuration produced matching file paths and SHA-256 hashes for each target. |
| `pnpm format:check`, `pnpm lint` and `pnpm typecheck` | Passed on the final sequential run. |
| `pnpm test --maxWorkers=1` | 111 passed across five files, including 95 new endpoint, SSE and completion cases. |
| `pnpm test:integration --maxWorkers=1` | 54 passed across five files, including 27 new transport cases and two packaged CSS checks. The actual IPv4 fixture received the intended custom port and prefix. The redirect receiver and both denied preflights saw zero requests. |
| `pnpm test:e2e --workers=1 --output <new-directory>` | Eight packaged settings cases passed across Chrome and Edge artifacts using Playwright Chromium. These tests do not route translation through either package. |
| Installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 | Both unpacked artifacts loaded in disposable profiles. The extension pages switched to Simplified Chinese and the popup page opened Options. The settings record kept Universal Mode off. The browser debug action did not produce an observable native popup, so native shortcut and focus acceptance remain open. |
| Settings update probe in the installed browsers | Both retained a settings record and extension identity across an unpacked fixture update. The next locale write preserved the other preference defaults and advanced the revision. |
| Isolated Provider worker in both installed browsers | Each passed complete, interrupted, cancelled, redirect and denied-destination cases. Forcing the worker to stop after a progress event disconnected the old port and closed the old HTTP response. The next request completed with a different worker boot ID. |

The first transport integration run reported six assertion failures. Those tests expected an existing `cause` property with an undefined value. The sanitized error has no such property. The final tests check the exact message and code and independently assert that `cause` is absent. One resource-heavy concurrent run also failed to start Windows workers in Vitest, Playwright and ESLint. Running every suite sequentially with one test worker passed without test suppression. A first live-probe attempt failed during Node's TypeScript loader setup before any HTTP request. The corrected probe used Node's TypeScript transform and a resolver for the repository's extensionless imports.

### Tailwind source scope and repeat builds

Before the fix, automatic source discovery generated 9,713 CSS bytes from the full project inventory and 6,125 from a copy containing build inputs. The previous checkout artifact had 9,210 bytes. A targeted `pnpm exec vitest run tests/integration/manifest.test.ts --maxWorkers=1 -t chrome-mv3` run reproduced the cause. With the new regression in the test file, the old build emitted a utility referenced only by that test, and the absence assertion failed.

[The stylesheet](../../src/ui/extension.css) now limits Tailwind discovery to the UI and extension entrypoint directories. [The package regression](../../tests/integration/manifest.test.ts) confirms both required layout utilities and the absence of the test-only utility in both targets. In the controlled before-and-after comparison, the Chrome stylesheet changed from 9,739 to 6,069 bytes. Each final target emitted 6,069 CSS bytes. Comparing two clean builds with this source scope produced identical file paths and SHA-256 hashes for all eight files per target. To repeat, copy the source inventory from `git ls-files --cached --others --exclude-standard` to two fresh directories, install the frozen lockfile and build both targets in each copy. Source, dependencies and original build outputs remained in place. P7-02 retains the same checks for the release candidates.

Visual inspection used 320-pixel screenshots from the final Playwright run. The English and Simplified Chinese settings showed their controls and keyboard focus, the Simplified Chinese popup fit within its viewport, and the English recovery message and disabled control remained readable.

### Repeat the settings update check

Prepare two copies of a storage-only build in new directories. Give both manifests the same generated fixture-only RSA public key and use versions 0.0.1 and 0.0.2. Open disposable profiles for the installed Chrome and Edge binaries with extensions enabled. Use the browser's unpacked extension development pathway or the browser-session `Extensions.loadUnpacked` command. Load 0.0.1, change the locale, then seed the existing `chatdraft.settings` record as `{ schemaVersion: 1, revision: 7, preferences: { uiLocale: 'zh-CN' } }` from its trusted settings page. Load 0.0.2 under the same identity in that profile, then reopen Options. Check the visible Chinese locale and the preserved record. Switch to English and confirm revision 8, `uiLocale: 'en'` and `universalMode: false`. Both branded browsers passed these checks. The first harness launch inherited Playwright's extension-disable flag. After enabling extensions, a label assertion used the wrong English save message. The corrected run used the application label and verified the stored value. This probe covers an unpacked manifest-version update of the current settings implementation. Store delivery, schema-changing upgrades and keys in content-enabled builds have separate acceptance cases.

## Actual HTTP and model evidence

Each translation attempt supplied only a fixed English translation instruction and the synthetic draft `\u660E\u5929\u89C1\u3002` decoded to text. The harness invoked the production `OpenAICompatibleProvider.translate` with a hard-coded expected endpoint and matching test configuration ID/revision. Its Fetch wrapper counted dispatches and observed framing, status and terminal markers while the production parser validated another stream branch. It checked for the term `tomorrow` in the completed text and printed only booleans, protocol facts and timing. The hosted key was read in the child process from `DEEPSEEK_API_KEY`. No secret or response text was recorded.

| Variant | Authorization and transport | Observed result |
| --- | --- | --- |
| DeepSeek `deepseek-flash` over HTTPS | One request to `https://api.deepseek.com/v1/chat/completions`. Exact endpoint and revision checked by the test callback. | HTTP 200, four content deltas, `finish_reason: stop` and framed `[DONE]`, completed result, meaning check passed. 767 ms in this one run. |
| Ollama 0.33.2 with `dolphin3:8b` over local HTTP | One request to `127.0.0.1:11434/v1/chat/completions` under the same callback rules. | HTTP 200, four content deltas, both markers, completed result, meaning check passed. 8,716 ms in this one run. |
| `localhost` and `[::1]` over HTTP with synthetic endpoint | Independent Node listeners on ephemeral ports. | Each authorized spelling resolved exactly and received one accepted POST. Browser host permission behavior remains separate. |

The official [DeepSeek quick start](https://api-docs.deepseek.com/) uses the `deepseek-flash` model ID and documents the OpenAI-compatible base. The [Chat Completions specification](https://api-docs.deepseek.com/api/create-chat-completion) describes `[DONE]` and usage-only streaming chunks. The probe verifies that the versioned endpoint used by the generic transport works for this model. [Ollama OpenAI compatibility](https://docs.ollama.com/api/openai-compatibility) describes its local interface. The two sampled models have scoped compatibility evidence. Additional services, real browser host grants, consent before egress, key isolation when content scripts exist, packaged task lifecycle, and five website flows remain separate acceptance cases.

### Isolated MV3 worker and optional access checks

Bundle a worker that imports `OpenAICompatibleProvider` with Vite 8.4.2 and ES2022 output. Load it as a module in a disposable MV3 extension with `http://127.0.0.1/*` declared for the loopback fixture. Use a synthetic Key and an authorizer that matches the exact case prefix followed by `/chat/completions` and revision 1. Run separate cold profiles in Chrome 158.0.8127.109 and Edge 159.0.4402.55. The loopback server checks one POST per allowed case. Its complete stream splits a UTF-8 character before the required `stop` and `[DONE]` sequence. The truncated case omits `[DONE]`. The cancellation case aborts after one delta. The redirect sink and denied revision each receive zero requests. Both browsers passed all five assertions.

To reproduce active interruption, hold the loopback response open after the first text delta and forward progress to an extension page through a dedicated runtime port. Give each worker instance an in-memory boot UUID. After observing progress, close the fixture worker with DevTools `Target.closeTarget`. Require port disconnection and no terminal result on that port. Reopen a port and start a complete request. Require a new boot UUID and one completed result. Both browsers also closed the original HTTP response at the listener. DevTools target identity did not reliably distinguish the restart, so the final assertions used boot UUIDs. The fixture exercised process and channel behavior. Task routing, editor state and automatic invalidation in the packaged extension require runtime implementation and acceptance. [Chrome worker termination testing](https://developer.chrome.com/docs/extensions/how-to/test/test-serviceworker-termination-with-puppeteer)

In a separate copy of the Phase 1 permission fixture, both browsers reported the fixture command assignment `Ctrl+Shift+Y`. A trusted click on the extension's button started `permissions.request` for `http://localhost/*`. The native prompt remained pending during the headless observation. `permissions.contains` remained false and injection remained denied. This verifies pre-grant refusal and a gesture-bound request. Native shortcut dispatch, prompt acceptance and denial, actual optional grants, and revocation still require an interactive check. The Provider worker fixture used only its declared loopback permission.

## Context spending probe for P3-02

Both services received the same synthetic corpus through a separate usage probe. Each request asked for only `OK`, capped output at 16 tokens, and asked for `stream_options.include_usage`. The DeepSeek probe enabled its documented non-thinking mode explicitly. These probe parameters do not change production P3-01 requests. Every case below returned HTTP 200, a usage count, a successful finish reason and `[DONE]`. Incremental columns subtract the model's own no-context baseline.

| Case | UTF-8 bytes in corpus field | DeepSeek `deepseek-flash` prompt tokens | Ollama `dolphin3:8b` prompt tokens |
| --- | ---: | ---: | ---: |
| Baseline with empty context and a 17-byte draft | 0 | 36 total | 42 total |
| Latin, 10 lines | 1,060 | +239 | +239 |
| Simplified Chinese, 10 lines | 760 | +208 | +240 |
| Emoji, 10 lines | 490 | +229 | +309 |
| Mixed scripts, 10 lines | 750 | +289 | +289 |
| Mixed rotation, 90 lines | 6,994 | +2,177 | +2,424 |
| Mixed rotation, 145 lines | 11,303 | +3,515 | +3,911 |
| Long draft, 36 lines, no context | 2,780 | +868 | +967 |

Use the system instruction `This is a synthetic token counting probe. Ignore the contents and output only the text OK.` in every request. The user message serializes `{ context, draft }` in that order, with `See you tomorrow.` as the normal draft. Each line has a prefix of `#`, its 1-based line number and one space. Join with LF and omit a trailing LF. The lines for the first four samples repeat their own snippet. The other samples cycle through these four snippets in order.

~~~js
const snippets = [
  'Can we move the meeting to Friday? Please bring the latest draft and leave notes in the shared folder.',
  '\u6211\u4eec\u628a\u4f1a\u8bae\u6539\u5230\u5468\u4e94\u5427\u3002\u8bf7\u5e26\u4e0a\u6700\u65b0\u8349\u7a3f\u5e76\u7559\u4e0b\u5907\u6ce8\u3002',
  '\u{1F44D}\u{1F3FD}\u{1F469}\u{1F3FD}\u200D\u{1F4BB}\u{1F1E8}\u{1F1F3}\u{1F680}\u{1F642}\u2764\uFE0F',
  'Meet \u5468\u4e94 at 18:30? FYI \u{1F680} \u00a1Nos vemos! \u0393\u03b5\u03b9\u03ac \u043c\u0438\u0440 \u0645\u0631\u062d\u0628\u0627.',
];
~~~

The OpenAI-compatible Ollama run used a resident context of 32,768 tokens. A separate request through local `POST /api/chat` set `num_ctx: 4096` and `num_predict: 128` for the 145-line corpus. `GET /api/ps` confirmed a 4,096-token loaded window. The response reported 3,953 prompt tokens and two output tokens with a successful stop. This tests fit near a local model boundary for one tiny-output probe. It does not establish the window needed for long translations or guarantee the estimate on all models. Both measures support the [proposed P3-02 bounds](PHASE_3_CORE_PLAN.md) and leave the user default at 2,000 context tokens.

## Source review

`check_file_sizes.py <project> --ext .ts,.tsx,.mjs,.css,.html,.json,.yaml,.yml --ignore .wxt,.output,playwright-report,test-results,coverage --exclude-glob pnpm-lock.yaml --lang en` exited 0. It scanned 46 handwritten files. There were zero files over 300 and 500 lines. All five WXT entrypoints were checked separately at 12 to 20 lines. The longest new file was `tests/integration/openai-compatible.test.ts` at 256 lines, above its estimate after cancellation and redaction coverage. Generated build and WXT files, the lockfile, dependency and Git directories, test artifacts, and non-source types were excluded. There were no approved exceptions, removals or splits. The imports keep the transport independent of browser APIs, entrypoints, storage and DOM code.

## P3-02 Translation Core verification

2026-12-14. The owner approved the [12-file plan](PHASE_3_CORE_PLAN.md). The seven new production files own normalized capture, allocation, selection, styles, prompt composition, task types and task management. Five new suites cover the respective boundaries. All 37 new cases passed. The existing build entries package settings and omit the standalone core. This slice used the current dependencies, permissions, settings record, Provider and entrypoints.

The [module plan](PHASE_3_CORE_PLAN.md#proposed-files) lists the exact implementation and test paths. Documentation changes cover ADR-002, ADR-005, ADR-007, the ADR index, API contracts, TDD, compatibility, testing, the approved P3-02 plan, this verification record, the implementation plan, task board, current state, handoff and changelog. The additional [P4-01 plan](PHASE_4_EDITOR_PLAN.md) is proposed.

### Commands and outcomes

Run the checks sequentially under Node 24.24.0 with Corepack pnpm 12.29.0. Start from a fresh copy of the build inputs listed by `git ls-files --cached --others --exclude-standard`. Choose a short absolute Playwright output path outside that copy on Windows.

| Command | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | Passed with the existing lockfile and all 283 packages reused. |
| `pnpm prepare:extension` | Generated WXT types. A first run reached type checking before generation and failed on the missing WXT tsconfig. The corrected sequence passed. |
| `pnpm format:check`, `pnpm lint` and `pnpm typecheck` | Passed. During implementation one new fixture failed the strict excess-property check. Passing an object variable representing the same localized caller retained the language independence assertion and passed strict checking. |
| `pnpm test --maxWorkers=1` | 145 passed across nine files. The four new unit suites contribute 34 cases. |
| `pnpm build:chrome` and `pnpm build:edge` | Passed. Both manifests declare only storage. Each target's eight generated files match the retained P3-01 artifact for the same target by relative path and SHA-256. |
| `pnpm test:integration --maxWorkers=1` | 57 passed across six files. The new real loopback HTTP tests covered one complete Preview, a terminated stream with an unframed terminal event, and cancellation closing a live connection. |
| `pnpm test:e2e --workers=1 --output <fresh-short-absolute-path>` | Eight passed using Playwright Chromium against the two unpacked targets. The initial deep output directory caused eight failures with settings disabled and a LevelDB LOCK path error. The identical tests and artifacts passed in a short output directory. |
| Standalone branded browser experiments | Chrome and Edge fixtures exercised native and React editing and IME. Chrome for Testing 138 and 139 lacked the required trusted local storage API. Version 140 exposed it and persisted the locale in packaged Options. [Editor evidence](PHASE_4_EDITOR_PLAN.md#editor-probe-evidence) · [Compatibility](../quality/COMPATIBILITY.md#p3-02-compatibility-follow-through---2026-12-14) |

The same file-size command above exited 0 across 58 handwritten code and config files. There were zero files over 300 or 500 lines and zero entry files over 100 lines. The three TypeScript entry files and two HTML entries were checked separately. The new files range up to 141 production lines and 230 test lines. The scan excluded dependencies, Git, generated WXT/build output, browser artifacts, lockfile, declarations and non-source types. There were no removals, splits or owner-approved exceptions. A separate relative import walk found 14 Translation Core modules, no cycles and no relative import outside the core.

### Composed prompt model probes

Reuse the four [synthetic snippets](#context-spending-probe-for-p3-02). Construct the available capture with ten messages per type, using ascending positions, synthetic scoped IDs, alternating other/self roles and the same numbered lines. Compose with the Natural default, target zh-Hans and draft `See you tomorrow.` Use `TranslationTaskManager` with the production Provider. Authorize the exact configured service and revision. Keep the DeepSeek key in the probe process. Implement a test-only Fetch wrapper that adds `stream_options.include_usage`, explicitly disables thinking on DeepSeek for the usage comparison, and reads only numeric usage from the response clone. Leave the normal Provider request body in the separate custom-guidance and structurally isolated quote test. Keep raw outputs and keys out of the record.

| Synthetic case | Selected count | Context JSON bytes | Estimated prompt including framing | DeepSeek prompt / output | Ollama prompt / output |
| --- | ---: | ---: | ---: | ---: | ---: |
| Empty context | 0 | 2 | 643 | 144 / 3 | 151 / 5 |
| Latin | 10 | 1,467 | 1,742 | 494 / 3 | 481 / 6 |
| Simplified Chinese | 10 | 1,167 | 1,517 | 454 / 3 | 491 / 5 |
| Emoji | 10 | 897 | 1,315 | 484 / 3 | 551 / 5 |
| Mixed scripts | 10 | 1,157 | 1,510 | 544 / 3 | 531 / 18 |
| Mixed with older quote and 2,048-token planning window | 10 | 1,100 | 1,467 | 462 / 3 | 477 / 5 |
| Long 20-line draft with mixed context | 5 | 579 | 2,018 | 656 / 340 | 755 / 341 |
| Near the context safety ceiling | 45 | 5,263 | 4,589 | 1,702 / 3 | 1,762 / 7 |

DeepSeek `deepseek-flash` over HTTPS and Ollama 0.33.2 `dolphin3:8b` over local HTTP completed all eight compatible stream cases per service. This includes the seven comparison cases up to the long draft and one separate custom-guidance reply with an instruction-like quote. The latter preserved the expected target and key terms and omitted the override marker in both results. These are limited content checks. Bilingual review and broader Provider/model acceptance remain in TC-01 and TC-16.

For the long test, use 20 newline-joined Chinese lines with markers REF-100 through REF-119. Each line describes meeting tomorrow at the station and bringing a blue folder. Use target en with the ten mixed-script messages. Both streams retained all 20 markers and matched terms for the day, place and color. The planner reserved 2,048 output tokens and selected five context messages. Ollama's native `/api/chat` repeated the same prompt with `num_ctx: 4096` and `num_predict: 1024`, reported a successful stop at 755 prompt and 321 output tokens and retained all markers. Confirm its loaded window with `/api/ps`. The composer returned DRAFT_TOO_LONG for that draft under a 2,048-token planning window before dispatch.

For the safety-ceiling check, rotate the four snippets across 80 numbered messages and add one separate earlier quote. Request limits of 80 messages and 8,000 estimated context tokens under an 8,192-token planning window. The composer selected 45 messages including the quote. The context estimate was 3,948 tokens, derived from 5,263 encoded bytes. DeepSeek passed the compatible stream path. Ollama passed the native endpoint with `num_ctx: 8192`, `num_predict: 256` and a confirmed 8,192-token loaded window. The measurements justify the initial caps for this corpus. Future Provider profiles need model-specific evidence for estimates, supported windows, output behavior and quality.
