# Phase 3 Translation Core Module Plan

**Approved and delivered.** 2026-12-14. The owner approved the 12-file P3-02 scope. The implementation and observed outcomes are recorded in the [verification report](PHASE_3_VERIFICATION.md#p3-02-translation-core-verification).

## Goal and boundaries

Compose a structured translation request from one complete draft, one resolved target language, one style and optional normalized conversation data. Route one in-flight request per editor identity, cancel superseded or invalidated work, and expose typed progress and completion. Use the implemented Provider port, plain TypeScript and existing tests. The browser runtime and manifests, settings and permissions, editor and DOM access, translated text writes, Undo, Preview UI, commands, localization catalog and dependencies stay outside this plan. Capture and UI integration have their own approved plans. Use synthetic data for deterministic tests and separately authorized live quality sampling.

## Proposed files

| File | Cohesive responsibility | Estimated lines |
| --- | --- | ---: |
| `src/translation/context-types.ts` | Own normalized conversation messages, collection result and effective context values. | 30–65 |
| `src/translation/context-budget.ts` | Own byte/token estimates, default and hard limits, and capacity reservation for rules, draft, framing and output. | 85–155 |
| `src/translation/context-processor.ts` | Select deduplicated, whole scoped messages under count and budget, with a quote first and chronological emission. | 95–160 |
| `src/translation/styles.ts` | Stable built-in style IDs and versioned instructions, and validated isolated custom guidance. | 55–100 |
| `src/translation/prompt-composer.ts` | Validate target language, compose role-separated bounded messages, and return projected read-only context for the task. | 90–160 |
| `src/translation/task-contract.ts` | Own opaque routing identity, start input, cancellation reason, progress and terminal state types. | 60–110 |
| `src/translation/task-manager.ts` | Per-scope request ownership, abort, progress routing, stale settlement checks and identity-safe cleanup. | 125–220 |
| `tests/unit/context-budget.test.ts` | Cover default and hard limits, language-sensitive estimates, known/unknown windows and full draft retention or rejection. | 95–170 |
| `tests/unit/context-processor.test.ts` | Cover quote priority, order, duplicate IDs, empty fallbacks, caps and normalized messages. | 90–160 |
| `tests/unit/prompt-composer.test.ts` | Cover six style IDs, version and custom boundary, target and source behavior, data separation and injection fixtures. | 110–190 |
| `tests/unit/task-manager.test.ts` | Cover concurrent scopes, supersession, cancellation, stale progress/results, timeout and identity-safe cleanup. | 150–250 |
| `tests/integration/translation-core.test.ts` | Verify end-to-end orchestration through the existing Provider contract with representative complete, interrupted and cancelled wire cases. | 95–175 |

Update the existing ADR-002 and ADR-005, API contracts, testing and continuity documents after verification. Production entrypoints and existing Provider files need no edits under this plan.

## Ownership, interfaces and dependencies

| Owner | Proposed contract and guarantee |
| --- | --- |
| Context types | `ContextCapture` distinguishes unavailable, deliberately omitted and available. `ContextMessage` carries an opaque capture-scoped ID, trusted conversation order, `self`, `other` or `unknown` role, and text. A separately captured quote is optional and may also appear by the same ID. Account identities, raw DOM identifiers and element references stay in Website Integration. |
| Context budget | Estimate the serialized payload contribution in UTF-8. Apply the lower of user limit, hard system limit and remaining request capacity. Preserve the full captured draft even when context is empty or over budget. Reject a draft that cannot be budgeted with a typed actionable outcome. |
| Context processor | `selectContext(capture, budget): EffectiveContext` prefers one resolved quote, then recent unique whole messages, emitted in dialogue order. A fitting quote consumes one message slot and its token estimate. Preserve distinct messages with identical text when their stable IDs differ. Missing, failed or disallowed capture yields empty context. |
| Styles and prompt | Six stable IDs map to versioned instructions independent of translated labels and UI locale. Validate and bound custom guidance separately from built-ins. `composeTranslationPrompt(input)` keeps fixed rules and resolved BCP 47 target in the system message and serializes custom guidance, context and the complete draft as distinct data fields in the user message. Built-in style restrictions stay inside fixed rules. The model infers the source language and receives no tool capabilities. |
| Task contract | Runtime supplies an already verified `tabId`, `frameId`, document identity and opaque editor ID plus a fresh `taskId`. Frozen task input holds mode, target, style, complete capture and trusted Provider configuration. Progress carries exact task identity. Terminal outcomes are complete, failed or cancelled. A cancellation reason identifies explicit cancel, supersession or scope invalidation. Neither progress nor failure contains a replacement candidate. |
| Task manager | `start(input, observer?)` claims one slot and returns a task outcome promise. `cancel(scope, taskId, reason)` invalidates only a matching current task. Replace the slot before aborting its predecessor. Settle cancellation independently of whether the Provider honors abort. Recheck identity on progress, terminal result and cleanup. Keep volatile state scoped to the manager instance. The manager receives an injected `TranslationProvider`. The future write owner revalidates the active task, results, source text, revision, scope and permissions immediately before any write. |

The manager imports the task contract, Provider interfaces/errors and prompt composer. The composer imports styles, budget, context processor and type-only contracts. The processor imports budget and context types. Budget and style definitions own no orchestration. Context and task contracts own no network calls, browser imports or DOM. Runtime and UI can later consume the contracts without reverse imports. Keep the persisted preferences and API Key lifecycle outside these files.

## Proposed limits and tradeoffs

- Preserve the defaults of 10 messages and 2,000 context tokens. For this slice propose ceilings of 50 messages, 4,000 estimated context tokens and 16 KiB of encoded context. A quote shares those ceilings. Declare the values in one module and exercise exactly-at-limit and above-limit tests. Review the ceilings in [ADR-005](../architecture/ADR/0005-context-and-token-budget.md) after implementation and targeted live runs.
- Use `ceil(0.75 * UTF-8 bytes)` as the initial estimate of each serialized payload contribution. The measured peak was 309 prompt tokens over 490 bytes for the emoji sample. Add role/framing allowance and measure on the actual composed prompt. The factor is conservative for the tested corpus and can under- or overestimate other tokenizers. Favor less context near small model windows. Keep the independent context byte and item bounds.
- Reserve the full rules and draft estimate, at least 128 tokens for template overhead, and expected output capacity of at least 512 tokens or twice the estimated draft plus 128, whichever is larger. Unknown models use a conservative 4,096-token planning budget. Use a larger window only from verified trusted capability evidence. This planning budget does not declare universal model support. A structured overlength failure preserves the draft. Select within known remaining headroom without sending a vendor-specific parameter.
- Keep the quote whole when it fits and skip it when it cannot fit. Order input and test deterministic ties. Prefer last usable messages when the context budget is small. Treat context and custom style as instruction-bearing untrusted inputs in structural tests. Constrain output to the existing verified plain-text completion contract. Assess meaning and tone separately with bilingual human review and live models when available.

A model-tokenizer dependency could improve precision for the model it recognizes, at the cost of bundle size, maintenance and unsupported model fallbacks. Estimate-only allocation with independent caps keeps the initial implementation scoped and makes replacements local to budget policy. A new tokenizer, persisted model capability schema, wider permissions or UI behavior requires a separate decision where applicable.

## Implementation and verification

| Order | Stage | Verification |
| --- | --- | --- |
| 1 | Add context types and limits. Check serialized byte accounting and headroom. | `pnpm exec vitest run tests/unit/context-budget.test.ts` and `pnpm typecheck`. Test emoji, CJK, unknown windows and no draft truncation. |
| 2 | Implement context selection, styles and role-separated prompt composition. | Run the three P3-02 prompt/context suites. Verify quotes, unavailable context, defaults, stable built-ins, custom isolation and injection-like delimiters. Review the emitted encoded data. |
| 3 | Add scoped task contract and manager. | `pnpm exec vitest run tests/unit/task-manager.test.ts`. Include delayed Provider abort, repeated start/cancel, progress after cleanup, independent frames/documents/editors and observer failures. |
| 4 | Run core and Provider integration, regression and package checks. | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, both builds, `pnpm test:integration`, `pnpm test:e2e` and a source-size/cycle scan. Verify source-only changes leave storage-only permissions and entrypoints unchanged. |
| 5 | Reuse the [synthetic corpus](PHASE_3_VERIFICATION.md#context-spending-probe-for-p3-02) and measure composed prompts with the approved test models. | Compare estimate with reported prompt usage and verify failures at smaller known windows. Record actual counts and note the limits of model-specific evidence. Keep 2,000 as the default. |

## Review gate and downstream work

Owner approval covered the 12 paths and contracts above. The [task board](TASK_BOARD.md) tracks native grants and commands, product runtime wiring, browser compatibility, and five consented live website sessions. The next proposed implementation covers [fixture-based editor work](PHASE_4_EDITOR_PLAN.md).
