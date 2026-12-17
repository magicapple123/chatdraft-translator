# Architecture Decision Records

Each record gives its decision status and validation scope. The product behavior inherited from the owner remains in the [PRD](../../product/PRD.md). Where an ADR depends on product approval, the [risk audit](../../development/PROJECT_RISK_AUDIT.md) records the exact question. A proposal becomes accepted when evidence, prerequisites and any required approval are recorded. Preserve old records and link superseding decisions.

| ID | Subject | Owner decision or validation gate |
| --- | --- | --- |
| [ADR-001](0001-stack-and-boundaries.md) | Stack, dependency governance and domain boundaries | P1-05, P1-06 |
| [ADR-002](0002-mv3-and-task-lifecycle.md) | Manifest V3 runtime and task lifecycle | P1-01 |
| [ADR-003](0003-website-adapters.md) | Website adapter and composer ownership | P1-02, Q-03 |
| [ADR-004](0004-provider-and-streaming.md) | OpenAI-compatible Provider and streaming | P1-03, Q-02 |
| [ADR-005](0005-context-and-token-budget.md) | Chat context, prompt styles and token budgeting | P1-03 |
| [ADR-006](0006-settings-and-api-keys.md) | Local settings, migration and Key isolation | P1-04 |
| [ADR-007](0007-draft-write-and-undo.md) | Draft write and Undo verification | P1-02 |
| [ADR-008](0008-permission-strategy.md) | Host permissions and trusted dispatch | P1-01, Q-01, Q-02, Q-04 |
| [ADR-009](0009-application-localization.md) | English-default application localization | P1-05 |
| [ADR-010](0010-universal-input-translation.md) | Opt-in Universal Mode for focused webpage editors | FR-015 approved. The top-level Commands route is implemented and has scoped installation evidence. |
| [ADR-011](0011-instagram-direct-message-adapter.md) | Instagram Direct Message adapter and per-site settings | Owner-directed 2026-12-15. Implemented with packaged Chrome/Edge tests and one installed Edge live check. |
| [ADR-012](0012-executable-agent-contract.md) | Executable agent context and permission to replace prose with gates | Owner-directed 2026-12-16. Implemented as context budgets, typed registries, checkers, scenario ledger and tests. |
| [ADR-013](0013-multi-site-adapter-registry.md) | Ten-site dedicated adapter registry contract and per-site origin grants | Owner-approved batch 2026-12-18. Registry and contract landed; eight new adapters and their live acceptance remain in progress. |
| [ADR-014](0014-emoji-finder-protocol.md) | Emoji finder protocol v4 and description-only data boundary | Owner-approved batch 2026-12-18. Core, parser, panel and fixture E2E landed; live-site and real-Provider acceptance pending. |

## Phase 1 checkpoint - 2026-12-14

The existing ADRs link their relevant [Phase 1 observations](../../development/PHASE_1_VALIDATION.md). Their technical dispositions remain Proposed. The [Phase 2 module plan](../../development/PHASE_2_MODULE_PLAN.md) is submitted for P1-06 review. Product choices stay in the PRD, and production verification stays linked from the task board.

## Phase 2 decision status - 2026-12-14

ADR-001 is accepted for the Phase 2 toolchain. ADR-006 and ADR-009 are accepted for versioned settings and the two extension-page locales. Credential and translation-surface verification remain open. ADR-002 and ADR-008 gained scaffold evidence with their broader designs still proposed. See [Phase 2 verification](../../development/PHASE_2_VERIFICATION.md) and the [Provider proposal](../../development/PHASE_3_MODULE_PLAN.md).

## Phase 3 decision status - 2026-12-14

ADR-002 accepts the core task ownership and cancellation contract. Browser routing and editor commit require their later evidence. ADR-005 accepts the implemented context limits and prompt structure after deterministic tests and live model sampling. Branded editor experiments inform the current proposal in ADR-007. [P3-02 verification](../../development/PHASE_3_VERIFICATION.md#p3-02-translation-core-verification) · [P4-01 plan](../../development/PHASE_4_EDITOR_PLAN.md)

## Phase 4 editor decision status - 2026-12-14

ADR-007 accepts P4-01 local editor guards and the verified textarea and plaintext fixture paths. Apply site-level host state checks and trusted runtime routing before expanding compatibility claims. Browser-managed host removal evidence contributes to ADR-008 validation. [P4-01 results](../../development/PHASE_4_EDITOR_PLAN.md#implementation-and-verification)
