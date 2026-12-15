# P4-01 Draft Editor Module Plan

**Approved and delivered.** 2026-12-14. The owner approved the ten-file fixture scope for FR-002, FR-008 through FR-010 and FR-012. The recorded results cover TC-05 and TC-06 at the local editor boundary.

## Goal and scope

Bind a draft and subsequent Undo to one focused, connected editor and a verified local conversation. Read and track the intact draft, guard complete translation commits and verify the host state after a write. Exercise native and React-controlled textarea plus proven plaintext contenteditable shapes. Use synthetic documents and the existing Chrome and Edge test toolchain. Runtime routing, permission changes, website selectors, message collection, Universal Mode eligibility, shortcuts and UI have their own tasks. Authenticated site writes require their separate evidence and adapter plans.

## File-level plan

| File | Responsibility | Estimated lines |
| --- | --- | ---: |
| `src/website-integration/editor/editor-contract.ts` | Own local binding, editor identity, revision and operation types, and the native read/write capability. | 50–95 |
| `src/website-integration/editor/textarea.ts` | Read and write native textareas with ownership checks, a native value change and the verified input notification. | 55–105 |
| `src/website-integration/editor/plaintext-editable.ts` | Read the supported plain-text DOM shapes and constrain editing, selection and newline handling to verified paths. | 95–175 |
| `src/website-integration/editor/editor-session.ts` | Track a bound editor's identity, revision, IME, relevant mutations, focus, node lifetime and disposal. | 100–180 |
| `src/website-integration/editor/draft-transaction.ts` | Own the before-write guard, task/result binding, host verification, and the guarded restoration decision when a write is unconfirmed. | 120–205 |
| `src/website-integration/editor/undo.ts` | Own the one-use in-memory snapshot, validity checks and verified restoration intent. | 60–115 |
| `tests/fixtures/draft-editor/index.html` | Provide the mounted fixture, native fields, plaintext and rich controls, independent forms and visible focus targets. | 30–65 |
| `tests/fixtures/draft-editor/fixture.tsx` | Wire the controlled React editor, synthetic conversations, event observers and local fixture harness. | 75–100 |
| `tests/e2e/draft-editor-write.spec.ts` | Verify editing, native and controlled state, text shape, selection, continued typing, guarded Undo and zero submissions. | 130–245 |
| `tests/e2e/draft-editor-lifecycle.spec.ts` | Verify revision, input mutation, IME, task invalidation, focus, node replacement and same-node conversation switches. | 110–220 |

Update ADR-007, API contracts, testing, compatibility, and the existing continuity records with actual outcomes. No new dependency or WXT entrypoint is needed. The fixture may use Vite to compile its TypeScript and React entry into memory. The tests consume public Website Integration interfaces.

## Contracts and dependency direction

- `editor-contract.ts` defines a local editor binding identifying the node, opaque composer and current conversation, plus an explicit adapter-supplied eligibility check. The native access port owns the supported state, read and logical write. Keep DOM references local.
- Native adapters depend on the editor contract. They require the given connected node and exact ownership, preserve normal focus, and return an explicit unavailable or unconfirmed state for unsupported edits. The textarea fixture must retain the edit after a React render. The plaintext adapter needs a verified serialization and round trip before enabling a path. Screen rich nodes, nested editors and ambiguous newline shapes before a mutation.
- `editor-session.ts` tracks one binding and a monotonic revision. It takes a snapshot with source text and revision at trigger. It observes input and IME and accounts for synchronous changes and pending relevant DOM mutations at final validation. The same node in a different conversation requires a fresh binding. A disposed or detached editor session becomes ineligible.
- `draft-transaction.ts` consumes the session and the completed task contract by type. It checks the current task, exact binding, editor and conversation identity, no IME, unchanged draft text/revision, focus eligibility and current authorization before an edit. Use a synchronous final guard and verify the applied value and host state. Preview Confirm uses that same path. Any compensating restore must be allowed by the adapter and match the exact just-written state and revision. Host and user mutations after the write invalidate recovery.
- `undo.ts` uses the same guarded transaction path for an independently proven restoration. Its snapshot is the original text, exact post-write text, post-write revision and binding from a verified write. Subsequent user/host edit, composition, conversation switch, detachment, revocation or disposal invalidates it. A successful restore consumes it.

The dependency direction is `undo → draft-transaction → editor-session → editor-contract`. Native read/write modules also depend on editor-contract. The transaction accepts capabilities through the editor binding and imports only the public core result type. Translation Core imports no editor module. The fixture wires modules, owns its synthetic site state, and tests public operations. Tests and production adapters remain independent. Extension Runtime can later compose these primitives with proven browser focus, grant validation and real site adapters.

## Verification and order

| Order | Work | Verification |
| --- | --- | --- |
| 1 | Add the contract, native operations and fixture. Establish text behavior and controlled state. | `pnpm typecheck` and `pnpm exec playwright test tests/e2e/draft-editor-write.spec.ts --workers=1 --output <short-new-directory>`. Exercise empty, mixed-language, CJK/emoji, multiline, quotes, exact trailing breaks and preservation of input selection or appropriate caret placement. |
| 2 | Add local session ownership, revision and IME. | `pnpm exec playwright test tests/e2e/draft-editor-lifecycle.spec.ts --workers=1 --output <short-new-directory>`. Include input changes that restore the same text, programmatic mutation, composition start/update/end, third-party focus, multiple editors and conversation changes on the same node. |
| 3 | Add the transaction and Undo. | Run both suites. Cover old task, incomplete response, user edit, IME, disabled editor, stale scope, disconnect, write reconciliation, Undo after edits, repeat Undo and user-only submit. Observe the state after render and after a subsequent native type action. |
| 4 | Run regression and inspect package effects. | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, both MV3 builds, unit and integration suites with `--maxWorkers=1`, and full browser tests with `--workers=1`. Run the source-size and import scans. Repeat focused native/controlled checks using installed Chrome and Edge. |

If a plaintext fixture cannot round-trip a shape without changing adjacent DOM, selection, host state or submission behavior, record the exact case and keep that shape unavailable. Require fixture evidence for a local editor path before using it in an adapter. P4-02 and P4-03 share the verified primitives after their own designs. P5 retains live validation per site.

## Editor probe evidence

Use a disposable browser profile with a plain textarea and a React 19.3.1 controlled textarea in a form. Give the controlled field a known value, count its onChange calls and provide a type=button render trigger. Compare assignment through the instance property with the textarea prototype setter followed by a bubbling input event. Verify the next render, original focus, a subsequent native text insertion and zero submissions. Exercise Chromium IME through Input.imeSetComposition and Input.insertText, observing composition and input signals.

Chrome 158 and Edge 159 both produced zero React changes and reverted the direct value assignment after render. Both produced exactly one React change with the prototype setter and input event, retained the value after render and accepted more typing. Both produced a composing input followed by compositionend.

A separate probe used Page.createIsolatedWorld in both browsers. It invoked the setter and input event from a separate JavaScript world that could not read the page's React change counter. The page's React handler received one change. The value survived render, retained focus and accepted further typing. Packaged content script routing and real host applications require separate validation.

For plaintext-only contenteditable with white-space: pre-wrap, select the current content and invoke the native insertText command with two lines separated by two line feeds, then with a multiline value ending in one line feed. In both brands each invocation returned success and emitted trusted input events. Each attempt left two element nodes and three line feeds in innerText. The raw textContent and innerText each differed from the requested replacement. The adjacent rich editable kept its link, focus stayed in the tested editor and no form submission occurred. Fixture implementation needs stricter postconditions than the native command's success flag. [ADR-007](../architecture/ADR/0007-draft-write-and-undo.md)

## Implementation and verification

The [file-level plan](#file-level-plan) lists the ten added source and fixture files. The six production modules bind a light-DOM editor to one conversation visit, track revision and IME, require a complete current task, verify native and host values, and establish a one-use in-memory Undo. The scope uses the existing dependencies, task result types and manifest. All eight files in each MV3 artifact match the corresponding P3-02 package byte for byte. The packages deliver the settings experience.

Native textarea writes use the prototype setter and one bubbling input notification. The browser fixture verifies the separate React state across a subsequent render and native typing. A React render can mirror a new default value in textarea child nodes. The session tracks the live value and input events for textarea while monitoring child content in supported plaintext editors. An adapter calls `invalidateDraft()` for known host changes with no DOM signal. Keep the editor session active before task capture so it can receive the start of IME composition.

The supported plaintext shape is a focused standalone `contenteditable="plaintext-only"` element using `white-space: pre-wrap`. It can contain text nodes and one terminal bare break when empty or after a trailing LF. The DOM write replaces those contents with text and an optional caret placeholder. Verification uses the logical draft and checks continued typing after the final newline. Rich nodes, nested editing hosts and ambiguous break layouts fail eligibility. Revisit the supported shapes with real per-site DOM, host state and isolated extension routing.

The transaction waits up to 500 ms for the host verifier. Positive proof and a matching post-write revision establish Undo. If the host explicitly rejects a write, compensation requires its explicit restoration proof and the same current task, access, editor, text and revision. A timed-out or stale edit remains unconfirmed. A new user edit during verification is preserved. A consumed or invalidated Undo snapshot cannot write again.

### Commands and outcomes

Run with Node 24.24.0 and Corepack pnpm 12.29.0. In a fresh copy, run the frozen install and WXT preparation before authoring checks. Use fresh short output paths for Playwright on Windows.

| Command | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` and `pnpm prepare:extension` | Passed with the existing lockfile. |
| `pnpm format:check`, `pnpm lint` and `pnpm typecheck` | Passed after typing the fixture verifier without an unused callback parameter. |
| `pnpm test --maxWorkers=1` | 145 passed. |
| `pnpm build:chrome` and `pnpm build:edge` | Both passed. All eight artifacts per target match P3-02. |
| `pnpm test:integration --maxWorkers=1` | 57 passed. |
| `pnpm test:e2e --workers=1 --output <short-new-directory>` | 46 passed in Playwright Chromium. This comprises eight packaged settings checks and 38 editor fixture checks across the two project runs. |
| `CHATDRAFT_TEST_BRANDED=1` plus `pnpm exec playwright test tests/e2e/draft-editor-write.spec.ts tests/e2e/draft-editor-lifecycle.spec.ts --workers=1 --output <short-new-directory>` | 19 passed in Chrome 158.0.8127.109 and 19 passed in Edge 159.0.4402.55. On PowerShell set `$env:CHATDRAFT_TEST_BRANDED = '1'` in the test shell. |

Early Playwright execution failed before the fixture mounted. The Vite library bundle needed an explicit React production environment define. After correcting setup, controlled verification exposed the textarea default-value mirror described above. The regression checks the actual controlled owner state, focus and continued typing. All final fixture runs asserted zero submissions. The fixture uses Chromium composition events. Operating-system IME, rich host editors, integrated runtime and authenticated websites retain their own acceptance checks.

The source-size scan checked 68 handwritten code and configuration files and exited 0. It found zero files over 300 or 500 lines. Production entrypoints were checked separately at 12–20 lines. The test fixture's 110-line bundle entry wires the synthetic React owner and operation probes. Its composition is cohesive. The lifecycle suite reached 278 lines after adding timeout and invalidation coverage. The scan excludes dependencies, Git data, generated WXT and build artifacts, reports, lockfiles, declarations and nonsource types. The six editor modules have no cycles. Their only imports into Translation Core are types.

### Browser-managed access check

Load a temporary unpacked MV3 fixture in each installed browser with `scripting`, required access to numeric IPv4 loopback and a separate optional `localhost` pattern. Start a numeric-loopback page, register permission listeners in a trusted fixture page, then change the fixture's browser-managed access to specific sites using the browser's Extensions management page. Add and remove the numeric-loopback site there. Use fresh profiles and synthetic content. For each step compare permission membership with an attempted title-only script injection.

Both browsers initially reported access and successful injection. Withholding access made both false. Adding the exact site restored both. Removing it made both false again. The permission event sequence was removed, added, removed. The separate optional hostname remained ungranted. A first Edge raw debugging pipe timed out before version discovery. The repeated two-browser run used Playwright's browser debugging session and passed. The native optional prompt, Commands gesture, publisher disclosure and application invalidation still need integrated verification. [Compatibility](../quality/COMPATIBILITY.md)
