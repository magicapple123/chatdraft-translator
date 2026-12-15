# Phase 4 Context and Universal Editor Module Plan

**Approved and delivered at fixture scope.** 2026-12-14. P4-02 and P4-03 are independent fixture-based slices after P4-01. They share the verified editor binding and write guard. The existing product requirements, settings model, site coverage and permission policy govern.

## P4-02 scoped context capture

Collect complete, bounded message excerpts from the currently verified conversation. The site supplies the conversation and transcript roots and an explicit message resolver. Retain context in memory for the translation task. Dedicated selectors, permission grants, request dispatch and Preview UI remain in their respective milestones. This covers FR-006 and exercises TC-02 and TC-05.

| File | Responsibility | Estimated lines |
| --- | --- | ---: |
| `src/website-integration/context/conversation-contract.ts` | Define local conversation/transcript identity and a site-supplied, bounded candidate and quote resolver. | 40–80 |
| `src/website-integration/context/message-text.ts` | Read bounded visible plain text from a verified message body. Exclude nested editors, hidden decoration and nontext payloads. | 65–125 |
| `src/website-integration/context/capture-conversation.ts` | Tie collection to a current editor snapshot, check roots and candidate membership, and produce normalized capture or draft-only fallback. | 105–175 |
| `tests/fixtures/conversation-context/index.html` | Provide adjacent conversations, nested and hidden content, embedded editors, repeated messages and replies. | 45–95 |
| `tests/fixtures/conversation-context/fixture.ts` | Expose only the fixture's explicit editor, conversation and ordered message resolver to browser tests. | 65–100 |
| `tests/e2e/conversation-context.spec.ts` | Verify isolation, quote resolution, budgets, disconnection, changes of conversation, and draft-only fallback through production core composition. | 140–240 |

The capture function accepts a current P4-01 snapshot and requires its local binding to prove both the editor and transcript belong to the same conversation visit. Treat the transcript as a designated descendant whose scope excludes the editor. Refuse broad page roots, foreign documents, disconnected nodes and stale visits. Validate again before returning. The adapter supplies message body, opaque ID, ordered position, optional reliable role and quote identity. Include only complete usable bodies inside that transcript. Keep equal messages with different IDs. Resolve one verified quote, and serialize capture using the existing `ContextCapture` shape. Translation Core retains responsibility for quote priority, deduplication, token budgeting and prompt construction.

Cap candidate enumeration and per-message text work before composition. Use the 50-message core ceiling as the upper bound on emitted capture and record conservative DOM read limits and their fallback behavior during implementation. Leave a quote slot that the core can prioritize. An unresolved quote does not invalidate a proven transcript. Ambiguous scope, collection error or lost ownership yields unavailable context. Read neither raw HTML nor other conversations. A site's display and virtualized-history behavior require site-specific verification.

Implement contract and text reader first, followed by ownership checks, projection and fixture tests. Dependencies flow from capture to the local contract, text reader and type-only editor/core contracts. Core and editor never import the context implementation. Run `pnpm typecheck` after the new modules and `pnpm exec playwright test tests/e2e/conversation-context.spec.ts --workers=1 --output <short-new-directory>` after fixture integration. Exercise both branded browsers with the same synthetic cases. Confirm Unicode, order, quote inclusion and refusal before any out-of-scope text reads.

## P4-03 generic focused editor eligibility

Implement the approved opt-in Universal Mode's local draft-only boundary on synthetic webpages. Exercise the path after the caller supplies current mode and browser-authorized invocation evidence. P1-07 and the later runtime slice still own native Commands, popup focus, temporary grants, frame routing and production disable propagation. Support text and search inputs, native textarea and supported plaintext contenteditable shapes. This covers the local parts of FR-015, TC-05, TC-06, TC-08 and TC-20.

| File | Responsibility | Estimated lines |
| --- | --- | ---: |
| `src/website-integration/editor/native-text-control.ts` | Own the shared prototype setter, input notification, caret and exact native value constraints for text fields. | 60–100 |
| `src/website-integration/editor/textarea.ts` | Delegate the verified textarea behavior to its shared native control implementation. | 15–35 |
| `src/website-integration/editor/text-input.ts` | Restrict and bind an HTML input to the supported native text/search operations. | 30–65 |
| `src/website-integration/universal/eligibility.ts` | Check focused candidate and sensitive-field metadata without reading values. | 90–155 |
| `src/website-integration/universal/focused-draft.ts` | Bind explicit enabled invocation and eligible field to a shared editor session and draft-only capture. | 75–135 |
| `tests/fixtures/universal-editor/index.html` | Supply generic, protected, controlled and adjacent field fixtures with explicit submission counters. | 45–95 |
| `tests/fixtures/universal-editor/fixture.ts` | Drive per-invocation authorization, mode toggles, focused candidates and guarded transactions. | 75–100 |
| `tests/e2e/universal-editor.spec.ts` | Verify ordinary fields, denied and disabled paths, metadata screening before read, cancellation and Undo invalidation. | 150–250 |

Apply the enabled flag, trusted invocation, scoped browser access and eligible dedicated adapter precedence before creating the generic binding. Require one focused editor with exact document/frame provenance supplied by the caller. Validate form and field metadata first. Refuse credentials, payment and one-time codes, other clearly sensitive controls, protected routes, ambiguous focus and noneditable fields. Inspect only necessary element/form metadata. Read exactly the one eligible draft. Emit an omitted context capture and route authorized writes and Undo through P4-01. Disabling generic mode, grant loss and document changes dispose the binding. Show no support for metadata or external browser paths that the tests cannot yet prove.

Keep the shared setter beneath adapters and preserve P4-01 behavior with the existing characterization tests. Generic eligibility depends on editor contracts, never on Provider or browser APIs. The composition module calls eligibility and binds the existing session. Lower modules do not import the generic path. Implement the shared native operation first, validate the P4-01 suites, add the generic eligibility and then exercise both modes with fixture tests. Run `pnpm typecheck` and `pnpm exec playwright test tests/e2e/universal-editor.spec.ts --workers=1 --output <short-new-directory>`, then repeat in installed Chrome and Edge. Use input-read counters for excluded and adjacent fields and a submission counter on each fixture.

## Shared completion checks

Each slice runs frozen-install authoring checks, unit and integration tests, both builds, packaged browser regression, dedicated branded fixture coverage and file-size/import scans. Record fixture and eventual runtime/website evidence separately. Maintain ADR-003, ADR-005 and ADR-010 as applicable, contracts, testing, compatibility and continuity records. The owner can approve both file-level slices together. P1-02 and P1-07 still gate claims for live websites and end-to-end browser access.

## Implementation and verification

The product owner approved both file-level slices. The 13 new source and fixture files and the change to the existing textarea adapter follow the inventory above. The native text-control module owns the prototype setter, length/line-break checks, input notification and caret placement. It depends on the editor contract. The textarea and text input adapters use it and continue to expose their specific access functions. The textarea export and callers stayed at their original paths. Extension entrypoints and dependencies stayed unchanged.

P4-02 resolves a quote by exact ID under the verified transcript and limits projection to 50 messages including the quote. Each resolver receives a budget of 64 recent candidates. For a candidate body, text reading verifies up to 32 ancestors and visits at most 96 body nodes. It discards the excerpt when it would exceed 2,048 UTF-16 code units. The limits bound synchronous DOM work and are independent of the core budget of 10 messages and 2,000 estimated tokens by default. The collector discards hidden, nested editor and nontext branches and retains distinct messages with identical text. It verifies transcript ownership and the current binding before text extraction and again before returning. Loss of ownership, disconnection and collection errors produce an unavailable capture. The runtime still verifies the draft snapshot before any dispatch, including a draft-only fallback.

P4-03 binds an authorized invocation to a focused element and a trusted tab, frame and document identity. One binding allows one explicit capture with an omitted context. Field screening checks present metadata, visibility and the actual form owner before any value read. It covers standard sensitive autocomplete tokens, credential/payment/identity wording, known sensitive paths, CSS text masking and marked private fields. These checks cannot classify unlabeled sensitive information or all custom editors. The generic single-line writer rejects newlines before mutating. The bound workflow rechecks metadata and access at its write gates. Disabling the mode, losing authorization or changing the bound document aborts the local lifetime and clears Undo. Caller-provided composition state covers an IME session that started before this binding. The runtime owns real evidence for that state and cancellation of an associated Provider request.

| Exact command or procedure | Actual result |
| --- | --- |
| Node 24.24.0, Corepack pnpm 12.29.0, then pnpm install --frozen-lockfile and pnpm prepare:extension in a fresh verification copy | Passed. The lockfile hash matched the workspace. |
| pnpm format:check, pnpm lint and pnpm typecheck | Passed. TypeScript strict remained enabled. |
| pnpm build:chrome and pnpm build:edge | Passed. Eight files per artifact were identical by relative path and SHA-256 to a fresh build of the pre-change source. The inherited workspace outputs differed from both clean builds in CSS and dependent bundle names. |
| pnpm test --maxWorkers=1 and pnpm test:integration --maxWorkers=1 | 145 unit and 57 integration tests passed, including both manifest checks. |
| pnpm exec playwright test tests/e2e/draft-editor-lifecycle.spec.ts tests/e2e/draft-editor-write.spec.ts --workers=1 --output &lt;fresh-short-path&gt; immediately after extraction | All 38 existing editor tests passed across the two projects before generic feature work. |
| pnpm test:e2e --workers=1 --output &lt;fresh-short-path&gt; | 96 checks passed across both projects with bundled Chromium. Each project ran 12 scoped context, 13 universal, 19 original editor and four packaged settings checks. |
| Set CHATDRAFT_TEST_BRANDED=1 and run pnpm exec playwright test tests/e2e/conversation-context.spec.ts tests/e2e/universal-editor.spec.ts tests/e2e/draft-editor-lifecycle.spec.ts tests/e2e/draft-editor-write.spec.ts --workers=1 --output &lt;fresh-short-path&gt; | 44 fixture checks passed in Chrome 158.0.8127.109 and 44 in Edge 159.0.4402.55. They asserted zero submissions. |
| Run check_file_sizes.py . --soft 300 --hard 500 --entry-max 100 --ext .ts,.tsx,.mjs,.html,.css --lang en --top 8 before and after the change, and inspect the five WXT entrypoints | Exit 0 both times. The inventory grew from 64 to 77 files. Zero over 300, zero over 500 and zero entrypoints over 100 lines. The longest new file is the 294-line Universal Mode browser suite. |
| Parse relative imports among src and entrypoints with the TypeScript preprocessor | 43 production modules with no relative import cycles. Reviewed Website Integration imports and confirmed they use local editor operations and type-only core contracts. |

The scan excludes generated WXT and package output, dependency and Git directories, browser artifacts, declarations, lockfiles and file types outside the command. There are no generated files within the delivered source scope, removals, or approved exceptions. Functional equivalence of the textarea extraction is evidenced by the native and React textarea regression, including focus, multiline edits, host state and Undo. Real site textarea and editor behavior remain separate acceptance cases.

### Popup and document targeting probe

Use a temporary MV3 extension with only activeTab, scripting and a popup. Open a synthetic loopback page with one focused native textarea in a disposable headless browser process. Load the fixture with Extensions.loadUnpacked. Resolve its browser tab target with the tab filter in Target.getTargets, then open the popup with Extensions.triggerAction. Focus the popup's Translate button. Query the active tab from the popup and run a metadata-only injection in the top frame. Record its active element ID and returned document ID, then target that exact document ID in a second injection.

Chrome 158.0.8127.109 and Edge 159.0.4402.55 each returned frame 0, the original textarea ID and matching document IDs. Both the popup and webpage reported focus in these headless runs. A first run passed a page target and each browser rejected the action until it received a tab target. The completed procedure exercised no draft values or Provider calls. Desktop focus, native keyboard accelerators, permission prompts and real extension dispatch retain their own acceptance checks.
