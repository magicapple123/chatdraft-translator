# ADR-012: Executable agent context contract

Status: Accepted · 2026-12-16 · branch `feature/cloud-acceptance-agent-audit`.

## Context

`AGENTS.md` required every task to read a 303,856-byte start set (65,654 `cl100k_base` tokens) before inspecting the checkout. Following the secondary reading route reached 24 files and 113,267 tokens; the whole repository Markdown corpus was 78 files and 227,236 tokens. The prose repeated enforceable rules (file sizes, import layers, permission boundaries, scenario coverage) with no executable owner. Some documents contradicted each other: AGENTS omitted Instagram, TDD said Instagram context was always omitted, SECURITY said nothing was released, and the task board called a stale table the sole task table.

## Decision

1. `AGENTS.md` is the only always-loaded instruction file (byte-budgeted by `docs/agent/context-map.json`). It keeps outcomes, judgment and owner-decision boundaries only.
2. `pnpm agent:context` generates checkout facts, version/release state, dedicated-site registry, gate commands and task-specific reading routes. Records and verification ledgers are search-on-demand evidence.
3. Every agent-facing Markdown file has a primary context class in `docs/agent/context-map.json`. `pnpm check:agent` rejects unclassified files, missing route targets, budget excess, release/version drift and unregistered gates.
4. Checkable rules are code and tests, registered in `scripts/agent-gates.ts` and invoked in `.github/workflows/ci.yml`: source-size thresholds including scripts, AST import/cycle/trust boundaries, docs links/anchors, scenario-manifest integrity, scenario results and this contract.
5. `tests/scenario-manifest.json` accounts for every E2E title and PRD functional requirement. The post-run verifier renders a per-scenario evidence table for both browser projects.
6. `docs/development/RELEASE_STATUS.json` is the compact machine-readable release fact source; `src/dedicated-sites.ts` remains the source of supported-site facts.

## Consequences

- The always-loaded context is 3,773 bytes for AGENTS plus 2,390 bytes generated (1,365 `cl100k_base` tokens), a 97.9% token cut from the prior start set and 98.8% from its literal secondary reading route. Full history stays linkable without being in the default context.
- Adding a rule or a doc now requires an explicit route/classification and, when checkable, a gate; a new E2E test without a scenario entry fails unit tests.
- Some guidance remains prose by design: user-control outcomes, evidence honesty, owner approval for scope/privacy/permissions/dependencies, and judgment on ambiguous behavior. No deterministic check can prove those.
- This is structural and enforcement evidence, not a controlled multi-model task-accuracy trial. Token counts use `tiktoken` on the source text; they are not a claim about every model's tokenizer or about downstream translation quality.

## Evidence

See [the audit](../../development/AGENT_CONTEXT_AUDIT.md), [context model](../../agent/CONTEXT.md), and `scripts/check-agent-contract.ts`, `scripts/check-import-boundaries.ts`, `scripts/check-doc-links.ts`, `scripts/verify-scenario-results.ts` plus their unit tests.

## Addendum — automation-sync owner rule · 2026-12-16

The owner made keeping automation current a standing rule: behavior, test, command, gate, workflow or browser-setup changes update the affected coverage, scenario ledger, CI and context evidence in the same change. The rule is in `AGENTS.md`; the change map is in [CONTEXT.md](../../agent/CONTEXT.md#automation-stays-current). `check-agent-contract` now also requires each gate in its declared CI job, every `check:*` script in the gate registry and scenario verification in both E2E jobs, with deliberate-drift tests. Current preload after the rule is 6,603 B / 1,467 `cl100k_base` tokens. Whether new behavior has a meaningful assertion remains review judgment, not a machine-proven claim.
