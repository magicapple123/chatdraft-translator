# ADR-005 — Context allocation and style rules

**Status · Accepted for P3-02 processing and prompt composition. Site collectors and release validation remain pending.**

## Context and problem

The user defaults to 10 messages and up to 2,000 context tokens, with configurable values, quote priority and a separate system safety ceiling. Provider context windows and tokenization vary. Conversation text is untrusted, and the draft must stay intact.

## Options considered

- A single character or token limit for draft and context is simple and can remove the draft or silently exceed provider budgets.
- Model-specific tokenizer packages improve estimates for known models and bring coverage and bundle overhead.
- Use a conservative, multilingual estimate for contextual allocation, explicit byte bounds, and tested provider/runtime limits.

## Proposed decision

Keep Collector, Processor and Composer boundaries. Prefer the resolved quote and then recent unique messages within limits. Render the selected set in conversation order with the quote labeled. Represent unknown authorship as unknown. Treat the draft as an intact dedicated field, and reserve instructions, draft and output headroom before allocating context. Estimate context under the minimum of the user budget, system ceiling and known Provider headroom. Also cap bytes, message count, observer/read effort, and response size independently. Scope and budget all capture. Unavailable context becomes empty. If the complete draft does not fit, return an actionable error without truncating it. Determine ceiling values from Phase 1 evidence.

Use fixed translation instructions with versioned, stable style IDs, localized style labels, and custom prompts stored separately. Place conversation and draft in structured, bounded untrusted data. Preserve structural precedence for custom style instructions and pass no tool capabilities. Treat output as plain text and require the verified completion contract. Prompt tests and human meaning/tone review cover model variability.

## Consequences and migration

Conservative limits may deliver fewer messages on long conversations. Changing the estimate later need not migrate saved settings or modify adapters if the independent budgets and message model stay stable. Increasing the context policy or data fields sent to a service warrants a privacy review. Role and timestamp uncertainty should never expand capture.

## Revisit and verify

P1-03 uses multilingual, emoji, mixed-language, quote-heavy, long-draft and near-window cases with multiple providers. Compare estimate against reported usage where available, derive a non-default hard ceiling, and review regressions after changing prompts or provider profiles. [Verification](../../quality/TESTING.md) · [Privacy](../../security/PRIVACY.md)

## Phase 1 evidence - 2026-12-14

One local model and template added 100, 254, 226 and 295 prompt tokens for synthetic Latin, Chinese, emoji and mixed-script context over a 31-token baseline. The observed spread informs the multilingual corpus. Repeat with exact archived inputs, longer drafts, an output reserve and other representative models to estimate error margins and the system ceiling. The user default remains 2,000 and draft text stays outside context truncation. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## P3-02 planning evidence - 2026-12-14

A shared corpus produced 229 and 309 incremental prompt tokens from 490 UTF-8 bytes of emoji for DeepSeek and Ollama, respectively. Ollama also returned a complete two-token output at 3,953 prompt tokens on a confirmed 4,096-token window. The proposed core plan uses conservative estimated capacity, independent context size and count limits, and a separate output reserve. The current measured floor covers the corpus only. Validate the estimate again against the composed production prompt, representative long translations, and trusted per-deployment model limits. Preserve the frozen defaults of 10 messages and 2,000 context tokens. [Corpus and results](../../development/PHASE_3_VERIFICATION.md#context-spending-probe-for-p3-02) · [Proposed module plan](../../development/PHASE_3_CORE_PLAN.md)

## P3-02 implemented policy - 2026-12-14

The default remains 10 messages and 2,000 estimated context tokens. The processor caps selection at 50 items, 4,000 estimated context tokens and 16 KiB of encoded context. It charges JSON array delimiters, commas and field escapes. The estimate is 0.75 times UTF-8 bytes rounded up. The planner budgets the system and draft-only user messages, 128 framing tokens and the larger of 512 tokens or twice the JSON draft estimate plus 128 for output. The minimum of user limits, independent safety caps and remaining estimated capacity constrains context. The initial model fallback is 4,096 planning tokens. Only a trusted runtime capability can supply a different confirmed window. A draft that cannot fit intact produces DRAFT_TOO_LONG.

The plan kept estimate-only allocation to avoid a tokenizer dependency. The cap probe selected 45 of 80 messages with a prioritized quote. Its 5,263 encoded context bytes estimated to 3,948 context tokens. DeepSeek reported 1,702 total prompt tokens. Ollama reported 1,762 at an 8,192-token loaded window. A 20-line draft completed with all markers at a forced 4,096-token local window and the planner refused the same draft at 2,048. Test coverage supports this initial policy. Release checks should sample other tokenizers, reserve needs and translation meaning. UTF-8 estimation may reject longer drafts for capable deployments until their window is verified. [Corpus and actual results](../../development/PHASE_3_VERIFICATION.md#composed-prompt-model-probes)

## P4-02 bounded DOM acquisition · 2026-12-14

Give an adapter a maximum of 64 recent candidates, then cap capture at 50 complete messages including any verified quote. Inspect up to 32 ancestor elements and 96 descendant nodes for a candidate body. Discard bodies above 2,048 UTF-16 code units. The limits constrain local synchronous DOM reads before the core estimates token or byte cost. They can be tuned after measuring real chat DOMs without a settings migration. Treat the full selected excerpt as data. Missing quotes are omitted. Unproven transcript ownership or collection errors yield unavailable context. Core budgeting still applies the user defaults, output reserve and whole-draft requirement. [Fixture evidence](../../development/PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## Implemented preference validation

Version-four settings enforce the existing 50-message and 4,000-estimated-token safety maxima, with defaults of 10 and 2,000. A zero in either setting disables contextual selection. The trusted worker snapshots the selected style for the active task. Dedicated adapters will consume the context preferences through the approved runtime path. Universal Mode leaves the context array empty.
