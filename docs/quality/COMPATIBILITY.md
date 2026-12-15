# Compatibility Matrix

This is an append-only compatibility record. The current candidate covers Discord server channels and Instagram direct messages (including opt-in conversation context), plus opt-in Universal Mode. Plain single-line draft translation passed in signed-in Chrome 158 and Edge 159 sessions; the latest synthetic installed-browser acceptance is recorded at the end. Discord direct messages/threads and the dedicated Telegram Web, Reddit, X and WhatsApp Web integrations are deferred.

## Recommended browser floor · 2026-12-15

The documented minimum for this candidate is **Chrome 140** and **Microsoft Edge 140**. Chrome for Testing 138 and 139 failed the extension's required trusted local-storage setup. Chrome for Testing 140.0.7339.207 and Microsoft Edge 140.0.3485.94 ran the final MV3 packages in isolated Windows profiles. Both verified the Settings page at 360 px, default-off Universal Mode, English initialization, a user-selected Simplified Chinese locale, and persistence after browser restart. Native Discord acceptance uses the separately listed installed browsers. The production manifests keep their existing permissions and omit a browser-version install restriction for this local candidate.

The extension also uses Manifest V3 service workers, `scripting.executeScript` with an isolated world, document-bound messaging and optional host permissions. Chrome's API documentation lists the relevant API support in earlier releases, but the project's trusted-storage behavior is the observed limiting factor for this build. [Chrome storage access levels](https://developer.chrome.com/docs/extensions/reference/api/storage) · [Chrome scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting) · [Chrome Manifest V3](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3) · [Edge extension porting](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/port-chrome-extension)

## Website evidence

| Website | Representative fixture and live variance to probe | Synthetic | Chrome | Edge |
| --- | --- | --- | --- | --- |
| Discord server channels | `discord.com` active channel editor, owned reply reference, mounted messages and channel changes. | The final 34 branded context cases, packaged Preview, replacement and Undo fixtures passed. | Signed-in Chrome 158 passed DeepSeek Instant Replace, Preview confirmation, Cancel and Undo using synthetic drafts. | Signed-in Edge 159 passed DeepSeek translation, Preview, Cancel, Undo, continued editing and Windows IME. Loopback checks verified successful quote recognition, zero quotes after reply cancellation and reload, and draft preservation after stream interruption and authentication failure. [Live evidence](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#chrome-authenticated-channel-and-edge-reply-recognition--2026-12-15) |
| Discord direct messages and threads | Private conversation, thread panel, reply references and route changes. | Deferred by owner | Deferred | Deferred |
| Telegram Web | `web.telegram.org`: Web A and Web K, group/direct conversation, routed reply, multiline text, virtual scroll and conversation changes. | Deferred by owner | Deferred | Deferred |
| Reddit | Current Chat origins, conversation drawer and context. Compare chat against post and comment composers. | Deferred by owner | Deferred | Deferred |
| X | Direct-message composer, split panes or modal interaction, conversation changes and nested frames. | Deferred by owner | Deferred | Deferred |
| WhatsApp Web | Main chat composer, replies, rich text, virtual history, chat changes and IME. | Deferred by owner | Deferred | Deferred |

For each approved surface use a consented test account and a synthetic conversation. Capture exact site variant, browser version, signed/unpacked artifact, and commit. Record whether the editor is native, framework-controlled, inside a shadow root, same-origin frame or cross-origin frame. Verify active input, container ownership, available transcript and reply, empty and long multiline input, emoji and mixed script, explicit trigger, editable write and Undo, preview, Cancel, Retry, simulated network interruption, full result only, input change during request, caret/IME, navigation and editor destruction. Compare nearby inputs and conversations for isolation, then verify no part of the flow sends a message. Use real host behavior for persistence after controlled re-renders and continued typing. Record unsupported surfaces and observed absence of optional quote facilities.

## Browser and build evidence

| Behavior | Playwright extension harness | Chrome branded | Edge branded |
| --- | --- | --- | --- |
| Load rebuilt MV3 package, wake worker and open Options | Not run | Chrome 158.0.8127.109 loaded current package and opened Options in an isolated profile. | Edge 159.0.4402.55 loaded current package and opened Options in an isolated profile. |
| Commands, browser shortcut UI, denied/revoked access and local Key isolation | Not run | Not run | Not run |
| Slow fetch, disconnect, worker suspend/restart, navigation and extension upgrade | Not run | Not run | Not run |
| CSS/React UI, two locales and compact layout | The 216-case packaged suite passed. | Chrome 158.0.8127.109 passed isolated Options language switching, persistence and 360 px overflow checks. Full accessibility, keyboard, zoom and site checks remain open. | Edge 159.0.4402.55 passed isolated Options language switching, persistence and 360 px overflow checks. Full accessibility, keyboard, zoom and site checks remain open. |

## Current Edge settings investigation · 2026-12-14

The default `.output/chrome-mv3` and `.output/edge-mv3` directories contained old Phase 2 builds. They were rebuilt from current source with Node.js 24.24.0 and pnpm 12.29.0. The rebuilt packages opened Options in isolated Chrome 158.0.8127.109 and Edge 159.0.4402.55 profiles, saved the interface language, persisted it after reload, and produced no page errors. At 360 px neither page overflowed horizontally. These settings checks do not verify the Discord site permission or a live translation. See the [full pre-release record](../development/PRE_RELEASE_VERIFICATION.md).

The toolbar popup was also reproduced at a 126 px initial viewport. Its body shrank to 126 px, wrapping the title, language label and button. The 320 px fix now passes the TC-22 regression in both package targets.

Use a Playwright-supported persistent Chromium profile for deterministic side-loading. Test branded Chrome and Edge separately with the actual package and fresh profiles. Confirm the oldest proposed common floor and current stable releases, and add a recent previous supported version where practical. Choose the floor from the latest required extension API version, runtime semantics, generated JS/CSS and tested channels. Tailwind v4's documented Chromium CSS feature floor is an input. Candidate API probes include local storage access restrictions and MV3 worker and message behavior. Set and validate minimum-version metadata only after testing, including Edge's handling of emitted manifest keys. Keep automated and manual evidence visible and distinct. [Playwright extensions](https://playwright.dev/docs/chrome-extensions) · [Edge porting notes](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/port-chrome-extension) · [Tailwind CSS compatibility](https://tailwindcss.com/docs/compatibility) · [MV3 lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)

## Additional launch validation · 2026-12-14

The dedicated Reddit and X scope is now private conversation composers. Include generic public text editors only in the Universal Mode validation. Platform documentation supports testing `activeTab` with `scripting`; installed browser results remain **Not run**. [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [Microsoft Edge porting](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/port-chrome-extension)

| Behavior | Playwright fixture | Chrome branded | Edge branded |
| --- | --- | --- | --- |
| Explicit command or toolbar action on a fresh page with Universal Mode enabled, settings off and turn-off race | Not run | Not run | Not run |
| Regular text, textarea, controlled or editable-rich fixture, same-origin frame, inaccessible frame, restricted browser page, focus and sensitive-field screening | Not run | Not run | Not run |
| Explicit local HTTP Provider grant, verified endpoint/port, IPv4 and IPv6 availability, remote/LAN HTTP refusal, disclosure before transfer | Not run | Not run | Not run |

Use P1-07 for the access and editor probe and P1-03 for live or synthetic endpoint compatibility. Public documentation, a Node URL parser example and the actual extension behavior are separate evidence.

## Phase 1 observed fixture and route evidence - 2026-12-14

| Check | Chrome 158.0.8127.109 | Edge 159.0.4402.55 | Production or live work remaining |
| --- | --- | --- | --- |
| DevTools toolbar action, frames and native editor | Temporary grant, main and same-origin frames, cross-origin refusal, focused replacement/restoration and zero fixture submissions. One other attempt lost focus. | Same grant and frame boundaries, focused replacement/restoration and zero fixture submissions. | Native Commands, popup focus, generic sensitivity and disable handling, controlled editors, IME and dedicated adapter behavior. |
| Trusted storage and worker | Synthetic content read blocked. Natural idle wake showed a changed boot marker and a retained protected setting. | Synthetic content read blocked. Idle stop and separate reload were observed. Natural idle wake remains pending. | Packaged phase, runtime recovery, revision races and restart during active work. |
| Local transport | Numeric IPv4/IPv6 with explicit ports, split UTF-8 and blocked redirects in fixtures. | Same fixture observations. | Optional Provider grants, exact egress, first-transfer disclosure and hosted protocol behavior. |
| Packaged application and Playwright | Pending. | Pending. | P2-01/P2-02 produce the first artifact and automated smoke evidence. Minimum version remains undetermined. |

Anonymous checks reached Discord and Telegram Web A/K. Reddit Chat redirected to `www.reddit.com/chat/`, X messaging led to sign-in, and WhatsApp Web returned HTTP 400. Authenticated checks remain open for all five sites. The fixture details and repeat procedures are in the [Phase 1 validation record](../development/PHASE_1_VALIDATION.md).

## Phase 2 packaged settings evidence - 2026-12-14

| Check | Playwright Chromium 160.0.8195.19 | Chrome 158.0.8127.109 | Microsoft Edge 159.0.4402.55 |
| --- | --- | --- | --- |
| Unpacked package | Both MV3 artifacts passed. | Chrome build loaded. | Edge build loaded. |
| Popup document, Options and locale | Both artifacts verified English default, live change, persistence and localized narrow layouts. | Popup document opened Options. Both pages updated. | Popup document opened Options. Both pages updated. |
| Settings and worker lifecycle | Browser restart, future record preservation and explicit recovery after disconnect passed. | Natural idle stop and new worker read passed. | Natural idle stop and new worker read passed. |

Chrome for Testing 113.0.5672.0 failed closed because it lacked the trusted local storage method. Chrome for Testing 140.0.7339.207 loaded and switched locale. These are isolated Chromium observations. The shared branded browser floor, actual toolbar focus, site integration and Provider access remain open. [Phase 2 verification](../development/PHASE_2_VERIFICATION.md)

## P3-01 standalone Provider evidence - 2026-12-14

The transport completed one synthetic translation each on DeepSeek `deepseek-flash` (HTTPS) and Ollama 0.33.2 `dolphin3:8b` (HTTP over numeric IPv4 loopback). Local Node fixtures also reached `localhost` and IPv6 loopback at explicit ports under the same endpoint validation. The Chrome and Edge packages passed setting smoke checks. Provider calls used a standalone Node harness. The browser Provider host grants, disclosure flow, active request handling, native shortcut focus and five authenticated editors retain their separate acceptance checks. [Provider verification](../development/PHASE_3_VERIFICATION.md)

Chrome 158.0.8127.109 and Edge 159.0.4402.55 each preserved the settings record across a disposable same-ID unpacked update from version 0.0.1 to fixture version 0.0.2. The next settings write advanced the revision and added the default-off Universal Mode preference. Store delivery and upgrades that change the schema remain untested. [Update procedure](../development/PHASE_3_VERIFICATION.md#repeat-the-settings-update-check)

An isolated MV3 Provider fixture in both installed browsers passed complete, truncated, cancelled, redirect and denied-destination cases. Forced worker termination disconnected its port and closed the active response. A fresh worker successfully handled a separate request. An optional localhost request started on a trusted click in both browsers and remained pending, with injection denied. Native acceptance, denial and revoke events remain unverified. [Worker and access evidence](../development/PHASE_3_VERIFICATION.md#isolated-mv3-worker-and-optional-access-checks)

## P3-02 compatibility follow-through - 2026-12-14

The unchanged Chrome MV3 package was loaded in a disposable Windows profile for each Chrome for Testing binary. These observations cover the current settings artifact and refine the browser floor investigation for P1-05.

| Chrome for Testing | Trusted local storage method | Packaged Options |
| --- | --- | --- |
| 138.0.7204.183 | Unavailable | English with disabled editing and recovery. |
| 139.0.7258.154 | Unavailable | English with disabled editing and recovery. |
| 140.0.7339.207 | Available | English on first open, Simplified Chinese saved and restored on reload, narrow layout passed at 320 pixels. |

Use 140 as the next settings compatibility candidate. Determine the final minimum Chrome and Edge versions with the integrated runtime, grants, site flows, locale and CSS. Repeat with the matching branded targets where obtainable. The installed Chrome and Edge synthetic editor results support the native textarea write strategy and identify plaintext multiline handling as a risk. Five authenticated site matrices, production Commands and the real permission/disclosure flow retain their separate acceptance cases. [Editor probe](../development/PHASE_4_EDITOR_PLAN.md#editor-probe-evidence)

## P4-01 browser fixture results - 2026-12-14

| Check | Chrome 158.0.8127.109 | Edge 159.0.4402.55 |
| --- | --- | --- |
| Editor fixtures | 19 passed, including React state after render, guarded Undo, IME events and plaintext logical newline/caret round trip. | Same 19 passed. |
| Browser-managed host access | Withholding and removal blocked new injection. A site grant restored it. Permission event order matched. | Same results for the synthetic loopback origin. |

The plaintext compatibility result is limited to the proven standalone text-node shape and terminal caret break. Rich structures, wrapped editor hosts, native optional permission prompts, native Commands and the five dedicated live sites remain open. [P4-01 protocols](../development/PHASE_4_EDITOR_PLAN.md#implementation-and-verification)

## P4-02 and P4-03 browser fixtures · 2026-12-14

| Check | Chrome 158.0.8127.109 | Edge 159.0.4402.55 |
| --- | --- | --- |
| Proven conversation boundary | 12 cases passed. Verified in-transcript text and quote, lost ownership, and bounded capture. | 12 passed. |
| Local Universal Mode | 13 cases passed. Includes text/search, textarea, qualified plaintext, React input, sensitive-field refusal and invalidation. | 13 passed. |
| Existing editor regressions | 19 passed after sharing the native writer. | 19 passed. |
| Isolated headless popup | Temporary access reached frame 0 and a second injection targeted the identical document ID. Both tab and popup reported focus. | Same observed behavior. |

Supported generic shapes in the fixture used light DOM. Real keyboard dispatch, desktop popup focus, native grant acceptance and denial, production egress and the five authenticated site matrices remain pending. [Scoped evidence](../development/PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## P4-04 isolated extension runtime · 2026-12-14

| Check | Chrome 158.0.8127.109 | Edge 159.0.4402.55 |
| --- | --- | --- |
| Installed browser fixture | 11 passed, including exact sender context and blocked content access to protected storage. | 11 passed. |
| End-to-end Provider and editor | Held and complete SSE, Preview, exact edit, one-use Undo, and zero automatic submission. | Same outcomes. |
| Worker loss | Forced stop disconnected the ports and closed the pending HTTP response. A new boot and fresh invitation completed. | Same outcomes. |

The harness used DevTools to load a disposable test-only extension with predeclared loopback access. Production browser shortcuts, toolbar focus, optional consent, real disclosure, production credential timing and live site checks remain open. [P4-04 evidence](../development/PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

## Packaged Universal Mode

| Behavior | Chrome 158.0.8127.109 | Microsoft Edge 159.0.4402.55 |
| --- | --- | --- |
| Temporary source access and native shortcuts | Passed on a fresh focused top-level `textarea` with the native Translate and Undo shortcuts. First press sent zero requests. Verified Preview confirmation and original restoration. | Same outcomes. |
| Native Provider permission and invalidation | Options granted the exact configured loopback setup. Grant removal and a settings endpoint edit each interrupted an active stream and blocked unconfirmed egress. | Same outcomes. |
| Natural worker idle and wake | A new worker target appeared on the next native command after natural idle stop. The refocused request completed and Undo restored the draft. | Same outcomes. |
| Windows Microsoft Pinyin | Real initial composition produced no request. Recovery succeeded after reload. Same-document completion and recovery remain open. | Same outcomes. |
| Automation with the matching build target | Four package cases passed in Playwright-managed Chromium using a disposable command driver. | Four cases passed with the Edge build target in the same Chromium driver. |

These runs use synthetic loopback hosts and drafts. Chrome for Testing 140.0.7339.207 saved the configuration through Options, but the driver could not verify its native permission prompt and translate route. Keep 140 as a candidate browser floor. Additional editor and frame compatibility, real Provider behavior in the integrated extension, and all dedicated authenticated sites have separate evidence requirements. [Run details](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)

## Windows desktop acceptance

On December 14, 2026, Chrome 158.0.8127.109 and Edge 159.0.4402.55 both passed same-editor Microsoft Pinyin recovery. A native Windows composition was active during the first shortcut and produced zero requests. Selecting a real candidate and using the approved refocus and explicit retry sent one committed draft in the same page. Preview confirmation and Undo worked. The Pinyin path reported an untrusted composition-end event followed by a trusted non-composing key release.

The rebuilt packages show the correct message for an empty draft, with zero network or form submission attempts. Both builds also pass the packaged whitespace-only regression. The common minimum browser version, popup focus, embedded frame support and the five authenticated site matrices keep their separate acceptance gates. [Desktop acceptance](../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#desktop-acceptance-and-empty-draft-feedback)

## Desktop follow-up evidence

December 14, 2026. Chrome 158.0.8127.109 and Microsoft Edge 159.0.4402.55 passed active packaged worker interruption and recovery and actual extension-menu access. Same-origin frame injection capability was observed after that native gesture. The ungranted adjacent origin remained outside the probe. Packaged synthetic-draft tests passed DeepSeek HTTPS and an isolated extension-origin-authorized Ollama HTTP service. Chrome's same-ID test retained its settings but a v2 to v3 write was not verified. Candidate 140 still requires native permission confirmation. [Desktop follow-up](../development/PHASE_7_DESKTOP_VERIFICATION.md)

## Setup, overlay and toolbar verification

December 14, 2026. Installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 displayed the transparent icon pinned in the native toolbar. Both reflected browser shortcut reassignment and removal after Options reactivation. Options passed English and Simplified Chinese at 200% native browser zoom. The synthetic top-level Preview passed the docked-editor geometry and native zoom checks in both browsers. Chrome for Testing 140 left native permission and the integrated route unverified again. The shared browser floor and authenticated sites remain separate. [Evidence](../development/PHASE_6_SETUP_AND_OVERLAY_VERIFICATION.md)

## Style settings and first Discord observation

The Chrome and Edge builds apply the selected style to Universal Mode with empty conversation context. Both installed brands persisted schema 4 via Options from a seeded v3 record. Edge also verified the same-ID transition after an explicit reload and a new-worker marker. Chrome same-ID activation remains open. [Verification](../development/PHASE_6_STYLE_AND_CONTEXT_VERIFICATION.md)

Edge's authenticated Discord server-channel observation found a Slate rich multiline editor and a distinct ordered transcript. Dedicated write, Undo, quote resolution, direct messages, threads and Chrome coverage remain open. [Observation](../development/DISCORD_CHANNEL_OBSERVATION.md)

## Discord live native edit probe

Edge 159.0.4402.55 passed scoped single-line and mixed-script multiline draft edits in one authorized server channel, including refocus, subsequent editing, stale expected-text rejection and guarded restoration. This was a site-facing probe and the dedicated package path, reply identity and remaining browser and conversation surfaces retain their acceptance requirements. [Evidence](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md)

## Discord native reply acceptance

December 14, 2026. The owner manually posted the test notice in one authorized Edge 159.0.4402.55 server channel. Native Reply from the exact posted row opened the reply indicator by the same composer. Cancel dismissed it and preserved the empty input and an exact nonempty synthetic draft in separate trials. TC-10 still requires live adapter quote resolution, packaged replacement and Undo, actual composition, Chrome, direct messages and threads. The earlier developer-console edit remains DOM-only evidence. [Live and fixture evidence](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#owner-submission-and-native-reply-verification)

## Discord isolated-world adapter trial

December 14, 2026. Edge 159.0.4402.55 verified the server-channel composer and transcript in an isolated extension world. A native edit displayed the replacement and failed the host proof. Reload restored the exact original draft. The site's active reply metadata had no resolvable message identifier. Keep dedicated support pending. The separate Chrome and Edge fixtures verified context ownership, revision safety, refusal of visible-only writes and one-use Undo. [Evidence](../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)

## Discord isolated beforeinput trial

December 14, 2026. In one authenticated Edge 159.0.4402.55 server channel, an isolated MV3 diagnostic verified exact single-line replacement after reload, native continuation, stale-before-dispatch refusal and an exact inverse with replay refusal after the host settled. The site canceled each scoped `beforeinput` and emitted zero follow-up `input` events. Six branded Chrome and Edge fixtures verified edit and route guards. The final inverse reload, live route race, real multiline and IME, packaged Undo, Chrome authenticated coverage, direct messages and threads remain separate TC-10 checks. [Evidence](../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#p5-01b-isolated-beforeinput-experiment)

## Discord writer candidate verification

The full 206-case browser run includes the native installed branded editor fixtures, and Chrome and Edge MV3 builds passed. The P5-01C isolated writer diagnostic did not arm on the authenticated Edge surface. No live input was attempted with that diagnostic. The earlier raw Edge beforeinput result is the only actual host-event evidence for the mechanism. Dedicated packaged support, authenticated Chrome, live multiline and composition, direct messages and threads are pending. Telegram Web, Reddit, X and WhatsApp Web are deferred for this milestone. [Discord writer evidence](../development/PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification)

## Discord packaged server-channel fixtures · 2026-12-14

P5-01D is implemented and passes 36 focused packaged-browser cases and the 214-case full Playwright suite. Tests load both MV3 artifact variants in the Playwright Chromium harness on a synthetic Discord-shaped route. They verify default Instant Replace, Preview, separate saved enablement and grant gates, revocation, read-only context, guarded single-line host replacement, Undo, no automated submission and Universal Mode isolation. The Edge live Options settings connection was not repeatable during the installed-package setup attempt. No authenticated package request or live draft operation occurred. Native Edge and Chrome site acceptance remains open. [Detailed verification](../development/PHASE_5_DISCORD_PACKAGED_VERIFICATION.md)

## Latest branded Settings verification · 2026-12-14

The rebuilt 0.0.1 development package opened its complete Options page in isolated Chrome 158.0.8127.109 and Microsoft Edge 159.0.4402.55 profiles. Both browsers started in English, saved Simplified Chinese, retained the locale after reload, and had no page errors. At 360 px, the document did not overflow horizontally and every visible form control stayed within the viewport. The Edge toolbar popup measured 320 px, and its Playwright regression passed in both package targets.

Chrome loaded the unpacked package through the browser's isolated extension debugging command. Edge loaded it with a separate temporary profile. Neither check touched the user's existing browser profile or Discord session. These results establish current-version Settings and popup layout only. The minimum supported Chrome/Edge versions and authenticated Discord acceptance remain open.

## Edge 159 command URL observation · 2026-12-15

The initial desktop observation suggested that the native command and lookup did not expose the URL. A direct probe in the same Edge 159.0.4402.55 profile subsequently confirmed a valid Discord server-channel URL in the native command, `tabs.get` and the isolated top frame. The existing site grant was present. Translation succeeded with DevTools closed. The optional `tabs` proposal is deferred. [Live verification](../development/DISCORD_LIVE_DRAFT_VERIFICATION.md#installed-edge-discord-server-channel-acceptance--2026-12-15) · [Permission proposal](../development/EDGE_TAB_METADATA_PLAN.md)

## Edge 159 Settings keyboard and zoom check · 2026-12-15

The installed Options page passed a manual 200% browser zoom check in Edge 159.0.4402.55. Fourteen sequential Tab presses reached the language, target, mode, Universal Mode, Discord, style, context, Provider and shortcut controls. Every sampled focused control reported a visible UI Automation rectangle. Zoom was reset to 100% afterward.

## Local visual and screen-reader checks · 2026-12-15

Reviewed 11 synthetic screenshots from the final package harness. They include both Popup locales, 320 px compact Popup, initial and configured Settings, invalid settings, permission denial, Provider success, shortcut setup, Discord reply Preview and Universal Preview. The package regression also covers keyboard Preview controls, focus return and reduced motion.

Windows Narrator on installed Edge announced the display-language label, value and combobox role in both interface languages. The English trial also announced `Language saved` after the change. This is evidence from actual Narrator Speech Recap alongside the separate accessibility-tree and keyboard checks. The speech run covered Settings. Spoken Popup and in-page Preview, loading, success and error remain separate checks.

## Branded 140 native workflows · 2026-12-15

Microsoft Edge 140.0.3485.94 ran from Microsoft's signed enterprise installer payload in a disposable Windows profile. The daily Edge install stayed in place. The final package used its original production manifest and requested the loopback Provider grant through the native browser prompt. With a local synthetic form on `localhost` and the Provider on `127.0.0.1`, actual Windows `Ctrl+Shift+9` keystrokes prepared the editor and translated it on explicit retry. One completed request carried the draft and empty context. `Ctrl+Shift+8` restored the exact original with zero form submissions. A second run with the same origin for both endpoints also passed with button Undo.

Chrome for Testing 140.0.7339.207 passed the same distinct-origin fixture with a native permission grant, Translate and Undo keystrokes, one completed draft-only request and zero submissions. The latest Playwright extension command `Extensions.triggerAction` was unavailable in Edge 140. The successful reruns used the native dialog and Commands followed by the unmodified MV3 worker. Both 140 runs used a local synthetic form. Authenticated Discord used the daily Chrome 158 and Edge 159 profiles.

## Selection hardening and experimental context follow-up · 2026-12-15

This follow-up is verified by packaged Playwright Chromium targets only. It is not a new branded Chrome/Edge, live Discord or accessibility acceptance run; the branded evidence above predates the follow-up build.

| Check | Result |
| --- | --- |
| Supported sites and Experimental context UI | `context-settings.spec.ts` passes in both package targets at 360 px: Discord mark and server-channel scope, Experimental badge, switch off by default, limit inputs disabled until opt-in, persistence after reload, and English/Simplified Chinese switching without horizontal overflow. |
| Selection safety | Native text/textarea/plaintext and Discord packaged cases pass for unmappable-selection fail-closed, changed-range invalidation (instant and Preview), caret placement after replaced spans (native/plaintext) and selected-substring Preview confirmation. |
| Conversation context gating | Default-off Discord request carries empty context with non-zero limits; explicit experimental opt-in restores bounded context; selection translation remains context-free with the experiment on. |
| No new permissions | Both built manifests retain the existing permission sets and no host-permission or remote-code change. |

Branded/real-site coverage for the changed selection flows, switch, site icon, badge, keyboard and zoom paths remains pending. The prior 140 native workflow and authenticated Chrome/Edge evidence remain pre-follow-up limits, not validation of this build.


## Instagram direct-message adapter · 2026-12-15

Installed Microsoft Edge 159.0.4402.55, owner-authorized signed-in Instagram 1:1 direct thread: after reloading the final unpacked `.output/edge-mv3` build, enabling Instagram requested and received only `https://www.instagram.com/*`. Ctrl+Shift+9 translated the focused unsent Lexical draft to English and showed the shared success status; Ctrl+Shift+8 restored the original text with the shared Undo status. The message list was unchanged and no message was sent. The page had one Lexical composer in `data-pagelet=IGDComposerForCannes`; context was always omitted. Chrome and Edge also pass the packaged Instagram fixture tests (instant replace, preview, undo, grant gating). Not covered live: Chrome, group threads, reply-active composer, same-tab thread changes, selection translation, or context capture. [ADR-011](../architecture/ADR/0011-instagram-direct-message-adapter.md)

## Cloud installed Chrome and Edge acceptance · 2026-12-16

The branch adds a GitHub-hosted installed-browser suite. It builds the WZIP archives, extracts them, installs current Google Chrome and Microsoft Edge stable on the runner, and runs the full 310-execution E2E suite through CDP `Extensions.loadUnpacked` with `CHATDRAFT_TEST_BRANDED=1` and `CHATDRAFT_TEST_EXTENSION_ROOT=.output/install-root`. The `verify` job also runs the 310-execution bundled-Chromium harness and both jobs produce scenario reports from `tests/scenario-manifest.json`.

| Evidence | Result |
| --- | --- |
| Local installed-browser run · 2026-12-16 | Chrome 159.0.8154.59 and Edge 159.0.4402.55; 310/310 executions, 25/25 scenarios; browser annotations in the report distinguish chrome-mv3 (Chrome/159.0.8154.59) from edge-mv3 (Edg/159.0.4402.55). |
| Local bundled-Chromium run · 2026-12-16 | 310/310 executions, 25/25 scenarios; both build targets reported Chrome/160.0.8195.19. |
| Hosted CI | PASS — run [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086), commit f27bb47: `verify` 3m42s and `branded-installed` 3m03s; both artifacts 25/25 scenarios, 310/310 executions. |
| Coverage boundary | Real branded binaries and extracted release packages, but synthetic fixture pages, a loopback Provider and fixture grant/command hooks. Native permission prompts, real Commands keystrokes, live signed-in sites, external Providers and store installation are not covered by the cloud suite. |

These are installed-package and visible-flow results, not new live-site acceptance. Earlier branded/live observations remain dated evidence in this record.
