# ADR-004 — Provider and verified streaming

**Status · Accepted and implemented for the standalone P3-01 transport.** Runtime authorization and broader Provider compatibility remain under verification.

## Context and problem

BYOK means different compatible services can expose different path shapes, model parameters and streaming terminal markers. Partial text followed by a network close can otherwise look like a valid translation.

## Options considered

- Treat EOF or nonempty output as complete. This cannot distinguish success from a truncated connection.
- Build a registry of many dialects and model capabilities before validating any. This adds persistent complexity and still depends on provider evidence.
- Use one OpenAI-compatible interface with a bounded SSE parser, validated completion, and only measured compatibility exceptions.

## Proposed decision

Use one Provider interface and Chat Completions, including streaming progress. A base with no path uses `/v1/chat/completions`. A supported explicit API prefix retains its path and appends `/chat/completions`. Validate schemes, path normalization, authority and grants before sending. Reject credentials embedded in URLs, fragments, queries or full destinations passed by content. Use error-on-redirect fetch. Q-02 approves explicit local loopback HTTP alongside HTTPS.

For the initial dialect require a documented successful completion condition and nonempty validated plain text. Confirm the exact combination of accepted finish signal and terminal event with live evidence. Treat length, policy filtering, tool/function endings, errors and simple EOF without required evidence as failure. Support complete non-streaming JSON only as an explicitly validated compatible request path. Any opt-in or retry preserves the same completion rule and never silently resends user content. A measured compatible dialect may use a different positive terminal guarantee after review. Keep model capabilities sparse and optional, and send only supported parameters. Avoid assuming request maximum field names or window sizes by model name.

## Consequences and migration

Incompatible services may need configuration fixes, documented compatibility limits, or an explicit full-response retry. A user setting that persists vendor quirks too early creates a migration burden. Keeping capabilities internal allows per-service refinement without changing adapters, UI identifiers or the initial settings schema. Use a short, measured deadline and one shared abort signal.

## Revisit and verify

P1-03 compares current OpenAI behavior and an independent compatible endpoint with consented synthetic content when credentials are available. Exercise successful termination, optional usage chunks, transport interruption, errors, JSON-vs-SSE behavior, auth, parameters and model differences. TC-03 and TC-16 distinguish parser checks from live contract evidence. [Chat Completions reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) · [Extension network requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)

## 2026-12-14 endpoint policy resolution

Q-02 approves HTTPS and explicitly configured HTTP on the user's own machine. Proposed initial HTTP authorities are the canonical host spellings `localhost`, `127.0.0.1` and `[::1]`, with IPv6 release support dependent on verified browser grant behavior. Parse the URL and validate the supplied authority as well as the normalized destination. Some alternate numeric forms can normalize to a canonical address. Reject those ambiguous spellings, misleading hostnames, LAN or remote HTTP, embedded credentials and redirects. A permission pattern never substitutes for exact approved endpoint and port validation.

Requests originate from the trusted extension runtime and use only the selected explicitly configured and disclosed endpoint. P1-03 tests custom ports and versioned API path prefixes using synthetic data, checks actual grants and validates both IPv4 and IPv6 browser behavior. Keep the approved local policy and the experimental allowlist implementation distinct. [Permissions](0008-permission-strategy.md) · [Test cases](../../quality/TESTING.md)

## Phase 1 evidence - 2026-12-14

The intentionally truncated SSE fixture emitted `finish_reason: stop` and closed without `[DONE]`. A local Ollama 0.33.2 response with SmolLM2 135M returned nonempty text, `stop` and `[DONE]`. Propose requiring the successful finish reason, the terminal event and validated complete text in the first streaming dialect. Both browser fixtures reached custom-port numeric IPv4 and IPv6 HTTP loopback and refused redirect follow-through. Validate actual optional grants and end-to-end egress and first-transfer disclosure separately. Hosted compatibility and deadline behavior remain open. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## P3-01 contract and validation - 2026-12-14

The implementation uses HTTP `POST` with `stream: true`, one selected model and composed messages. It accepts `text/event-stream`, an indexed single choice, complete usable text, `finish_reason: stop` followed by framed `[DONE]`, and one optional intervening usage-only event. It exposes bounded progress as a distinct type. The complete response must satisfy UTF-8, event, total-size and output checks. The caller supplies one overall deadline within 120 seconds. The Fetch response headers have an additional 25-second deadline. Typed errors cover configuration, authorization, transport, stream and response failures. Extend supported request parameters or completion dialects only after measuring the Provider behavior.

DeepSeek `deepseek-flash` and Ollama 0.33.2 `dolphin3:8b` each returned the required positive completion for one synthetic translation. Tests cover denied authorization, cancel and timeout, redirect refusal, and EOF and malformed framing. Node HTTP checks passed with `localhost`, `127.0.0.1` and `[::1]`. The permission and disclosure callbacks in these runs checked fixture decisions. The extension worker still needs its live authorization, revocation and first-transfer disclosure path. [Verification](../../development/PHASE_3_VERIFICATION.md) · [Implemented contract](../API_CONTRACTS.md#provider-boundary)

The same Provider module passed a separate MV3 worker fixture in the installed Chrome and Edge builds. It verified complete streams, truncation, cancellation, zero redirect follow-through and zero egress for a denied revision. A forced stop while streaming disconnected the old port and closed the old HTTP response. A new worker completed a fresh request. This supports the volatile task boundary and leaves packaged routing and the optional grant lifecycle open. [Worker evidence](../../development/PHASE_3_VERIFICATION.md#isolated-mv3-worker-and-optional-access-checks)

## Settings connection test · 2026-12-15

The approved Settings check reuses this transport with a constant synthetic request and the selected saved Provider revision. It requires the same endpoint confirmation and current optional host permission as translation. It does not use Translation Core prompts, user drafts or chat context. A full validated stream is required for success. The UI receives only a sanitized outcome category. Unit, integration and packaged Settings tests cover success, authentication refusal, interruption and cancellation using controlled test services. No live user credential is included in this evidence.

## Addendum · 2026-12-17 (Q-03)

The Provider settings surface adds an Options-only model-list discovery request (`/models` derived from the validated base URL prefix) distinct from translation and connection testing: bearer key + JSON accept only, no draft/context, no redirects, bounded response, IDs only, no logging of key or body. The model field remains manually editable and a successful list is optional convenience; see [API contracts](../API_CONTRACTS.md#issue-batch-2026-12-17-settings-v10-popup-writes-model-lists-and-shortcut-tests).
