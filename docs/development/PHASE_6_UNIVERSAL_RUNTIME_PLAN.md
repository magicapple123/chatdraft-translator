# Packaged Universal Mode runtime plan

**Approved initial scope. Provider access delivered. Production activation awaits review of the workflow below.** December 14, 2026.

## Scope

Connect the verified P4-04 translation channel to a first production entry path for opted-in Universal Mode. Start with an explicit native Translate command and an eligible focused editor in the active top-level document. Keep installed-browser focus and IME verification as exit requirements. Keep dedicated adapter and frame expansion, popup invocation, in-page Preview controls and the rest of the release requirements visible on the task board. The existing off-by-default preference and user-only send policy apply.

Only the selected Provider may receive the draft. Confirm the exact receiving endpoint and data types on first transfer or after a destination change. Request the exact optional host grant through a user gesture on a trusted extension page. Commands use temporary tab access for programmatic injection. The Provider grant does not authorize injection. No permanent all-sites permission is required at installation. Keep source and Provider access separate even when the hosts happen to match.

## Files and dependency direction

| File | Responsibility | Estimated lines |
| --- | --- | ---: |
| `wxt.config.ts` | Declare reviewed `activeTab` and `scripting` capabilities, Translate command, and optional Provider patterns. | 30–60 |
| `entrypoints/background.ts` | Compose trusted settings, invocation authority, Provider and command listeners. | 35–70 |
| `entrypoints/universal-content.ts` | Compose isolated editor discovery and task ownership under exact document targeting. | 45–95 |
| `src/runtime/universal-invocation.ts` | Match the active tab, exact document, eligible focused editor and current settings. Issue a one-use invitation only on trusted activation. | 100–205 |
| `src/runtime/provider-access.ts` | Check the normalized endpoint, exact disclosure acknowledgement and browser grant. Bind egress and cancellation to the selected Provider revision. | 95–185 |
| `src/runtime/settings-worker.ts` and `src/runtime/settings-protocol.ts` | Route trusted access status and disclosure acknowledgements. Share revision checks and role-specific views. | 140–260 each |
| `src/settings/settings-record.ts` and `src/settings/settings-store.ts` | Add a versioned per-Provider acknowledgement of its exact endpoint. Preserve v2 settings and clear obsolete acknowledgements on destination change. | 100–250 each |
| `src/runtime/settings-client.ts`, `src/ui/ProviderSettings.tsx` and `src/ui/Options.tsx` | Compose the localized disclosure and send revisioned confirmation. Keep the existing label and form behaviors. | 110–280 each |
| `src/ui/ProviderAccess.tsx`, `src/i18n/en.ts` and `src/i18n/zh-CN.ts` | Show grant, disclosure, denial and recovery actions in the selected interface language. | 75–150 each |
| `tests/integration/manifest.test.ts` and `tests/integration/settings-runtime.test.ts` | Verify the approved manifest delta, stale acknowledgements, role boundaries and revoke behavior. | 100–300 each |
| `tests/e2e/universal-dispatch.spec.ts` and `tests/fixtures/translation-runtime/harness.ts` | Exercise the packaged route and exact loopback egress with disposable profiles and synthetic requests. | 150–300 each |

The existing runtime bridge owns the validated port and task identity. Invocation uses the editor and browser contracts. Provider access lives in the trusted worker and is independent from DOM. The options surface uses the settings client for redacted status and revisioned changes. Keep the document-side transport independent of Provider credentials, destination and permission mutations. Reuse existing settings and port contracts, adding only fields required by this path.

## Order, checks and open evidence

1. Verify native Translate activation and temporary grants in installed Chrome and Edge. Include initially composing and ambiguous focus with zero reads or writes when eligibility cannot be established. Verify exact document binding through reload, same-origin route change and lost tab scope. Exercise the approved permissions in disposable profiles. If browser behavior prevents a safe first invocation, record the limitation before changing the user flow.
2. Implement endpoint acknowledgement and Provider grant checks. Run unit and integration suites after adding v2 migration coverage and stale or raced grant cases. Exercise recognized HTTPS and loopback destinations, including custom ports, and measure the optional grant behavior before claiming any variant.
3. Wire the packaged generic path and verify a complete translation through the guarded writer with a local synthetic Provider. Test disabled mode, missing target or default, missing acknowledgement, denial and revocation, destination change, disconnect, an intervening draft edit and no automatic submission. Preview work retains its UI acceptance before user-facing support is claimed.
4. Run frozen install, format, lint, strict typing, both packaged builds, Playwright, installed-browser checks and file-size and import scans. Use a separate consented synthetic Provider run only after the grant and disclosure gates pass.

The next milestone will assign feature support only to the verified browser entry and editor shapes. P1-02 and Phase 5 still need consented authenticated sessions. P6-02 owns complete in-page status, preview confirmation and Undo affordances. [Permissions ADR](../architecture/ADR/0008-permission-strategy.md) · [Universal Mode ADR](../architecture/ADR/0010-universal-input-translation.md) · [P4-04 evidence](PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

## Native activation evidence

The disposable fixtures used installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 on Windows. Each extension declared a real Commands accelerator, activeTab and scripting. The desktop driver verified the foreground HWND belonged to the named disposable fixture before sending the Windows key chord. CDP loaded the unpacked fixture and prepared the synthetic editor. The native chord invoked Commands.

| Check | Observation | Consequence |
| --- | --- | --- |
| Fresh tab with a focused textarea | Both browsers refused injection before the chord. A native Ctrl+Shift+9 chord delivered the active tab, allowed isolated top-level injection, supplied a document ID and kept focus in the editor. | Commands can supply temporary source access. This key is fixture evidence and has no packaged assignment. |
| Cross-document navigation at the same origin | A new invocation identified a different document. Targeting the old document ID failed. | Revalidate the exact document and URL independently of the origin grant. |
| Initial composition with a collapsed selection | Start Chromium composition through the test input protocol before any isolated probe runs. Both browsers dispatched the shortcut with the textarea focused and a collapsed selection. Composition was active when the isolated probe ran. | Focus, selection and successful Commands dispatch supply no proof that the editor can be read. |
| Shortcut release and worker timing | With a held chord, the isolated script could observe a trusted release with the composition flag in some runs. In the quick-release run, active composition produced a release or composition end before the post-storage observer had installed. Both cold-start attempts after forced worker closure left wake unverified. | An observer installed after the command can miss the relevant input events. Treat an unknown initial state as ineligible for capture. |

Repeat with a new browser profile and an HTTP loopback page containing one focused textarea. Attach fixture listeners for composition, input, focus and keyboard events before invoking the native command. In separate runs exercise a clear focus, navigate to a fresh same-origin document, and start composition with its selection collapsed. Compare event timestamps with the injected observer and attempt the previous document ID. Record the state flags and test identifiers only. The fixture reads neither draft text nor adjacent field values. Validate a real Windows input method and naturally sleeping worker in the next runtime experiment.

## Approved activation workflow

The product owner approved the retry workflow on December 14, 2026. The scoped implementation extends the existing translation wire in `src/runtime/translation-wire.ts` with typed preparation, invocation, grant-check, locale and invalidation messages. `src/runtime/universal-document.ts` owns the isolated document controller so the unlisted entrypoint can stay focused on wiring. Tests reuse the loopback translation fixture and a disposable packaged command driver. The manifest also declares the existing Undo requirement as a scoped browser command.

If the first Translate command arrives before the extension has positive evidence of an idle editor, it may prepare that exact document and show localized retry guidance. Setup observes only interaction metadata for the eligible field. After the user finishes composition or establishes a tested eligible focus, a second explicit Translate action can capture the current draft. A trusted command with previously verified idle state can start directly. Preparation never sends a request when readiness changes on its own. The mode and temporary access still govern setup, and setup expires with invalidation or a bounded lifetime.

Verify focus and IME evidence in both installed browsers before accepting the revised workflow. Add the minimum P6-02 controls for error, cancellation, explicit Preview confirmation and guarded Undo before enabling a draft transfer on the product path. Keep retry feedback keyboard-accessible and preserve editor focus until a deliberate interaction moves it.

| File or module | Proposed boundary | Estimate |
| --- | --- | ---: |
| wxt.config.ts and entrypoints/background.ts | Declare and compose the already reviewed temporary source access and Commands path after the native readiness check. | 30–70 each |
| src/runtime/universal-invocation.ts | Resolve active tab and exact document, admit a prepared editor once per new trusted command, and coordinate route invalidation. | 120–220 |
| entrypoints/universal-content.ts | Compose the local readiness and editor-task contracts with the trusted document route. | 55–95 |
| src/runtime/universal-document.ts | Own prepared editors, one-use claims, request and write checks, and the local overlay lifecycle. | 210–295 |
| src/website-integration/universal/composition-readiness.ts | Track eligible focus and trusted composition and input signals. Report unknown, composing or idle. Keep draft text out of the tracker and tear down on invalidation. | 90–160 |
| src/ui/UniversalControls.tsx and locale catalogs | Present localized retry, cancellation, result confirmation and guarded Undo through the editor-task API. | 120–250 for controls, 15–35 additional strings per locale |
| tests/e2e/universal-dispatch.spec.ts | Exercise native preparation, safe retry, one admitted draft, denial, cancellation, invalidation and zero submissions in both brand profiles. | 180–300 |

Keep the tracker independent of the runtime and UI. The document entry owns composition of both. The overlay follows the editor-task interface with guarded focus restoration. The trusted worker alone checks the current Provider destination and permissions. Reuse the existing scoped translation port, Provider and writer. No additional dependency is proposed. After review, test readiness in isolation first and then connect exact document routing and the minimum controls. Run strict type checks, unit and integration tests at each boundary. Finish with packaged loopback traffic, stale and reversed focus tests, separate real IME/idle-worker tests in both browsers and a line-count scan.

Retaining one-step invocation for every eligible fresh page requires another browser mechanism that can positively establish the initial input state. An additional optional site grant could allow earlier observation on manually authorized pages and would add persistent access and onboarding work. The temporary, metadata-only setup keeps the current permission model and adds a retry where readiness is unknown.

## Provider access delivery and verification

December 14, 2026. The approved setup and authorization-gate scope is complete. The developer package exposes Provider setup in Options. Its production translation worker and content route remain pending. The [v3 contract](../architecture/API_CONTRACTS.md#implemented-v3-provider-access-settings) defines the storage and message changes.

| Change | Files |
| --- | --- |
| Created the trusted destination gate and localized permission controls | `src/runtime/provider-access.ts`, `src/ui/ProviderAccess.tsx` |
| Updated the settings envelope, serial mutation, role-scoped worker views and typed client | `src/settings/settings-record.ts`, `src/settings/settings-store.ts`, `src/runtime/settings-protocol.ts`, `src/runtime/settings-worker.ts`, `src/runtime/settings-client.ts` |
| Declared optional Provider hosts and composed the setup UI and worker | `wxt.config.ts`, `entrypoints/background.ts`, `src/ui/Options.tsx`, `src/ui/ProviderSettings.tsx`, `src/i18n/en.ts`, `src/i18n/zh-CN.ts` |
| Added or updated assertions for schema migration, route trust, manifest privileges and setup | `tests/unit/settings-record.test.ts`, `tests/integration/settings-store.test.ts`, `tests/integration/settings-runtime.test.ts`, `tests/integration/manifest.test.ts`, `tests/e2e/locale.spec.ts`, `tests/e2e/translation-settings.spec.ts` |

The documentation update covers this plan, the implementation plan and task board, the state snapshot, handoff and changelog, TDD, API contracts, ADR-006/008/010, testing and privacy specifications, and both READMEs. The dependency graph and lockfile retain their existing versions. The two source modules are the new files. File deletions total zero. The original artifacts and uncommitted work were preserved.

The recorded pnpm commands used the explicit `corepack pnpm@12.29.0` prefix and `run` for package scripts.

| Command or procedure | Result |
| --- | --- |
| `node --version` and `corepack pnpm@12.29.0 --version` | Node.js 24.24.0 and pnpm 12.29.0. |
| `pnpm install --frozen-lockfile --strict-peer-dependencies --reporter=append-only`, `pnpm prepare:extension`, `pnpm typecheck`, `pnpm format:check` and `pnpm lint` | All passed in a fresh staging directory. The initial checks found four formatting differences, two computed-property deletes rejected by lint, and an unsafe test read of an unknown storage response. The final run passed after targeted corrections. |
| `pnpm build:chrome` and `pnpm build:edge` | Both MV3 packages built successfully. Each contains eight files and totals about 459 KB. The artifacts declare storage and optional Provider hosts. There are no static content registrations or required site or Provider hosts. |
| `pnpm test --maxWorkers=1` and `pnpm test:integration --maxWorkers=1` | 153 unit and 63 integration tests passed. Coverage includes refused popup mutation, valid legacy configuration, exact destination mismatch, default Provider revisions and changes during browser authorization. |
| `pnpm test:e2e --workers=1 --output <fresh-short-path>` | 126 checks passed. The additional settings case verifies exact endpoint disclosure, zero action from a synthetic DOM click, the selected host pattern and the simulated refusal path in both packaged targets. |
| Delivered Options with native browser prompts | Installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 both granted `127.0.0.1`, `localhost`, `[::1]` and an HTTPS test host. The initial IPv4 decline left both grant and confirmation absent. Both observed removal, restoration, and a new confirmation after changing port and path under the same host grant. |
| Legacy record in the actual packaged worker | Both installed browsers opened a seeded v2 record with an existing default Provider. The record remained v2 on read and required first destination confirmation. Changing the display language persisted v3 with its original target, mode, opt-in, Provider revision and synthetic key intact. |
| Same-ID unpacked version change | Both browsers retained the v2 data after the fixture switched to a v3-enabled package in a different directory under the same test ID. In this setup the updated Options initially received the older worker view. Edge completed migration after an explicit extension reload. Chrome's update procedure remained inconclusive. Keep the Chrome unpacked update and both store update cases open. |
| Screenshot inspection | Reviewed the allowed state in both installed brands and the Simplified Chinese denial at 360 pixels. The disclosure and endpoint remained readable without page overflow. |
| `check_file_sizes.py . --soft 300 --hard 500 --entry-max 100 --ext .ts,.tsx,.mjs,.html,.css --lang en` and local TypeScript import scan | 92 handwritten source files, zero threshold violations and no exceptions. The longest file has 298 lines. The scan excludes dependency and generated directories, build and test output, declarations, lockfiles and non-source assets. 53 production modules had no local import cycle and no import from Translation Core to a higher layer. |

Repeat the native grant procedure in a disposable desktop profile. Load the target build and use Options to save synthetic default Providers at a custom-port endpoint for each loopback spelling and a synthetic HTTPS host. Click the setup action under the exact endpoint. Check the native browser permission prompt, the selected host grant and the exact v3 acknowledgement. Deny and retry the IPv4 case. Revoke its host grant and verify restoration in Options. Edit the same Provider to a different port and path, then verify that the existing browser grant still requires the new exact acknowledgement. The procedure tests permission and setup. It makes no Provider request.

For migration, seed the exact v2 envelope with a selected Provider, synthetic key, explicit target, Preview and Universal Mode in the trusted worker of a fresh installed package. Open Options, verify the Provider asks for first confirmation, and record the unchanged v2 revision. Change the locale through Options. Verify the next persisted v3 revision, intact settings and key, unchanged selected Provider ID, and empty confirmation map. The separate unpacked-version probe uses a shared public test key across two disposable build directories and a fixture-only version increase.

## Packaged Universal Mode verification

December 14, 2026. The owner-approved top-level Commands route runs in the Chrome and Edge development packages. A fresh field can be prepared without draft capture. The worker admits one new invocation after a verified idle interaction and a new command. The resulting task uses the current selected Provider and the guarded editor path. The shipped interface includes localized setup and retry guidance, status, Cancel, Preview with explicit replacement, and Undo. Settings still default Universal Mode to off.

| Source change | Files and responsibilities |
| --- | --- |
| Created | `entrypoints/universal-content.ts` wires the isolated document. `src/runtime/universal-invocation.ts` owns worker dispatch and document authorization. `src/runtime/universal-document.ts` owns local preparation, claims and editing state. `src/runtime/universal-action.ts` connects the authorized port to the editor task. |
| Created | `src/website-integration/universal/composition-readiness.ts` tracks interaction metadata. `src/ui/UniversalControls.tsx` presents the in-page controls. `tests/fixtures/translation-runtime/packaged.ts` drives the built targets and `tests/e2e/universal-dispatch.spec.ts` verifies the packaged workflow. |
| Updated | `wxt.config.ts`, `entrypoints/background.ts` and `src/runtime/translation-wire.ts` wire Commands, temporary access and typed messages. The two app catalogs, `tests/integration/manifest.test.ts` and `tests/fixtures/translation-runtime/harness.ts` cover copy, the emitted permission boundary and the controlled receiver. |
| Removed and dependencies | No source files were removed. The existing dependency versions, lockfile, settings schema and five domain boundaries carry forward. |

Commands below use `corepack pnpm@12.29.0` and Node.js 24.24.0. Build and test runs use a fresh staged copy with short, separate Playwright output paths.

| Command or procedure | Observed result |
| --- | --- |
| `pnpm install --frozen-lockfile --strict-peer-dependencies --reporter=append-only`, `pnpm run prepare:extension`, `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check` | Passed. |
| `pnpm run build:chrome` and `pnpm run build:edge` | Both Manifest V3 packages built. Each has nine files and is about 832 KB including the isolated React controls bundle. Each target matched by relative path and SHA-256 across two fresh builds. |
| `pnpm run test --maxWorkers=1` and `pnpm run test:integration --maxWorkers=1` | 153 unit and 63 integration tests passed. |
| `pnpm run test:e2e tests/e2e/universal-dispatch.spec.ts --workers=1 --output <fresh-short-path>` | Eight tests passed across both package targets. They cover consent, a missing target, initial composition, explicit retry, streaming completion, Preview, keyboard replacement and cancellation, Undo by button and command, isolated composers, an intervening edit, a truncated stream, same-origin navigation, locale changes during a request, and switching the mode off. Requests only contained the eligible draft and zero selected context. Every test that exercised the form observed zero submits. |
| `pnpm run test:e2e --workers=1 --output <fresh-short-path>` | 134 tests passed, including the eight packaged cases. |
| Separate compact screenshot probe with both package targets | Both passed at a 360 px viewport with reduced motion and long mixed-script text. Reviewed retry, receiving, Preview, replacement, Undo and failure. The Preview body scrolls within the panel, keeps both actions reachable by keyboard and does not widen the page. |
| `check_file_sizes.py . --soft 300 --hard 500 --entry-max 100 --ext .ts,.tsx,.mjs,.html,.css --ignore .output,.wxt,playwright-report,test-results --lang en` | 100 handwritten files scanned. Zero warnings, hard violations, or entrypoint warnings. The longest is `src/runtime/universal-document.ts` at 299 lines. All extension entrypoints were also checked explicitly. No approved exceptions. Dependency and generated output, declarations, lockfiles and non-source assets were excluded. |
| Local TypeScript import scan and package inspection | 59 production modules, 176 local import edges and no cycles. Translation Core imports no higher layer. The isolated entry's local transitive imports exclude the credential store and the Provider fetch path. |

The packaged test driver uses Chromium for both target builds. It loads a disposable copy with a fixture-only receiver grant, uses a DevTools toolbar action for temporary source access and invokes the registered command listener. Separate Windows runs use the unmodified target package and a browser-managed grant from Options. Source and receiver use distinct host names. The only credentials used in these runs were synthetic loopback keys.

| Windows probe on the unmodified package | Chrome 158.0.8127.109 | Edge 159.0.4402.55 |
| --- | --- | --- |
| Native Translate and Undo | Native shortcuts acquired fresh source access. First press sent zero requests. Refocus and a second explicit command sent one draft-only request. Keyboard Preview confirmation wrote the result, native Undo restored the original and the form recorded zero submits. | Same outcomes. |
| Active Provider revocation | Removing the grant through the real permissions API closed the held SSE socket. The original stayed intact. A new command showed access guidance and produced zero additional attempts. | Same outcomes. |
| Active Provider endpoint edit | Changing the path through Options closed the held SSE socket. The existing host grant remained. A new command required confirmation and produced zero additional attempts. The original stayed intact. | Same outcomes. |
| Natural idle and wake | With extension ports closed and the worker inspector detached, the worker target disappeared after about 30 seconds. A native command started a new worker target and sent zero requests on preparation. Refocusing and invoking again completed Instant Replace and native Undo with zero submits. | Same outcomes. |
| Windows Microsoft Pinyin | A trusted composition was active before the shortcut. The browser reported no new source access and there was no request or form submission while composing. | Same outcomes. |

The Windows Pinyin probe did not observe a trusted `compositionend` in the same document after simulated native confirmation or a focus change. Reloading the fixture allowed the normal retry, Preview and Undo in both browsers. The packaged Chromium test separately verifies in-document recovery after composition driven by the browser input protocol. Keep manual same-editor recovery with Windows Pinyin open before full IME acceptance.

Two verification issues were resolved during this run. Playwright's default screenshot caret handling temporarily changed the editor's inline style, so the revision guard correctly refused the subsequent write. The final tests capture with `caret: 'initial'` and retain the guard. A new assertion then found that activating Cancel from the keyboard left focus outside the original editor. The controls now return focus when it came from the active editor. The assertion failed on both previous bundles and passed on both rebuilt targets. Desktop Preview screenshots in both browsers showed the unchanged source, readable original and translation, and explicit Replace and Cancel controls.

To repeat desktop verification, load the matching unpacked directory in a disposable profile. Set a synthetic default Provider on a numeric loopback receiver and serve a form and focused textarea from `localhost`. Enable Universal Mode, choose a target and grant the exact endpoint from Options. Press `Ctrl+Shift+9`, verify zero requests, move focus out and back, and press it again. In Preview, use Tab to reach Replace draft and press Enter, then use `Ctrl+Shift+8` on the focused translated field. To test invalidation, hold the receiver's SSE response open during revocation or an endpoint edit, and measure both closure and attempts. For natural wake, close Options and detach from the extension worker while keeping a browser-level inspector for target status. Wait for the worker target to disappear before pressing the native shortcut on a fresh document. For IME, start real Windows Pinyin composition in the textarea before first activation and observe trusted composition and actual network attempts separately.

This verification covers the approved top-level route. A separate Chrome for Testing 140.0.7339.207 run saved translation settings and selected a synthetic default Provider in Options. The driver could not confirm the browser permission prompt for that candidate, so native translation on 140 remains unverified. Desktop popup focus, embedded frames, dedicated precedence and the five authenticated site editors remain separately gated. TC-18 still requires its full viewport, locale, motion and accessibility matrix. The common browser floor, full packaged active-worker-loss regression, real Provider release matrix, selected release icon packaging and outbound distribution remain open.

## Desktop acceptance and empty-draft feedback

December 14, 2026. P6-04 reached its scoped acceptance on Windows using installed Chrome 158.0.8127.109 and Microsoft Edge 159.0.4402.55. Both browsers used disposable profiles with the unchanged target packages for the desktop matrix, real browser permission prompts and a synthetic HTTP loopback receiver on a separate hostname from the test page.

| Desktop coverage | Observed in both brands |
| --- | --- |
| Microsoft Pinyin in the original editor | Passed on a fresh page and after editor preparation. Windows scan-code input started an actual Pinyin composition. The Translate chord produced zero requests while composing. Selecting `你好` updated the exact field and was followed by a trusted key release outside composition. The approved refocus and explicit retry in the same document sent one complete draft with zero context messages. Preview left the original intact until confirmation, and native Undo restored the committed draft. The fixture's page identity stayed the same. |
| Defaults, disclosure and working paths | English, unset target, Instant Replace and opt-out defaults. Missing setup and an actual permission denial produced zero requests. Allowing the exact destination enabled both modes. Partial streaming preserved the input. Keyboard cancellation restored focus, and native and button Undo worked. |
| Errors and concurrency | Truncated streams, HTTP 401 and 500, empty Provider completion and the streaming timeout preserved the draft. A newer same-field request disconnected the older stream. Independent fields retained separate requests. Subsequent edits survived both late completion and Undo. |
| Invalidation and bounded access | Same-document URL changes, mode-off, destination edits and Browser Provider grant removal interrupted the active response. Sensitive-code, read-only and embedded fields showed unavailable guidance while preserving the field and producing zero requests. The source form submission count stayed zero in the exercised cases. |
| Settings localization | A Simplified Chinese selection persisted across reopening Options with the same target, translation mode and opt-in. |

The native Pinyin path reported a `compositionend` with `isTrusted === false` after the committed candidate. The earlier probe counted only trusted end events, which made its status appear active after Windows had finished. The acceptance probe checked the committed text, the subsequent trusted non-composing key release and the unchanged document identity. The production code still requires verified readiness and an explicit retry. The local review fixture distinguishes these event observations while the extension keeps its existing trust boundary.

The desktop run also exposed incorrect feedback for a zero-length draft. The wire guard already kept it off the network, but the controls displayed a generic failure. `src/website-integration/editor/editor-task.ts` now returns the existing `NO_DRAFT` outcome after an authorized blank or whitespace-only capture and before dispatch. The original snapshot and the strict wire contract are preserved. `tests/e2e/universal-dispatch.spec.ts` covers both cases, the specific localized message and zero Provider requests in both target packages.

Ran a frozen install, WXT prepare, strict type checking, ESLint, Prettier and both builds in a fresh staged copy under Node.js 24.24.0 and Corepack pnpm 12.29.0. `pnpm run test --maxWorkers=1` passed 153 tests. `pnpm run test:integration --maxWorkers=1` passed 63 tests. The targeted `tests/e2e/universal-dispatch.spec.ts` run passed 12 tests, and `pnpm run test:e2e --workers=1 --output <fresh-short-path>` passed all 138. Across the old and new packages, `universal-content.js` was the only changed bundle artifact per target. The final scan covered 100 handwritten files with zero size violations. The 59-module import scan found zero cycles and zero forbidden core or isolated-content dependencies. Two existing source and test files were edited, with zero files removed and zero dependency changes.

To repeat the native IME case, load the target package in a fresh profile and focus the local textarea. Use Windows Microsoft Pinyin and type `nihao`, invoke Translate before selecting the candidate and verify zero egress. Select the candidate using the native keyboard and verify the committed Chinese text in the same document. Invoke Translate again, follow the refocus prompt if present, and inspect the one submitted draft at the loopback receiver. Confirm the Preview, use Undo and verify zero form submits. Repeat once with a newly opened document and once after the initial preparation prompt. Keep this evidence separate from the Playwright protocol-driven IME fixture.

Dedicated adapters, toolbar activation, frame expansion, the minimum supported browser floor and store distribution retain their existing acceptance gates.
