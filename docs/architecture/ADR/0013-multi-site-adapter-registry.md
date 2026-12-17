# ADR-013: Multi-site adapter registry contract

Status: Accepted · 2026-12-18 · branch `feature/cloud-acceptance-agent-audit`.

## Context

The first two dedicated adapters (Discord, Instagram) each owned route predicates, editor binding and context reading, with shared task orchestration, protocol, panel, Undo and permission code already factored into the runtime. The 2026-12-18 batch expands the dedicated surface to ten sites (Telegram, X, Reddit, TikTok, Facebook, WhatsApp Web, YouTube, Threads alongside Discord and Instagram). Repeating a per-site runtime stack would duplicate trust checks, write guards and Undo, while one generic DOM heuristic could not prove composer or conversation ownership on sites with different editors (Slate, Lexical, Draft.js, contenteditable, Web Components).

## Decision

1. `src/dedicated-sites.ts` owns pure site identity: the ten `dedicatedSiteIds`, exact-origin route predicates, preference keys, and the primary host permission plus owner-approved companion origins per site. `hostPermissionForSite` returns the primary origin; `hostPermissionsForSite` returns the primary and companions as one grant set.
2. `src/runtime/site-access.ts` owns grant checks and the dedicated/universal translation path derivation. A dedicated path requires an enabled preference and a current grant for that site; Universal Mode remains a separate opt-in path. A site grant does not confer Provider permission or disclosure.
3. The shared adapter contract (`src/website-integration/sites/contract.ts`) exposes only `surface(document)` and `draft(invocation)`, both failing closed on a non-unique or unverifiable candidate. `registry.ts` resolves a `DedicatedSiteId` to its `SiteAdapter`; a missing or unregistered adapter resolves to a closed adapter that never returns a surface.
4. Each per-site directory holds only site differences: route discovery, editor binding, the optional context reader, and any write-hook differences. Common task creation, protocol, panel, cancellation, Undo and permission code stay in the shared runtime.
5. The three approved companion origins are requested together with the primary host in one user gesture: `https://chat.reddit.com/*` (reddit), `https://www.messenger.com/*` (facebook), `https://www.threads.com/*` (threads). The manifest keeps the existing optional host pattern; no new manifest permission, dependency or egress destination is added.

## Consequences

- Adding a site now means a registry entry plus one adapter module; the shared trust, write, Undo and panel paths are not forked per site. Adapter changes stay scoped to one site and its fixtures unless evidence justifies refining the shared contract.
- An adapter that cannot prove a single eligible composer or its conversation returns no surface; ambiguous, multi-candidate or stale layouts fail closed rather than guessing.
- The eight new adapters land behind this contract; their routes fail closed until each adapter and its fixtures land. Real-site acceptance for the new surfaces is pending. The WhatsApp Web, TikTok and Facebook adapters are fixture-only: self-built fixture DOM is their current evidence, and they must not be described as live-verified until the owner has accounts and the pages are checked.
- Site marks are local inline SVG assets credited in [THIRD_PARTY_NOTICES](../../release/THIRD_PARTY_NOTICES.md); no remote image or new dependency is introduced.

## Evidence

`src/dedicated-sites.ts`, `src/runtime/site-access.ts`, `src/website-integration/sites/contract.ts`, `src/website-integration/sites/registry.ts`; the site adapter directories under `src/website-integration/`; settings and context icon-row suites in `tests/unit` and `tests/integration`; the batch plan [ISSUE_BATCH_2026-12-18_PLAN.md](../../development/ISSUE_BATCH_2026-12-18_PLAN.md).
