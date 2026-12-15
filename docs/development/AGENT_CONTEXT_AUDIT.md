# Agent Context Audit and Executable Contract

Status: implemented · 2026-12-16 · branch `feature/cloud-acceptance-agent-audit` · baseline `5ab82aa`.

Owner follow-up (2026-12-16): the automation-sync rule now raises current preload to **6,603 B / 1,467 tokens** (`AGENTS.md` 4,213 B + generated 2,390 B). The measurements below are the initial audit snapshot; the addendum at the end records the current guards and measurement.

## Result

The audit replaced the old mandatory-reading instruction model with a generated brief, typed context map, executable gates and a full user-visible scenario ledger. It also added a GitHub-hosted installed-browser acceptance job.

| Context measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| Always-required start set (7 docs) | 303,856 B · 65,654 `cl100k_base` tokens | 6,163 B · 1,365 tokens (`AGENTS.md` 3,773 B + `pnpm agent:context` 2,390 B) | **−97.97% bytes · −97.92% tokens** |
| Literal step 1-2 reading route (24 docs) | 542,797 B · 113,267 tokens | same 6,163 B · 1,365 tokens | **−98.86% bytes · −98.79% tokens** |
| Whole Markdown corpus | 78 files · 1,081,071 B · 227,236 tokens | 82 files · 1,116,492 B · 236,055 tokens | +4 audit records; not preloaded |

Tokens are measured with `tiktoken` (`cl100k_base`; `o200k_base` gives the same conclusion: 65,685 → 1,372 tokens for the start set). Bytes count UTF-8. Baseline was `git ls-tree` at `5ab82aa`; after is the initial audit snapshot before the owner rule (see the addendum). The 7-doc start set was `AGENTS.md`, PRD, TDD, CURRENT_STATE, HANDOFF, TASK_BOARD and CHANGELOG. The 24-doc route was that set plus API_CONTRACTS, ADR README, all 11 ADRs, TESTING, PRIVACY, UI_GUIDELINES and INTERACTION_SPEC.

`AGENTS.md` shrank from 11,727 B to 3,773 B at the audit snapshot (4,213 B after the owner rule). The generated brief — not another prose file — carries live git and release facts, the dedicated-site registry, gate commands and reading routes. All 81 other agent-facing Markdown files are classified by `docs/agent/context-map.json`; no file is unclassified.

## What text earns context now

A statement earns always-loaded context only if one of these is true:

1. **An executable check owns it.** The rule lives in code/tests and `agent:context` only reports the command. Examples: size limits, acyclic/one-way imports, type-only shared DTOs, trust-boundary imports, doc links/anchors, requirement-to-test traceability, scenario pass evidence, permission/manifest invariants, i18n key parity, no-send assertions.
2. **An owner decision or judgment cannot be automated.** User-controlled sending, privacy/egress boundaries, scope changes, evidence honesty and ambiguous-behavior judgment remain short prose in `AGENTS.md`. Removing them would lose a decision that no current gate proves.
3. **It is a task-routed pointer.** Product, architecture, UI, privacy or testing detail is read only when that topic is in play.

Everything in the four append-only state ledgers (CURRENT_STATE, HANDOFF, TASK_BOARD, CHANGELOG — 245,036 B of the old start set) is now search-on-demand history. The 39 development-history files were 62.9% of the old corpus. The context map and contract checker make that classification explicit instead of asking every agent to read it.

## Baseline audit findings and disposition

| Finding | Disposition |
| --- | --- |
| `AGENTS.md` required 303,856 B before work and never mentioned Instagram; its scope said Discord only. | Replaced by generated context sourced from `src/dedicated-sites.ts` and PRD v1.5; the current scope is discord + instagram, Universal Mode independent. |
| File-size prose had warning/critical tiers (301–500, >500) while the script hard-failed >300 and escaped `scripts/`. | `pnpm check:sizes` is authoritative; the scanner now includes `scripts/`, and `tests/unit/source-size-governance.test.ts` proves 300/100 pass and 301/101 fail. |
| Architecture boundaries were prose only. | AST checker `scripts/check-import-boundaries.ts` enforces layers, cycles, type-only shared imports, website trust boundaries and node builtins (8 fixture tests). `tests/unit/content-closure.test.ts` proves the 51-file universal-content closure reaches no credential, storage, network, node or OpenAI module. |
| Markdown integrity was manual; `TASK_BOARD.md` had the only broken anchor. | `scripts/check-doc-links.ts` checks all relative links/images and GitHub heading anchors; anchor fixed; 9 fixture tests. |
| PRD/TC references had no test linkage; all E2E results were an undifferentiated pass count. | `tests/scenario-manifest.json` maps all 155 test titles in 25 capability scenarios to all 19 FR IDs and NFR-001–003; `verify-scenario-results.ts` proves per-project pass and reports browser products. NFR-004 is the documented non-scenario requirement. |
| TDD said Instagram context is always omitted; TESTING/COMPATIBILITY had pre-context scope text; SECURITY said nothing was released; task board called a stale table the sole status table. | Added dated superseding notes/fixes where the record is live; old snapshots remain append-only history and are not preloaded. |
| README/CONTRIBUTING ran E2E before building; README pair had a missing interaction-spec link; bug template still said 0.0.1. | Build/package/test sequence and parity fixed in both READMEs; template placeholder updated. |
| No local gate prevented console logging, `@ts-ignore` suppression or skipped/focused tests. | ESLint now errors on source `console`, unsafe TypeScript suppressions and `skip`/`only`/`fixme` in tests; the clean tree passes. |
| Release facts were copied prose in several files. | `docs/development/RELEASE_STATUS.json` is structured; `pnpm check:agent` ties it to `package.json`, both READMEs and the markdown-only tag. |

## Executable evidence

| Gate | Observation |
| --- | --- |
| `node scripts/check-agent-contract.ts` | PASS — all Markdown classified, preload 6,603/11,000 B, 15 gates, 25 scenarios/155 selectors; job-scoped gate, check-script and scenario-proof guards pass. |
| `node scripts/check-import-boundaries.ts` | PASS — 100 source files, no unresolved import, cycle or boundary finding. |
| `node scripts/check-doc-links.ts` | PASS — 82 Markdown files, 924 relative links and 290 heading anchors. |
| `pnpm check:sizes` | PASS — 191 files, 26,114 lines, 0 files >300, 0 entrypoints >100; scripts included. |
| `pnpm test` | PASS — 237 unit tests / 24 files, including contract, closure, docs, import, scenario, drift and size proofs. |
| Negative fixtures | Doc links (9 tests), import boundaries (8), scenario results (4), scenario manifest (2), source-size thresholds (3), agent-contract drift (3) all fail on deliberate violations. |
| Scenario evidence | Chromium harness 310/310 executions; installed Chrome + Edge from ZIP-extracted packages 310/310; `verify:scenarios` emits 25/25 scenario rows for both projects. |
| Hosted CI | PASS — follow-up run [49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) on commit 1d71f77: both jobs green, 25/25 scenarios and 310/310 executions per artifact (Chromium harness Chrome 160.0.8195.19; installed Chrome 159.0.8154.58 / Edge 159.0.4402.55). Earlier runs [49639473361](https://github.com/magicapple123/chatdraft-translator/actions/runs/49639473361) and [49637480086](https://github.com/magicapple123/chatdraft-translator/actions/runs/49637480086) also passed; the initial attempt on 4385470 had one transient Chromium dialog timeout, same-commit rerun passed and f27bb47 hardened the provider-form wait. |

## Limits and what is not claimed

- **No controlled multi-model A/B was run.** The empirical proof here is structural: baseline/after token counts from a real tokenizer, gate pass/fail on violations, and a 310-test browser run in real brands. It does not claim that every remaining sentence causes measurable model behavior or that a different model would use the same tokens.
- **Cloud tests stay synthetic.** Chrome and Edge are real branded binaries and the installed package comes from extracted WZIPs, but fixture pages replace Discord/Instagram; the Provider is loopback. Native permission prompts, real browser Commands keystrokes, signed-in live sites, real external Providers and store installation are not covered by this job. Fixture grant hooks and command listeners are test-only and remain labeled as such.
- The page-only fixture tests run in branded Chrome/Edge through the project channel after this change, but the scenario report proves test pass evidence, not editor-state equivalence to live sites.
- Historical documents retain their original snapshot language. The audit does not rewrite history; `pnpm agent:context` and the context map are the current route. Any new conflict with current code should be fixed at its source.
- A machine can enforce that checks fail, not that an agent chooses wisely. Judgment rules in `AGENTS.md` still require review.

## Reproduce

```sh
pnpm agent:context
pnpm check:agent
pnpm check:imports
pnpm check:docs
pnpm check:sizes
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm test:e2e:branded
```

Manual context measurement used `git ls-tree`/`git show 5ab82aa:<path>` for baseline and `tiktoken.get_encoding('cl100k_base' | 'o200k_base')`; current files were read from the working tree. Use the same commit and file categories to reproduce.

## Addendum — automation-sync owner rule · 2026-12-16

The owner asked that future AI-led changes keep this automation in step with the product. The standing rule is in `AGENTS.md`; the concrete change map is in [CONTEXT.md](../agent/CONTEXT.md#automation-stays-current), with contributor and PR-template reinforcement.

Current measurement after recording the rule: **6,603 B / 1,467 `cl100k_base` tokens** — `AGENTS.md` 4,213 B + generated 2,390 B; that is −97.83% bytes and −97.77% tokens from the 303,856 B / 65,654-token 7-doc start set (the 24-doc route goes 113,267 → 1,467 tokens, −98.70%). It stays inside the 5,000/6,000/11,000 B budgets.

The tracked Markdown corpus after these records is 82 files / 1,128,727 B / 238,978 tokens (not preloaded); the result table's corpus row is the pre-rule snapshot.

New structural drift checks in [check-agent-contract.ts](../../scripts/check-agent-contract.ts):

- each registered gate must occur in the CI job it declares (`verify` or `branded-installed`), not merely somewhere in the workflow;
- every `check:*` script in `package.json` must be registered in [agent-gates.ts](../../scripts/agent-gates.ts);
- both E2E CI jobs must invoke `node scripts/verify-scenario-results.ts`.

Three deliberate-drift unit fixtures prove each new check fails (unregistered check script; gate moved to the other job; scenario verification removed). Together with the existing scenario-manifest exact-title/PRD tests and gate registry check, structural lag now fails `pnpm check:agent` or `pnpm test`. Whether new behavior has a meaningful assertion remains review judgment; a green build cannot prove untested behavior.

Hosted follow-up evidence: [run 49643492409](https://github.com/magicapple123/chatdraft-translator/actions/runs/49643492409) on commit 1d71f77 passed both jobs (Verify extension 3m11s; Installed Chrome and Edge acceptance 4m07s), with 25/25 scenarios and 310/310 executions per artifact — Chromium harness Chrome 160.0.8195.19 for both targets, installed Chrome 159.0.8154.58 and Edge 159.0.4402.55 from extracted ZIPs.
