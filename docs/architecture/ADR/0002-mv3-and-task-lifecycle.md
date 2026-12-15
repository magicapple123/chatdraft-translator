# ADR-002 — Manifest V3 runtime and task lifecycle

**Status · P3-02 task ownership and P4-04 test-package routing verified. Production routing remains proposed.**

## Context and problem

Chromium can stop the Service Worker. A tab can navigate while an old stream is still ending. A port can disconnect or stop carrying progress. Extension task identity must protect editors even if worker-side state disappears.

## Options considered

- Put durable task state in the worker or storage. This increases privacy risk and cannot safely restore a live DOM reference, revision or request.
- Put Provider work in the Content Script. This exposes request and credential capability to a less trusted context.
- Let the worker own bounded in-flight requests and the Content Script own editor lifetimes and final writes. Invalidate on loss and let the user retry.

## Proposed decision

Use bounded task state in each owning context with route metadata, a document-instance binding, `composerId`, explicit task ID and AbortController. A permission-granted route reports translate and Undo only when it can identify an eligible composer. Supersede per composer, remove worker entries by matching identity, cancel on disconnect, and ignore late results or lost scope. Keep preview and Undo local and volatile. Consider one validated port per participating document or task transport only after testing disconnect, reopen, ordering and timeout semantics. Use dual deadlines and no heartbeat solely for keepalive.

## Consequences and migration

An interrupted worker can require user retry. Persisted settings survive and active content does not need a durable migration. Changing transport later is manageable if the typed envelope and owner responsibilities hold. Merging task and draft ownership later would risk cross-chat edits. Chrome documents worker termination thresholds, including inactivity and a fetch response taking too long to arrive. Messaging behavior varies by version.

## Revisit and verify

P1-01 and TC-04, TC-09 and TC-15 probe both brands with suspend/restart, slow first response, lost port, tab navigation, multiple frames/documents and multiple live tasks. If reliably completing real requests requires a different runtime approach, evaluate privacy, permission and UX implications before changing the design. [Service Worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)

## Phase 1 evidence - 2026-12-14

Both fixture workers terminated while idle. Chrome showed a new boot marker, the persisted setting and content read denial after wake. Edge showed the protected worker read after a separate reload. Edge natural idle wake, native Commands, lost channels and active-request restart remain open. Retain volatile tasks and verify route ownership after restart. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## Phase 2 worker evidence - 2026-12-14

Both installed browsers naturally stopped the scaffold worker after about 30 seconds. Reopening Options produced a different worker and the saved language. A packaged browser regression proved that a disconnect supersedes obsolete save feedback and that explicit recovery rereads persisted settings. Active translation, grant invalidation and Commands remain separate acceptance items. [Phase 2 verification](../../development/PHASE_2_VERIFICATION.md)

## P3-02 task ownership - 2026-12-14

The approved core manager identifies tasks by tab, frame, document, composer and task ID. It claims a composer slot before aborting a superseded request. An explicit cancellation, scope invalidation or deadline settles the promise independently of Provider acknowledgement. Progress, completion and cleanup each confirm ownership. Request completion provides verified text and, in Preview mode, the effective context. The later editor coordinator owns task currency and revision at the actual write, including results that settled before a new request started.

The direct Provider integration verified complete, truncated and cancelled streams over real loopback HTTP. The worker entrypoint still packages settings only. Native routing, grant removal, port ownership, worker loss during an application task and final editor guards remain browser acceptance requirements. [P3-02 evidence](../../development/PHASE_3_VERIFICATION.md#p3-02-translation-core-verification)

## P4-04 MV3 document port · 2026-12-14

Use one authenticated port per invited operation and keep one current port per composer. Bind an expiring invitation and separate worker-issued task ID to the browser's active sender and exact document. Require a fresh invitation after loss. Keep Provider credentials and destination in the worker, and the snapshot, Preview and Undo in the originating document. A current bound port also supplies a lifetime for local Preview and Undo. Closing it invalidates corresponding work without a keepalive heartbeat or persistent task.

Installed Chrome and Edge verified terminal writes, scope refusal, independent composers, cancellation, stream truncation, and worker stop and wake. Port disconnect interrupted a held request and cleared Undo for a separate completed write. Production grant events and browser-native entry points still require actual product-path evidence. [P4-04 verification](../../development/PHASE_4_RUNTIME_BRIDGE_PLAN.md#implementation-and-verification)

## Packaged Commands and natural worker wake · 2026-12-14

The approved Universal Mode entry uses the P4-04 port and volatile ownership. With no Options or translation port open and the worker inspector detached, the installed Chrome and Edge workers stopped naturally after about 30 seconds. In both browsers a Windows Translate accelerator started a new worker, recovered stored settings and prepared the fresh focused editor with zero requests on that first press. Refocusing and explicitly invoking again completed the same draft-only workflow. Native Undo restored the draft. Keep worker loss during an active packaged task as a distinct test case from the earlier forced-stop fixture. [Verification](../../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)
