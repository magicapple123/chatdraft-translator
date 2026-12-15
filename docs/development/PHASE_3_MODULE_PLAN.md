# Phase 3 Provider Module Plan

**Approved and delivered.** 2026-12-14. This plan covers P3-01. See the [transport verification](PHASE_3_VERIFICATION.md) and the separate [P3-02 proposal](PHASE_3_CORE_PLAN.md) for task lifecycle, styles and context allocation.

## Scope

Implement one testable OpenAI-compatible Chat Completions transport. Use the existing pinned toolchain, Zod, Fetch, ReadableStream and TextDecoder. The production packages continue to carry the Phase 2 settings surfaces. Connect the transport to the worker, Provider configuration, authorization and translation UI through later approved work.

The [Phase 1 evidence](PHASE_1_VALIDATION.md) includes a compatible Ollama response with text, `stop` and `[DONE]`. A deliberately truncated fixture emitted `stop` alone. That evidence supports testing the initial completion contract. Hosted HTTPS behavior, real optional permission grants and practical model limits remain P1-03 validation items.

## Files and ownership

| New file | Responsibility | Estimated lines |
| --- | --- | ---: |
| `src/translation/provider.ts` | Own the Provider interface, request and controls, exact-endpoint authorization port, and progress and result types. | 45–90 |
| `src/translation/provider-errors.ts` | Define sanitized error codes and map transport, status and protocol failures. | 40–85 |
| `src/translation/openai/endpoint.ts` | Validate the configured Base URL and derive the exact Chat Completions destination. | 65–130 |
| `src/translation/openai/sse.ts` | Decode bounded UTF-8 and frame SSE events without interpreting provider JSON. | 100–185 |
| `src/translation/openai/completion.ts` | Validate supported chunks, text, finish reason and terminal evidence. | 95–175 |
| `src/translation/openai/request-deadline.ts` | Compose cancellation and deadlines with deterministic disposal. | 35–70 |
| `src/translation/openai/openai-compatible.ts` | Authorize and dispatch one request and compose transport and completion. | 110–190 |
| `tests/unit/provider-endpoint.test.ts` | Exercise configured URL variants, canonical loopback and zero-egress rejection rules. | 85–150 |
| `tests/unit/provider-sse.test.ts` | Exercise line and byte boundaries, malformed UTF-8, framing and buffered limits. | 90–170 |
| `tests/unit/provider-completion.test.ts` | Verify chunk order, usable text, positive completion and rejection of unsupported output. | 80–150 |
| `tests/integration/openai-compatible.test.ts` | Verify authorization order, request payload, cancellation, deadlines and sanitized errors with controlled Fetch. | 125–225 |
| `tests/integration/loopback-provider.test.ts` | Exercise a local receiver, truncated and complete responses, redirect refusal and zero requests after failed preflight. | 100–185 |

Update the existing ADR-004, API contracts, testing and continuity records with the actual results. Keep the example corpus, browser outputs and secret material separate from account data. The proposal adds no dependencies.

## Contracts and dependency direction

- `TranslationProvider.translate(request, controls): Promise<CompletedTranslation>` accepts a trusted capture of one Provider configuration, an API Key and already-composed messages. Controls carry a caller signal, deadline and optional bounded progress callback. It returns a full result or rejects with a stable typed error. Progress cannot satisfy the completed result type. Raw exceptions, response bodies, authorization headers and credentials remain outside UI messages and diagnostics.
- `resolveChatCompletionsEndpoint(baseUrl): URL` validates raw and parsed authority, then constructs the destination. A root base uses `/v1/chat/completions`. An explicit supported prefix receives `/chat/completions`. Preserve the configured scheme, host and port. Accept HTTPS and explicitly configured canonical HTTP loopback. Verify `localhost`, `127.0.0.1` and `[::1]` as separate variants before claiming each. Reject other HTTP hosts, disguised authorities, embedded credentials, query strings, fragments and ambiguous paths. The browser's wider host pattern never supplies the exact destination.
- A required trusted authorization callback receives the exact URL and the provider configuration identity immediately before egress. It must attest to the saved endpoint, current host grant and first-transfer disclosure under Q-01/Q-04. Missing or stale authorization results in zero Fetch calls. In this slice tests inject synthetic authorizations. The later runtime owner derives real permission and disclosure state. Use redirect errors and omit cookies and browser credentials. The API Key goes only into the outgoing authorization header for the validated destination.
- Read chunks incrementally. Enforce bounded event, total response and output sizes, UTF-8 decoding, SSE line framing and JSON validation. Support comments, blank event separators, multiple `data:` lines, CR/LF variants and documented usage-only chunks. Require a single supported choice with usable text, `finish_reason: stop` and a framed `[DONE]` terminal event in order. Missing markers, EOF after partial data, extra choices, tool output, unsupported framing, empty text and invalid events yield typed failures. Review other wire dialects only with measured evidence.
- The overall deadline covers preflight, fetch and consumption. Use bounded header wait, a caller-connected signal and disposal of request timers and stream readers. Distinguish timeout, user cancellation, network error, authentication, rate limits, interrupted streams, invalid or empty output and an unsupported transport. Start retries only through a later explicit task action.
- The concrete transport depends on the lower-level endpoint, deadline and completion components plus the public Provider contracts. Completion depends on SSE events and the contracts. SSE and endpoint validation stay independent of dispatch. Runtime integration uses the Provider interface and supplies authorization. Translation and wire types own no DOM, browser permissions or settings IO. This one-way import graph leaves existing entrypoints, settings schema, UI and site adapters outside the change.

## Implementation and verification

| Order | Work | Verification |
| --- | --- | --- |
| 1 | Implement contracts, error mapping and endpoint validation. | `pnpm test` and `pnpm typecheck`. Verify exact custom ports and prefixes, lexical authority and protected transport. |
| 2 | Implement SSE framing and then the positive completion contract. | `pnpm test`. Exercise UTF-8 and byte boundaries, truncation following `stop`, an out-of-order terminal event, control/error events, oversize input and empty result. |
| 3 | Compose deadlines, authorization and Fetch. | `pnpm build:chrome`, `pnpm build:edge` and `pnpm test:integration`. Verify zero egress on failure, one authorized request and safe abort/timeout and redirect handling. |
| 4 | Verify the full slice and update the audit trail. | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, both test suites and `pnpm test:e2e`. Review the import graph, manifest and source-size report. |
| 5 | Retest an approved local model, then a separately authorized hosted service when available. | Record loopback and HTTPS cases independently with synthetic inputs, service/model versions, terminal sequence and sanitized status. Real grant and disclosure checks remain separate. |

## Choices, risk and migration

The transport-only slice keeps implementation independent of site and settings changes. A combined Provider settings and transport change would require committing to storage, user disclosure and permissions interfaces before proving the wire boundaries. Waiting for hosted credentials would postpone deterministic tests for local and synthetic endpoints. Collect real Provider evidence before claiming compatibility. Use type-stable errors and one positive completion contract so a measured provider-specific exception need not affect adapters or UI.

P3-02 still needs long, multilingual and near-window measurements on more than one model. Reserve room for the complete draft and expected output. Treat 2,000 as the user context default and measure an independent system ceiling. See [ADR-004](../architecture/ADR/0004-provider-and-streaming.md), [ADR-005](../architecture/ADR/0005-context-and-token-budget.md) and the [product baseline](../product/PRD.md).

Approval covers the P3-01 files, ownership, contracts and test scope above. Later runtime connection and additional permission changes have their own decision and verification.
