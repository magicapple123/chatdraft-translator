# Phase 1 Validation

2026-12-14. This record covers the bounded Phase 1 probes for P1-01 through P1-05 and P1-07. A **fixture observation** comes from an isolated synthetic browser or endpoint. A **local live observation** comes from a running compatible model server. A **route observation** stops before authentication. **Pending** means the device, product artifact or authorized test input required for acceptance has yet to be verified. The project has no application source, installed project dependencies, product build, or runnable product tests.

## Environment and evidence

| Surface | Observed setup |
| --- | --- |
| Browser fixtures | Installed Chrome 158.0.8127.109 and Microsoft Edge 159.0.4402.55 on Windows. Separate disposable profiles. Unpacked MV3 probe extension with a worker, an action without a popup, fixture-only scripting/storage capabilities and local test origins. The fixture launched through DevTools automation. |
| Model and transport | Synthetic local HTTP/SSE endpoints on ephemeral ports. Isolated Ollama 0.33.2 running SmolLM2 135M (`smollm2:135m`) with synthetic inputs. |
| Dependency resolution | Node.js 24.17.0 and explicit pnpm 12.29.0 via Corepack 0.35.0. The unqualified local `pnpm --version` reported 12.21.0. Resolve again in a fresh directory when reproducing. |
| Evidence retained | The scratch probe worker and manifest, temporary lockfile and local model traces provided corroborating evidence. The original automation driver, sanitized per-run output and exact corpus strings are outside the repository. The procedure below reconstructs the checks. The measurements remain one-run evidence. |

## Browser access, editor and worker

| Check | Chrome 158 | Edge 159 | Acceptance boundary |
| --- | --- | --- | --- |
| P1-01/P1-07 temporary access | Injection denied before a DevTools-triggered toolbar action and allowed afterward. A focused native textarea was found. | Same fixture outcome. | Native Commands dispatch, popup focus retention and per-invocation document binding remain pending. |
| P1-01/P1-07 frames and navigation | Main and same-origin frames reached. The ungranted cross-origin frame was omitted. `pushState` retained temporary access, and cross-origin navigation removed it. | Same fixture outcome. | Test permission denial, revoke, dynamic registration, tab closure and reacquisition with the actual runtime. |
| P1-01/P1-07 refusal | Browser settings injection failed. Optional permission request without a user gesture was denied. | Same fixture outcome. | An attempted gestureless request tests the API boundary. User denial, acceptance and revocation of the separate grants still need interactive tests. |
| P1-07 native editor | Replacement and restoration on the same focused textarea preserved focus and generated zero form submissions. A separate attempt lost focus and was ineligible. | Focus, replacement, restoration and no submission observed. | Controlled contenteditable, IME, sensitivity filtering, post-write re-render, and changes during work require fixtures and real acceptance. |
| P1-04 storage access | A synthetic key was readable by isolated-world content before `TRUSTED_CONTEXTS`. After the change the content read was blocked and the worker could still read. | Same two observations. | Use a synthetic marker during actual update, access-init failure, existing script and concurrent-write tests. Scoped local storage has no encrypted-vault guarantee. |
| P1-01/P1-04 worker idle and wake | Worker stopped when idle with inspection detached. The next wake had a new boot marker, retained the setting and denied the content read. | Worker stopped when idle. Separate extension reload showed the protected worker read and content denial. The idle-wake trial did not establish a new boot or trusted read. | Edge idle wake, restart during an active request, lost channel handling, write uncertainty, migration, downgrade and revision races remain pending. |

### Repeat the browser checks

1. Use clean throwaway Chrome and Edge profiles and load an unpacked MV3 fixture. Register an empty toolbar action, a probe command and a worker that records a volatile boot ID plus a harmless marker in extension-local storage. Declare `activeTab`, `scripting` and `storage`. For the access check use HTTP test origins outside any declared permanent host pattern.
2. Serve a page with a focused `textarea` in a form with a submit counter, a same-origin frame, and a cross-origin frame. From the extension worker call `chrome.scripting.executeScript` and record denial before calling the browser DevTools action trigger. Repeat after the trigger and compare the returned frames and focused element. Use a same-origin history-state transition and cross-origin navigation separately. Attempt a separate injection on the browser settings page. Try an otherwise declared optional host request outside a user gesture.
3. With an eligible focused textarea, capture the value, use the native value setter and normal input notification, and restore the captured value via the same path. Compare text, focus and submit count. Repeat with displaced focus and refuse the write.
4. In an isolated-world script test the synthetic local marker before and after setting `chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })` from the worker. Compare with a worker read. Detach the worker inspector, observe idle termination, wake the extension and attach to the new worker only then. Require a changed boot ID and retained marker plus a fresh blocked script read. Log reload and natural wake separately.

[Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [StorageArea access levels](https://developer.chrome.com/docs/extensions/reference/api/storage/StorageArea#method-setAccessLevel) · [Service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle) · [DevTools Extensions domain](https://chromedevtools.github.io/devtools-protocol/tot/Extensions/) · [Edge sideloading](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)

## Provider and context measurements

| Probe | Observed result | Remaining work |
| --- | --- | --- |
| P1-03 loopback and redirects | Both browser workers reached configured-port synthetic endpoints on `127.0.0.1` and `[::1]`. IPv6 succeeded after exempting numeric loopback from the fixture's resolver block. Both blocked redirect follow-through. | The fixture used declared test host access. Test actual optional runtime grants, `localhost`, revocation, wrong port/path, deceptive and remote/LAN HTTP rejection, and first-transfer disclosure on the product path. |
| P1-03 response completion | Both fixtures decoded a UTF-8 character split across reads. An intentionally truncated stream contained a `finish_reason: stop` chunk before EOF and no `[DONE]`. The local Ollama compatible stream returned text, `stop` and `[DONE]`. | Require verified terminal evidence and validated complete output in the MVP dialect. Hosted primary and independent compatible services, unsupported parameters, non-SSE behavior, empty/error responses, timeouts and true interruptions need integration tests. |
| P1-03 context cost | The model's prompt counts were 31 baseline, 131 Latin, 285 Chinese, 257 emoji and 326 mixed-script. Incremental estimates were 100, 254, 226 and 295 tokens respectively in this one template/model run. | Use configurable **2,000** as the frozen context default. Derive a separate hard limit after multi-model long-draft, output-reserve and estimation-error evidence. These short fixtures do not define throughput, quality or the model-independent ceiling. |

### Repeat the transport and token checks

1. Bind synthetic IPv4 and IPv6 endpoints to loopback only. Serve one Chat Completions-style SSE stream with an actual multibyte code point broken across two byte writes and a valid terminal event. Serve a second stream that emits text and `stop` then closes without `[DONE]`. Add a redirect to an instrumented sink. Fetch from the test worker with `redirect: 'error'` and verify zero redirected requests. Record each actual URL variant, port and host permission mechanism separately. Permit the loopback fixtures through the test profile resolver if the profile blocks other traffic.
2. Start an isolated Ollama instance bound to numeric loopback at a chosen port with `smollm2:135m` available. Send a synthetic `POST /v1/chat/completions` request with the model, a minimal messages list and `stream: true`. Inspect the content chunks, finish reason and terminal event independently. Verify installation, version, model tag, context setting and request metadata without logging account credentials or real messages.
3. Hold the system instructions, draft, serialization and response limit fixed. Run a baseline request with no extra context. Repeat with four documented synthetic corpora for Latin, Chinese, emoji and mixed-script content. Compare model prompt token counts against the baseline. Record the exact new inputs, model/window settings and count source in the next run. Repeat on representative long inputs and another model before choosing a hard limit.

Use a consented HTTPS test endpoint, a known supported model and an authorized test credential through a trusted input or secret store before hosted verification. The already approved Q-02 local HTTP boundary still applies. [Ollama API compatibility](https://docs.ollama.com/api/openai-compatibility) · [Provider ADR](../architecture/ADR/0004-provider-and-streaming.md) · [Context ADR](../architecture/ADR/0005-context-and-token-budget.md)

## Dedicated site routes

| Launch site | Unauthenticated route observation | Dedicated editor validation |
| --- | --- | --- |
| Discord | Public route reachable. | Pending channel/DM/thread, reply, controlled editor and virtual-history checks. |
| Telegram Web | Web A and Web K public routes reachable. | Pending authenticated variant, group/DM, reply, rerender and virtual-history checks. |
| Reddit | `chat.reddit.com` redirected to `www.reddit.com/chat/`. | Pending private chat route/container, competing editor and restored state checks. |
| X | Direct-message entry redirected to sign-in. | Pending private messaging/Chat routes, split composer or reused editor and safe drafts. |
| WhatsApp Web | The unauthenticated HTTP probe returned 400. | Pending interactive browser entry, group/chat switching, reply and rich editor checks. |

Repeat anonymous checks with a credential-free HTTP GET and record redirects and status. Test authenticated composers and chat transitions in consented sessions using synthetic conversations and the [compatibility protocol](../quality/COMPATIBILITY.md). HTTP reachability says nothing about focused editors, quote extraction, IME, host state, continued typing or Undo.

## Toolchain and locale evidence

The exact direct-dependency candidate list is in the [Phase 2 proposal](PHASE_2_MODULE_PLAN.md). The registry peer range for typescript-eslint 8.75.0 requires TypeScript `>=4.8.4 <6.1.0`. TypeScript 6.0.3 resolved with the candidate graph. The observed TypeScript 7.0.2 release falls outside that range.

Populate a new scratch `package.json` with those exact npm pins, `"private": true`, `"packageManager": "pnpm@12.29.0"` and Node `>=24.17.0 <25`. Run the following in a shell where Node and Corepack are available.

```powershell
node --version
corepack pnpm@12.29.0 --version
corepack pnpm@12.29.0 --dir <scratch> install --lockfile-only --ignore-scripts --strict-peer-dependencies --reporter=append-only
```

The strict scratch command exited 0 and produced a lockfile without `node_modules`. The retained candidate lockfile SHA-256 is `3C6F65B1414D27244E290D4149EC03293D25942C951E41DFFDF3C14B43E55D54`. A later resolution can differ when transitive packages move. No project lock has been adopted.

The Phase 2 proposal selects Node.js 24.24.0 for the next verification run. The results and lock fingerprint above come from the historical 24.17.0 run. [Node.js 24.24.0](https://nodejs.org/en/blog/release/v24.24.0)

A Node smoke verified English catalog fallback and English/zh-CN support with Intl primitives. To repeat, resolve a key omitted from a zh-CN sample catalog through the English catalog and inspect `Intl.NumberFormat.supportedLocalesOf(['en', 'zh-CN'])` and `Intl.PluralRules.supportedLocalesOf(['en', 'zh-CN'])`. Built React surfaces, locale propagation, bundle review and the browser support floor still need validation. Chrome's storage API and Tailwind's documented CSS minimum provide preliminary version inputs. [Chrome storage](https://developer.chrome.com/docs/extensions/reference/api/storage/StorageArea) · [Tailwind compatibility](https://tailwindcss.com/docs/compatibility)

## Decision and release constraints

- Keep P1-01, P1-02, P1-03, P1-04, P1-05 and P1-07 open for the recorded gaps. Link further evidence through the [task board](TASK_BOARD.md), [compatibility matrix](../quality/COMPATIBILITY.md) and existing ADRs.
- Submit the bounded storage-only scaffold to P1-06 review. A Phase 2 approval covers the named infrastructure work. Start Provider transport and site/generic dispatch only after their own evidence and implementation gates.
- Treat complete-stream proof, protected local state and exact composer ownership as launch gates. The project has no established browser floor or verified site support at this checkpoint.
