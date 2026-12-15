# Discord live draft verification

December 14, 2026. P1-02 and TC-10. Edge 159.0.4402.55. The owner authorized the currently open authenticated server channel. See the [initial structure observation](DISCORD_CHANNEL_OBSERVATION.md) and the [proposed adapter slice](PHASE_5_DISCORD_CHANNEL_PLAN.md).

## Verified behavior

| Trial | Result |
| --- | --- |
| Editor ownership | One visible, connected rich chat composer with the Slate editor marker was found inside a form. The task was bound to the same editor and exact channel for every edit. The tested editor exposed usable native text nodes but did not expose the usual Slate leaf markers. |
| Plain draft | Insertion, replacement, refocus, continuation, refusal against a stale expected draft, verified restoration and cleanup passed. The probe recorded six trusted input events across these operations. The original empty composer was restored. |
| Multiline and mixed script | The two-line Latin/CJK/emoji draft and replacement round-tripped. Refocus and continuation preserved the replacement, stale expected text failed closed, guarded restoration succeeded and the composer was cleared. Fourteen trusted input events and zero form submissions were observed during the probe. One edit can emit several native input events. |
| Selection strategy | Requiring Slate leaf markers prevented the blank-editor operation. Native text ranges plus the editor's empty content block supported scoped edits. Before a whole-draft write, compare the selected text to the expected draft and require the range to remain entirely inside that editor. |
| Public notice and reply | A short English notice was staged in the empty input field after the probes. Sending remains the user's action. Reply and cancel verification requires the notice to be visible as a posted message. |

The in-memory probe invoked the browser's native text editing command from the page's developer console and consumed predefined synthetic text only. Its scope was the exact channel. The browser provided trusted input events and the editor retained the candidate text through a blur/refocus turn and subsequent edits. These observations do not yet prove a forced Discord framework re-render, user-initiated IME behavior, a one-use product Undo token, an isolated-world writer or a packaged translation. Developer tools were closed after the notice was staged.

## Reproduction and privacy

1. Verify the exact authorized channel and a unique visible rich composer. Require an empty draft and no active reply before starting. Retain the route and connected editor reference in memory.
2. Insert a unique unsent canary, replace its whole selection and compare its rendered text. Blur and refocus, append more text and refuse a write whose expected draft no longer matches. Restore the exact prior value after a second guarded replacement.
3. Repeat with two lines, CJK and emoji. Observe input and submit events locally. Clear only a recognized canary within the same composer. Treat unrelated text or ambiguous focus as refusal.
4. If the owner submits the separately prepared notice, use only that exact message for reply mode and cancellation checks. Keep participant content, channel identifiers, account details and browser credentials out of the record and Provider traffic.

## Remaining site gates

A server channel in Edge is one matrix cell. Verify the isolated world and authoritative host reconciliation, then repeat supported variants in Chrome, DM and thread. Confirm reply identity, virtualization, composition, chat switching and input replacement before wiring production dispatch. Exercise translation, failures and explicit Preview with the existing isolated loopback harness.

## Focus verification limit

The developer console held desktop keyboard focus during the edit probes. The chat composer was activated in the page DOM, and the native command emitted trusted input events. The production editor gate also requires document focus, which this observed probe did not satisfy. Verify document focus, native continued typing and real composition in the packaged acceptance run.

## Correction after attempted manual submission

The owner reported that the staged notice could not be sent. The exact notice appeared as visible editor text while the channel's placeholder remained visible and the rich editor exposed zero Slate text leaves. The first notice was a DOM-only draft. The earlier insertion, replacement and restoration results verify DOM behavior only. Trusted input events, immediate text equality and blur/refocus did not establish host acceptance. This consequence was observed through the owner's manual send attempt.

The guarded cleanup removed only the exact test notice. Windows keyboard input then re-entered the same notice with the Discord composer in native focus. The accessibility value matched all 114 characters. A bounded visual check confirmed that the placeholder no longer overlapped the text and focus remained in the input. Manual delivery and reply/cancel are still pending. Hardware keyboard input is a reference for acceptance and does not authorize extension-controlled keyboard or submission.

## Owner submission and native reply verification

December 14, 2026. P1-02 and TC-10. Edge 159.0.4402.55 on Windows. The owner manually submitted the test notice after native keyboard re-entry. The notice appeared exactly once as a visible posted message in the authorized server channel.

| Trial | Observed result |
| --- | --- |
| Native reply | Opened Reply from the context menu of that exact message row. Discord exposed the cancel-reply control in the active composer's accessibility group. The tab, channel and composer matched throughout both trials. |
| Cancel with an empty draft | Cancel removed the reply indicator. The same composer retained its original empty value. |
| Cancel with a draft | In a second trial, the same composer retained the exact synthetic draft value while the reply was active and after Cancel. |
| Cleanup | Verified the test text and selection before removing the synthetic draft. The original empty composer was restored, the reply indicator was absent and the posted notice remained. Additional submissions and Provider requests during this verification were zero. |

The first desktop typing attempt produced an input-method-transformed test fragment. The identified fragment was cleared after native selection matched it. The successful second trial used Windows Unicode keyboard input for the synthetic draft. The case covers the native reply controls. Live composition lifecycle, adapter-level reference resolution and extension-controlled draft writes retain separate acceptance requirements.

For reproduction, verify the exact authorized tab and a unique posted test row. Start with one eligible empty composer and no active reply. Invoke Reply from that row and verify the reply control belongs to the same composer. Cancel and compare the value, then repeat with an unsent synthetic draft. Restore the empty value only after confirming the exact draft, editor and selection. Keep channel and message identifiers in memory. Record only outcomes and the browser version.

## Related fixture regression

The conversation-context, draft-write and editor-lifecycle fixtures passed **62 cases** on installed Chrome and Edge, with 31 per browser. These fixtures exercise quote priority, unverified context fallback, host draft preservation, cancellation and safety guards. Live Discord quote extraction and packaged Discord translation remain pending.

~~~powershell
$env:CHATDRAFT_TEST_BRANDED='1'
$chatDraftFixturePath=Join-Path ([IO.Path]::GetTempPath()) ('chatdraft-discord-fixtures-'+[Guid]::NewGuid().ToString('N'))
if (Test-Path -LiteralPath $chatDraftFixturePath) { throw 'Expected a fresh Playwright output path' }
pnpm test:e2e tests/e2e/conversation-context.spec.ts tests/e2e/draft-editor-write.spec.ts tests/e2e/draft-editor-lifecycle.spec.ts --workers=2 --output $chatDraftFixturePath
~~~

## Isolated extension writer checkpoint

The approved P5-01A candidate ran in the authorized Edge channel with verified native focus. A native keyboard test draft yielded one Slate string leaf. Native replacement produced a trusted input and visible candidate text while the string leaf count dropped to zero. The exact original source reappeared after a normal reload of the same channel. The adapter refused the write. The exact synthetic text was cleared by native editing and the owner's posted message remained. The active native reply exposed no resolvable message identity. [Full record](PHASE_5_DISCORD_CHANNEL_VERIFICATION.md#live-edge-server-channel)

## Edge 159 packaged command observation · 2026-12-15

The owner reopened the authenticated Edge server-channel tab and authorized this live acceptance attempt. The active address bar showed the authorized Discord server-channel route. The Settings page showed Discord enabled, the Discord host grant present, target language `zh-CN`, Instant Replace, and one saved DeepSeek Flash Provider. A fixed synthetic connection test succeeded.

The browser-managed Translate assignment was `Ctrl+Shift+9`. A real key event reached the extension service worker with the active tab ID and window ID. Edge returned an empty URL in the command event and from `tabs.get`. A read-only top-frame probe returned the Discord title and a completed, visible document while its URL fields remained empty. The extension's existing URL and active-tab guard therefore stopped the command before translation. The Provider received no translation request. The draft did not change during the command attempt.

The Settings page saved `Ctrl + Alt + Shift + T` for page-local Translate and `Ctrl + Alt + Shift + U` for page-local Undo. Both passed the Settings chord-recognition test. This checks Settings capture and key recognition, not Discord dispatch.

The synthetic unsent test draft was cleared by selecting the exact composer and using native keyboard input. Its accessibility value returned only the blank-editor sentinel. No message was sent. No channel contents, participant messages, channel identifiers, API key, or translation text were added to this record.

The optional `tabs` proposal remains in [EDGE_TAB_METADATA_PLAN.md](EDGE_TAB_METADATA_PLAN.md). The direct metadata recheck below supersedes the earlier empty-URL conclusion.

## Installed Edge Discord server-channel acceptance · 2026-12-15

Tested the existing unpacked 0.0.1 extension in Windows Microsoft Edge 159.0.4402.55, in the authenticated server channel authorized by the owner. The supported live draft type was plain single-line text.

| Check | Observed result |
| --- | --- |
| Tab identity and authorization | The native Translate event and `tabs.get` returned the same active tab and server-channel URL. An isolated top-frame probe confirmed the same nonempty route, focused Slate composer and loaded document. The existing Discord origin grant was present, and the optional `tabs` grant was absent. The observer emitted lengths and flags only. |
| DeepSeek Flash, Instant Replace | The native browser command produced a complete Simplified Chinese translation and applied it to the original composer. The Undo button restored the exact source. With DevTools closed and the Discord grant restored, a second real request and the page-local Undo shortcut passed. The external service received synthetic drafts with context disabled. |
| Preview and page shortcuts | Preview displayed the original and translation while the original draft stayed in the composer. Its context disclosure confirmed draft-only mode for the DeepSeek request. Explicit Replace applied the translation. The configured page-local Translate and Undo shortcuts passed with native keyboard scan codes. A second Undo preserved the restored text. The browser-level Undo command was unassigned in this profile. |
| Editing, persistence and cancellation | Cancelling a live in-flight translation and cancelling a completed Preview each preserved the source. Typing into a pending Preview dismissed it. Continued typing after replacement worked. Attempting Undo after editing preserved the new text, which survived a normal reload of that same channel. |
| Scoped context and failure | With a temporary HTTP loopback Provider, a one-message limit produced exactly one nonempty context item and Preview displayed it read-only. In Instant Replace, a partial stream with no completion marker reported failure without ever applying its text. An HTTP 401 showed the authentication error and preserved the original. The listener ran on loopback and recorded counts and outcomes only. |
| Windows IME | Invoking Translate while Microsoft Pinyin was composing produced the finish-typing guidance and preserved the pre-edit value. The user input method then committed the Chinese character normally. |
| Site revocation and recovery | Removing the Discord origin grant prevented dispatch and preserved the draft. Restoring the grant re-enabled the real route. The installed build's already-open Settings page kept showing Restore access until reload. The browser had already granted it. |
| No message submission and cleanup | Zero form submissions and zero bare Enter presses were observed in the instrumented composer trials. No message was sent during this run. Only verified test drafts were cleared. The original default Provider, mode, context limits, Discord grant, and input-method state were restored. The temporary Provider and loopback grant were removed. |

Verified regular context capture with the loopback receiver. Positive live quote identification still needs a reliably identified reply. Authenticated Chrome acceptance and the minimum-version Edge smoke are tracked separately. The scope excludes Discord direct messages, threads and other dedicated site adapters.

### Settings status regression

The settings client treated a Discord permission change as a duplicate whenever the storage revision and Provider access view were unchanged. The client now also compares the Discord grant and sends grant and revocation updates to the open page. The new regression failed before the change and passed afterward. A fresh isolated Edge 159.0.4402.55 profile ran the rebuilt package through the real permission prompt. Denial, grant, revocation and restoration all updated the open Settings page without a reload. The authenticated profile retained its original installation. The verified builds are in `.output/discord-edge-verified-2026-12-15/`.

| Verification | Actual result |
| --- | --- |
| `corepack pnpm@12.29.0 exec vitest run tests/integration/settings-site-access.test.ts tests/integration/settings-runtime.test.ts tests/integration/provider-access-settings.test.ts` | 22 passed after the fix. |
| `corepack pnpm@12.29.0 test` and `corepack pnpm@12.29.0 test:integration` | 193 unit and 84 integration cases passed. |
| `corepack pnpm@12.29.0 test:e2e --workers=2 --output <fresh-directory> --reporter=dot` | 222 passed across Chrome and Edge package targets. |
| `corepack pnpm@12.29.0 format:check`, `lint` and `typecheck` | Passed. |
| Clean offline frozen install, `prepare:extension`, `build:chrome` and `build:edge` | Passed with Node 24.24.0 and pnpm 12.29.0. Both manifests retained the existing permission sets. |
| Local source-size scan | 139 handwritten TypeScript, JavaScript and CSS files. The existing 312-line `tests/e2e/provider-and-shortcut-settings.spec.ts` remains the only warning. No file exceeded 500 lines and no entrypoint exceeded 100. Generated declarations, dependencies, locks, build and test output, HTML and Markdown were outside the main scan. No exceptions were needed. |

## Chrome authenticated channel and Edge reply recognition · 2026-12-15

The installed Chrome 158.0.8127.109 build exercised the same owner-authorized server channel with an existing login. A live DeepSeek Flash request completed Instant Replace. Preview kept the draft unchanged until explicit confirmation. Cancel and exact Undo also passed. The service received only synthetic drafts with context disabled. The browser's pre-existing draft was restored after the checks.

The rebuilt Edge 159.0.4402.55 candidate found the owner-posted synthetic test message as the active reply. The visible reply bar had no message link or control ID. The mounted message carried a matching `role="article"` item key and reply highlight. Discord placed an empty, hidden flash decoration next to the message row in a group wrapper. The adapter now recognizes this specific structure and rejects an ambiguous container, mismatched identity or visible sibling. It remains scoped to the active composer and channel transcript.

| Trial | Browser observation | Loopback receiver |
| --- | --- | --- |
| Reply to the known synthetic test message | Preview identified the quoted message, displayed the context read-only and preserved the source. | One context item, one quote, and the expected synthetic notice. |
| Cancel the reply, then repeat on the same channel after reload | Preview preserved the second source and displayed no quote. | One ordinary context item and zero quotes. |

The receiver stayed on the local machine and emitted flags and counts. The extension did not send a Discord message. The existing site grant was sufficient and no `tabs` permission was needed. The regression for the observed flash decoration failed on both browsers before the fix. The final branded fixture run passed 34 tests, including reply cancellation in the same fixture document and refusal for a visible lookalike. [Fixture](../../tests/e2e/discord-channel-context.spec.ts)
