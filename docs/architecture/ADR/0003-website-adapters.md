# ADR-003 — Website adapters and composer identity

**Status · Proposed**

## Context and problem

The five launch sites can differ in framework state, DOM, conversation routing, focus and virtualized history. Generic selectors alone cannot prove that the active editor owns a transcript or that the host accepted a mutation.

## Options considered

- One generic DOM heuristic has little adapter code and poor ownership and regression isolation.
- Fully separate editor and translation stacks duplicate state protection and core behavior.
- Share small generic DOM primitives and a normalized editor contract. Keep site-specific discovery, context and mutation strategy in five adapters.

## Proposed decision

Use the third option. Generic infrastructure supplies native textarea and contenteditable primitives, revision/lifecycle observation and cleanup. Site adapters prove focused input and conversation ownership, gather bounded available context and quoted messages, and select a write strategy. Runtime handles commands and task coordination. A normalized snapshot carries identity, revision and input eligibility, with local DOM references never serialized. Do not finalize selector APIs or capabilities until the site probes find real constraints. Resolve exact Reddit and X surfaces through Q-03.

## Consequences and migration

Adapter changes stay scoped to one site and its fixtures unless evidence justifies refining a shared contract. A wrong conversation model would force later changes across routing, context, preview and Undo. Ambiguous editor or container ownership causes an unavailable action or draft-only fallback where safe. Virtual lists contribute available scoped messages only. Support for frames, shadow roots and route variants depends on evidence and grants.

## Revisit and verify

P1-02 and TC-10 through TC-14 require live checks per site before implementation contracts stabilize. Record editable kind, framework re-render, scope, quotes, IME, input replacement, focus, virtualization and frame routing. Review when a site's editor or app routing changes. [Compatibility matrix](../../quality/COMPATIBILITY.md) · [Draft writes](0007-draft-write-and-undo.md)

## 2026-12-14 product resolution

Q-03 selects Reddit Chat and X private direct-message/Chat composers for the dedicated adapters. All five named integrations still require separate testing. The owner also approved FR-015. Its generic editor path can serve an eligible public text field without adding a public conversation collector or changing the dedicated site acceptance surfaces. Share safe editor primitives and give eligible dedicated adapters priority when their site and conversation checks succeed. [Universal Mode proposal](0010-universal-input-translation.md)

## Phase 1 evidence - 2026-12-14

Anonymous HTTP checks reached Discord and Telegram Web A/K. Reddit Chat redirected to `www.reddit.com/chat/`. X required sign-in, and WhatsApp Web returned 400 in that probe. Treat those routes as test inputs. Use authenticated synthetic conversations to verify focused editor identity, conversation reuse, scoped messages and quote, IME and host write behavior before finalizing the adapter paths. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## P4-02 local context boundary · 2026-12-14

The fixture-verified collector accepts a current editor snapshot and an adapter-owned conversation visit. It verifies the same connected light-DOM editor, conversation and transcript before extraction and before returning. Conversation and transcript roots must be distinct. The transcript cannot enclose the composer. A resolver supplies bounded message body references, local identities and order, and one quote identity scoped to the transcript. Generic extraction reads visible text and hands normalized messages to the core.

A shared normalized boundary keeps future selectors and quote lookup local to each adapter. Real adapters still need evidence for reliable conversation identity, bounded lookup, virtualized content, and authoritative writes. If a site's DOM does not expose trustworthy boundaries, use draft-only context for a verified composer. [Implementation evidence](../../development/PHASE_4_CONTEXT_AND_UNIVERSAL_PLAN.md#implementation-and-verification)

## First live Discord evidence

One authenticated Edge server channel exposed a top-level Slate rich multiline textbox and separate chat transcript. A visible Slate candidate suffices for further experiments. It does not establish scoped conversation ownership on a site with parallel editors or panels. Verify authoritatively editable writes, native focus and IME, quote ownership, thread isolation and browser variants before freezing the Discord adapter selectors. [Observation](../../development/DISCORD_CHANNEL_OBSERVATION.md)

## Discord channel and reply identity

One isolated Edge server-channel trial proved the scoped editor and bounded transcript using the route and mounted row identity. The reply control belonged to the composer and exposed no reliable message reference. The candidate resolver therefore omits the quote unless explicit metadata resolves to a unique mounted row in the owned transcript. The fixture verifies that rule independently. [Evidence](../../development/PHASE_5_DISCORD_CHANNEL_VERIFICATION.md)
