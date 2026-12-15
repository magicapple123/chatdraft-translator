# Discord server-channel adapter verification

December 14, 2026. The owner approved P5-01A and use of the current Discord server channel. This record covers the [approved plan](PHASE_5_DISCORD_CHANNEL_PLAN.md), FR-001, FR-006, FR-009, FR-010, FR-012, and TC-05, TC-06 and TC-10.

## Implementation

| Files | Responsibility |
| --- | --- |
| [channel-surface.ts](../../src/website-integration/discord/channel-surface.ts) | Bind a focused server-channel composer to one form and a transcript whose mounted row identities agree with the route. Invalidate the visit on route changes or loss of the proven surface. |
| [slate-selection.ts](../../src/website-integration/discord/slate-selection.ts) | Read known plain Slate leaf structure. Select precisely the expected text and refuse unsupported markup or ambiguous ranges. |
| [draft-access.ts](../../src/website-integration/discord/draft-access.ts) | Exercise the scoped native text edit. Accept its result only after observing fresh host-rendered leaves and verifying that they settle. |
| [channel-context.ts](../../src/website-integration/discord/channel-context.ts) | Read a bounded list of mounted message rows. Include a reply only when a unique explicit identifier resolves to the owning transcript. |
| [editor-contract.ts](../../src/website-integration/editor/editor-contract.ts) and [editor-session.ts](../../src/website-integration/editor/editor-session.ts) | Support an ordered receipt for input events that were already delivered. Compare exact event references within the edit and preserve the existing synthetic notification for generic editors. |
| [Fixture HTML](../../tests/fixtures/discord-channel/index.html), [fixture host](../../tests/fixtures/discord-channel/fixture.ts), [editor tests](../../tests/e2e/discord-channel-editor.spec.ts) and [context tests](../../tests/e2e/discord-channel-context.spec.ts) | Model a separate host draft, mounted messages, reference ambiguity, transient DOM text, trusted inputs, user edits, route changes, and one-use Undo. |

The slice adds eight files and patches two existing source files. There were no file removals or dependency changes. The Discord modules depend on shared Website Integration contracts. Translation Core and the production entrypoints have no dependency on the Discord slice. The candidate is available to the fixtures and isolated experiments only.

## Live Edge server channel

The temporary unpacked diagnostic extension used an explicit browser action, active-tab access, and the isolated execution world. It ran only after matching the authorized server route and the owner's already-posted test message. The experiment used browser-native input to stage a synthetic unsent source before exercising the candidate. It reported counts and structural checks.

| Check | Result on Edge 159.0.4402.55 |
| --- | --- |
| Surface and focus | The adapter bound the same top-level server channel, focused Slate composer and route-matching transcript inside the extension's isolated world. Native keyboard input produced one plain Slate leaf for the exact synthetic source. |
| Exact active reply | Discord showed the native reply indicator for the owner's posted message. The reply bar exposed no message identifier that the resolver could reliably tie to the mounted row. The resolver omitted the reference. |
| Scoped write | One trusted input arrived and zero trusted beforeinput events were observed. The replacement was visible, but the original Slate text leaf was removed and no rendered replacement leaf appeared. The adapter refused the write and issued no Undo token. |
| Host persistence | Reloading the same channel restored the exact original synthetic draft. This confirmed that the native command had changed the DOM while Discord retained the source draft. |
| Cleanup | Native selection and keyboard editing cleared only the recognized test text. The composer was verified empty with the reply dismissed and the owner's posted notice still present. Zero submissions were observed during the isolated write. The experiment invoked no Provider. |

P5-01A remains blocked on a writer that updates host state safely. The fixture's controlled editor passed both a verified write and Undo. The actual site rejected the candidate. Keep dedicated Discord routing unavailable until a qualifying writer and the relevant live tests pass. Chrome, direct messages, threads, live IME and packaged end-to-end testing retain their respective acceptance gates.

## Automated verification

Started from a fresh project mirror. Node.js 24.24.0 matched the official archive checksum. The package manager was Corepack pnpm 12.29.0. The earlier workspace type check found a stale generated WXT URL type. The clean copy regenerated types before the passing check.

| Command | Actual result |
| --- | --- |
| `corepack pnpm@12.29.0 install --offline --frozen-lockfile --reporter=append-only` | Passed with 283 packages from the local store. |
| `corepack pnpm@12.29.0 prepare:extension` | Passed. |
| `corepack pnpm@12.29.0 typecheck` | Passed. |
| `corepack pnpm@12.29.0 lint` | Passed. |
| `corepack pnpm@12.29.0 format:check` | Passed. |
| `corepack pnpm@12.29.0 test` | 174 passed. |
| `corepack pnpm@12.29.0 build:chrome` and `corepack pnpm@12.29.0 build:edge` | Both production MV3 builds passed. |
| `corepack pnpm@12.29.0 test:integration` | 67 passed. |
| `test:e2e` with the scoped targets below | 98 passed, including 36 new Discord fixture cases. The scoped fixtures used the installed Chrome and Edge browsers. |
| Full `test:e2e` | 190 passed across both build targets. Packaged extension tests use the existing Playwright Chromium harness. |
| Modular-code-planner size scan | 114 handwritten TypeScript and JavaScript files checked. Zero files over 300 or 500 lines. A separate scan of all six extension entry files found zero over 100 lines. Dependencies, generated declarations, lockfiles, build and test output, Markdown, HTML and CSS were excluded from the main count. The extension entry review included its HTML files. No size exceptions. |

~~~powershell
$env:CHATDRAFT_TEST_BRANDED='1'
$scoped=Join-Path ([IO.Path]::GetTempPath()) ('cdt-p501-regression-'+[Guid]::NewGuid().ToString('N').Substring(0,8))
$full=Join-Path ([IO.Path]::GetTempPath()) ('cdt-p501-e2e-'+[Guid]::NewGuid().ToString('N').Substring(0,8))
corepack pnpm@12.29.0 test:e2e tests/e2e/draft-editor-write.spec.ts tests/e2e/draft-editor-lifecycle.spec.ts tests/e2e/conversation-context.spec.ts tests/e2e/discord-channel-editor.spec.ts tests/e2e/discord-channel-context.spec.ts --workers=2 --output $scoped --reporter=dot
corepack pnpm@12.29.0 test:e2e --workers=2 --output $full --reporter=dot
~~~

## Next decision

Approve a bounded experiment using a scoped, cancelable `beforeinput` on a known synthetic draft. Compare the result with native typing and verify that Discord retains the replacement after re-render and accepts continued typing. Verify exact source restoration and refusal after an edit or route change. Keep the experiment in the isolated extension world and reuse the current permissions and submission guard. Keep quote omission active until the site exposes a reliable message identity or a separately reviewed design proves ownership.

This experiment would evaluate a different writer mechanism. A positive outcome would support a revised file-level plan before shared receipts, application routing, or production compatibility claims change. If the experiment fails, retaining the current unavailable state preserves drafts while the owner considers whether a copy-only fallback belongs in product scope.

## P5-01B isolated beforeinput experiment

December 14, 2026. The owner approved this experiment for the existing authorized Edge 159.0.4402.55 server channel and synthetic unsent drafts. Temporary MV3 diagnostics ran from an explicit toolbar action with `activeTab`, `scripting`, and isolated execution in frame 0. The experiment checked the route, current Slate composer, exact expected draft, and scoped selection immediately before dispatch. No Provider request or message submission was initiated.

| Check | Observed result |
| --- | --- |
| Native typing reference | Keyboard entry from empty produced the expected single-line source in one valid Slate leaf. Only the owned composer was used. |
| Guarded replacement | One synthetic, cancelable `beforeinput` with `inputType: insertReplacementText`, a checked `StaticRange`, and `text/plain` data reached the composer. Discord prevented its default and rendered the exact replacement. The source state was unchanged immediately after dispatch. The next observation, about 240 ms later, showed the exact replacement in both the plain Slate structure and the visible editor. |
| Replacement persistence and continued typing | The first write survived a real reload of the same channel. Native typing appended the expected suffix. A stale expected-text attempt refused with `draft-changed`, preserved the edited draft, and emitted zero probe events. This trial ended with an empty composer and no active reply. |
| Exact inverse and replay | In the timing trial, the same guarded event restored the exact source. The candidate text remained immediately after dispatch and the exact source appeared in the settled Slate structure and visible text. Replaying the inverse refused with `draft-changed`. Across both write directions there were two synthetic `beforeinput` observations, zero accompanying `input` events, and zero form submissions. Focus, composer and route were current at the end of the timing trial. |
| Final reload and cleanup | A later reload/cleanup check lost the original route. The guard stopped. Independent persistence of the restored source, clearing the timing draft and disabling both diagnostic extensions await safe access to the original channel. |
| Route and context regression | Six cases passed in installed Chrome and Edge fixtures. They cover refusing a changed draft after typing or same-node route reuse and omitting context after scope changes. The experiment did not exercise a live write against another channel. |

The reverse event is experimental restoration. Packaged Undo, two-browser authenticated coverage, live multiline, IME, route races and separate DM/thread acceptance remain pending. The observed reply metadata still requires quote omission whenever an explicit reference cannot be proven. [Proposed P5-01C file plan](PHASE_5_DISCORD_WRITER_PLAN.md)

~~~powershell
$env:CHATDRAFT_TEST_BRANDED = '1'
$testOutput = Join-Path ([IO.Path]::GetTempPath()) ('cdt-p501b-guards-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
corepack pnpm@12.29.0 test:e2e tests/e2e/discord-channel-editor.spec.ts tests/e2e/discord-channel-context.spec.ts --grep 'after typing|after route reuse|different route' --workers=2 --output $testOutput --reporter=dot
~~~

The targeted command returned exit code 0 and six passes. No application files or dependencies were changed by P5-01B.

## P5-01B desktop cleanup

December 14, 2026. After the owner made the original channel available again, the route and composer were reverified. The draft was empty and no reply was active. The exact earlier restored source could not be attributed to an independent reload. Both temporary probes were confirmed disabled, with their packages retained for recovery. Carry inverse persistence forward into the [actual writer verification](PHASE_5_DISCORD_WRITER_PLAN.md#implementation-and-verification).
