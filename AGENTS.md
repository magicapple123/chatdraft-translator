# ChatDraft Translator Agent Guide

ChatDraft Translator helps users translate a draft inside a supported chat composer. Keep the draft under the user's control and leave message submission to the user. The [PRD](docs/product/PRD.md) owns product scope and frozen decisions. The [TDD](docs/architecture/TDD.md), [contracts](docs/architecture/API_CONTRACTS.md), and [ADRs](docs/architecture/ADR/README.md) describe technical boundaries and decision status.

## Start each task

1. Read this guide, the [PRD](docs/product/PRD.md), [TDD](docs/architecture/TDD.md), [current state](docs/development/CURRENT_STATE.md), [handoff](docs/development/HANDOFF.md), [task board](docs/development/TASK_BOARD.md), and [changelog](docs/development/CHANGELOG.md).
2. Read relevant ADRs, contracts, [test specifications](docs/quality/TESTING.md), and any tool-specific instructions. Tool-specific rules may supplement this guide within their scope. Report missing documents and conflicts.
3. Inspect the branch, HEAD, recent commits, working tree, unknown files, dependencies, code, tests, and runnable scripts. Verify claims against the actual checkout. Preserve work whose ownership or intent is unclear. Coordinate file ownership when the owner authorizes parallel agents.
4. For a new handoff, report the documents read, stage, Git facts, working features, open work, discrepancies, task scope, and decision blockers before development. Treat versioned project files, repository history, and repeatable evidence as the shared record. Write down verified decisions that would otherwise live in a conversation.
5. For multi-file or cross-module work, state the objective, affected modules and files, order, tests, and risks. Apply the approval threshold below to qualifying coding tasks. When a requirement, approved architecture, safety boundary, scope, permissions, privacy promise, dependency, or service requirement would change, pause the affected work. Record the problem, cause, scope, options, consequences, recommendation, and owner decision needed.

## Product and engineering rules

- Preserve the frozen behavior in the PRD. Use only the user-selected Provider and the context needed for their active composer. Collect on explicit translation only. The user controls replacement and sends all messages. Protect drafts against failures, partial streams, stale work, cancellation, chat switches, and user edits.
- The owner-approved current release scope is Discord server channels. Discord direct messages and threads, plus dedicated Telegram Web, Reddit, X, and WhatsApp Web adapters, are deferred to later milestones. Keep Universal Mode independent and opt-in.
- Keep Content Scripts out of the credential store. Keep network and Key handling in trusted extension contexts, and keep website DOM operations in site integration. Provider and adapter boundaries are enforced in imports and review, as are scoped permissions, sender validation, and safe diagnostics. Use the [privacy specification](docs/security/PRIVACY.md). Do not add chat or translation history, secret or content logs, automatic sending, telemetry, or a developer backend.
- Use TypeScript strict and the approved stack. Reuse appropriate code, prefer explicit contracts and native capabilities, and keep repository artifacts and technical writing in English. Use English code identifiers, comments, logs, errors, commits, issues, and PRs. The Simplified Chinese README and interface resources are localized content. Keep both READMEs aligned.
- Initialize the interface in English and support a persisted, explicitly selected `zh-CN` locale. Keep UI, target, and source languages independent. Localize all user-visible copy, including accessible names and error guidance, through shared catalog keys. Update both catalogs together. Verify fallback, interpolation, formatting, layout, and live switching without changing a task or draft.
- Follow the [UI guidelines](docs/design/UI_GUIDELINES.md) and [interaction specification](docs/design/INTERACTION_SPEC.md) for calm, low-interference surfaces, keyboard access, motion, focus, and screenshot review.
- Keep requirements tracked from PRD to architecture, code, tests, and actual acceptance. Add or update tests for behavior changes. Write regressions for fixes. Record fixtures, real browsers, real sites, and live Providers as separate evidence. Apply least privilege, preserve user data and existing edits, and get the required confirmation for destructive or bulk filesystem operations. Keep local-only environment details and credentials out of versioned files.

## Modular Architecture and File Size Governance

### Plan before coding

A coding task that touches **three or more source files** or is estimated to involve **200 or more lines of code** requires a file-level module plan and product-owner approval before implementation. Small isolated edits and genuinely single-file scripts are exempt. Other review and safety requirements still apply.

Include the task boundaries, file-level directory layout, each new or substantially changed file's responsibility and estimated length, dependency direction and cycle prevention, public contracts and types with owners, implementation order from foundational modules upward where practical, verification commands at each stage, and expected risks and compatibility constraints. Continue within the approved plan without requesting approval for each file. Stop and obtain approval for material changes to architecture, scope, public interfaces, or file responsibilities.

### Module and dependency boundaries

Keep Extension Runtime, Website Integration, Translation Core, Product UI, and Infrastructure distinct. Runtime entrypoints compose dependencies. Translation Core imports no site or DOM implementation. Adapters never call model APIs. Content Scripts cannot access API Keys. Providers never manipulate the DOM. Product UI uses task orchestration. New sites leave translation logic independent, and new Providers leave site adapters independent.

Give each file one cohesive kind of functionality, an accurate name, and a clear layer. Keep business logic in owned modules and explicit single-direction dependencies. Prohibit circular imports and hidden dependencies on global mutable state. Give shared contracts an owner independent of their implementations. Extract a shared abstraction when actual consumers need it. Use explicit interfaces or dependency injection when they materially improve isolation or testing. Avoid catch-all `utils`, `helpers`, `misc`, or `common` modules, speculative layers, and mechanical fragmentation into one-line files.

When extracting a module, document its responsibility, exports, dependencies, consumers, any compatibility re-export, and build or runtime entrypoint effects. Preserve existing public contracts where a safe transition is possible.

### Source size

| Handwritten source | Threshold | Action |
| --- | --- | --- |
| Healthy | ≤300 lines | Preferred size |
| Warning | 301–500 lines | Stop adding responsibilities. Split within approved scope or record an explicit split plan. |
| Critical | >500 lines | Split before marking the task complete unless the owner approves a documented exception with a follow-up. |
| Entry warning | >100 lines | Review `main`, `index`, `app`, `__main__`, extension entrypoints, and other bootstraps. Move business logic into owned modules. |

Compare strictly above the threshold. Generated code, lockfiles, declarations such as `*.d.ts`, and machine- or protocol-generated files such as `*.pb.go` or `*_pb2.py` can be exempt. Identify exemptions in the audit. Handwritten business logic remains subject to the policy.

Review a split when a file gains unrelated functions, independent changes, section-header blocks, a misleading filename, repeated cross-responsibility regressions, or a mix of UI, storage, requests, and DOM. Apply cohesion even below the limits. Record oversized legacy files and propose a separate split when they fall outside the current task.

### Behavior-preserving splits

Confirm recoverability first. Inventory the implementation, external contract, symbols, imports, consumers, tests, dynamic imports, string references, reflection, and hidden coupling. Use characterization tests for critical gaps within approved scope. Plan the symbol migration, compatibility, and verification and obtain approval for a qualifying split plan. Move one cohesive responsibility at a time and verify each meaningful step. Preserve business and user behavior, contracts, data formats, runtime behavior, errors, and permissions. Keep feature work separate. Record bugs discovered during a split with their impact and handle fixes through a separately scoped task and approval where required.

### Verification and reporting

Run relevant type checks, lint, unit, integration, end-to-end tests and builds. Do not comment out production code, delete or weaken assertions, hide failures with `skip`, `xfail`, `@Ignore` or equivalent, weaken strictness, use unnecessary `any`, unsafe casts or suppressions, or globally disable lint rules to obtain a pass. On a new verification failure, stop that sequence, diagnose, fix within scope or safely roll back the immediately preceding step, rerun, and continue once verification succeeds. Distinguish pre-existing issues. Record exact commands and actual outcomes, including checks that could not run.

Scan file sizes before and after substantial refactoring and before substantial coding delivery. Prefer `check_file_sizes.py` from the modular-code-planner skill if available, or use a local equivalent with the same thresholds. Include extension entrypoints that a generic scanner may miss. Record file count, files over 300 and 500 lines, entry files over 100, generated exemptions, excluded directories and types, and owner-approved exceptions. Compare before and after when practical. Scanner exit `0` means no hard violation in the scanned files, `1` reports a hard violation, and `2` reports invalid usage or a missing path.

In review, confirm cohesive responsibility and naming, size, one-way acyclic imports, correct type ownership, lean entrypoints and UI, site/core isolation, preservation of observable behavior where required, appropriate tests, and reproducible verification. Report files created, modified and removed, new responsibilities, dependency changes, scanner findings and exceptions, tests, type checks and builds, known issues, and split plans. For refactors state the behavior evidence and its limits.

## Finish and hand off

Review the final diff or file inventory, source and dependency boundaries, permission and data handling, errors, type safety, and hard-coded secrets or debug code. Complete relevant verification and keep unverified results explicit. Preserve unrelated changes. Get authorization for destructive Git operations or an outbound release. Use the repository's established commit workflow and English commit messages.

Update affected contracts and test documents, the [state snapshot](docs/development/CURRENT_STATE.md), [handoff](docs/development/HANDOFF.md), [task board](docs/development/TASK_BOARD.md), and [changelog](docs/development/CHANGELOG.md) for important work. Record done, in-flight, blocked and pending tasks, known bugs and debt, unresolved approvals, and reproducible evidence. Mark `DONE` only when the actual deliverable and its required verification meet acceptance. Record risks or limits of any temporary design and its replacement condition. Finish with scope, files, results, Git state, unfinished work and the next bounded, traceable task. Changes to this guide's core rules require the owner's explicit direction or approval.
