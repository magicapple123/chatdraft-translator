# ChatDraft Translator Agent Guide

ChatDraft Translator translates an unsent draft in the composer the user already uses. The user decides whether to replace it and always sends the message. The [PRD](docs/product/PRD.md) owns product scope; the [ADRs](docs/architecture/ADR/README.md) own accepted architecture decisions.

## Start here

1. Run `pnpm agent:context`. It prints checkout and release facts, the authoritative gates and the reading routes. If an older record disagrees with it, code and generated facts win; fix the stale record.
2. Read only the task-routed documents that apply. Those routes are choices, not a reading list. State files and verification logs are append-only evidence: search on demand, never preload them.
3. Read [docs/agent/CONTEXT.md](docs/agent/CONTEXT.md) for the context rules and how to add a gate. Do not add always-loaded instructions without an executable check or a named owner decision.

## Non-negotiable outcomes

- Only an explicit user action starts translation. Never send a message, submit a form, dispatch Enter, click a site Send control, or call a send API. Replace only after a complete validated result and the original draft is still intact; preserve the draft on every failure, cancellation, stale task or chat switch.
- Send only to the configured Provider and only the draft, selection or scoped context needed for the active composer. Keep credentials in trusted contexts; never put chat/translation history, secrets or raw content in logs, telemetry, a developer backend or unapproved storage. Do not add permissions, egress, dependencies or scope without the owner's decision.
- Respect the active release scope and explicitly recorded limits. Universal Mode and each site stay independent opt-ins. The submitted release and live privacy policy are frozen while review is pending.
- Fail closed on ambiguity or unverified host state. Undo only a verified replacement of the same unchanged editor/revision, at most once. Never weaken an assertion, lint rule or type check; fix the cause.
- Keep TypeScript strict, modules cohesive and dependencies one-way. The gates listed by `agent:context` enforce size, import boundaries, docs and delivery checks; run them rather than restating them here.
- Keep user-visible behavior, both UI locales and both READMEs aligned. Add a regression test for every fix and update the affected contract or evidence record.

## Working rules

- Before a change spanning three or more source files or roughly 200+ lines, write a file-level plan in the relevant `docs/development/` record and proceed within the owner's request. Stop for the owner on material changes to scope, architecture, public interfaces, permissions, privacy or dependencies.
- **Keep automation in step (owner rule, 2026-12-16).** Automation is part of every change: when behavior, requirements, tests, commands, gates, workflow or browser setup changes, update the affected tests, scenario ledger, CI and context evidence in the same change. Never report done while required automation is stale, skipped or unverified. See the change map in [docs/agent/CONTEXT.md](docs/agent/CONTEXT.md#automation-stays-current).
- Prefer executable enforcement: types, lints, scripts or tests. Record only the judgment and owner decisions that cannot be enforced. Evidence limits are part of the claim: keep fixture, branded-browser, live-site, live-Provider and hosted-CI evidence distinct.
- Do not create a release, tag, store update, destructive Git operation or public privacy change without explicit owner authorization.

## Verify and hand off

- Run `pnpm verify:agent` for the local gates. Hosted CI additionally runs installed Chrome/Edge from extracted archives and the scenario report; see `agent:context` for exact commands.
- Record exact commands and actual outcomes, including checks you could not run. Update affected contracts, the changelog and the current handoff/state/task records for important work; mark work complete only when its deliverable and required verification exist.
- Finish with scope, files, results, Git state, unfinished work and the next bounded task. Changes to this guide's core rules require explicit owner direction.
