# Benchmarks

The first local measurements are below. Broader translation quality, site reliability and resource measurements are pending. Record run count and raw totals where permitted. Compare releases on the same configuration with synthetic or consented data. Treat reproducible cross-chat writes, lost drafts, partial writes, automatic sends and credential exposure as launch-blocking.

| Indicator | Definition and measurement |
| --- | --- |
| Translation success | Complete validated results divided by eligible attempts, separated by Provider/model/browser and expected negative cases. Track reason codes. Review meaning, tone, fluency and instruction adherence with bilingual cases by style. |
| Context collection success | Scoped eligible tasks with correct expected available messages, order and quote divided by fixture/live cases where context exists. Track intended draft-only fallback separately. |
| Input detection | Correct chosen composer divided by eligible focused cases. Record false-positive discovery in adjacent and unrelated editors by site. |
| Input replacement | Verified host-controlled writes eventually still editable divided by eligible complete success attempts. Keep false writes and draft corruption visible separately. |
| Undo correctness | Exact restorations on valid snapshots and safe refusals on invalidated snapshots, with separate denominators. |
| Task cancellation correctness | Target tasks invalidated and requests aborted when live, divided by cancel attempts. Check unaffected independent tasks and post-cancel writes. |
| Stale task pollution | Unwanted writes, preview transitions or Undo across supersession, scope change or edits divided by those races. Acceptance requires zero observed violations in the release suite. |
| Streaming completeness | Valid complete streams divided by attempted streams per dialect and model. Independently count incomplete streams treated as complete. Acceptance requires zero false completions in the suite. |
| Website and browser coverage | Verified approved surfaces and required interactions per site and browser, plus the tested API/CSS floor. Reference the [compatibility matrix](COMPATIBILITY.md). |
| UI timing | Measure trigger to visible status, completed result to preview/write indication, popup and options rendering, input/scroll latency and long tasks. Record median and p95 with cold/warm environments separated. |
| Extension resource cost | Record package sizes, injected script size, worker and content memory, listener count and activity while idle and during a fixed translation workload. Report browser, hardware, artifact and duration. |

Start with deterministic fixture runs and local performance tracing. Measure live round-trip and model completion latency separately from local UI delay. Use the initial evidence to set reproducible thresholds for latency, compatibility and resource budget. Retain reports with dates and sanitized environment references. [Testing](TESTING.md)

## Phase 2 package-size baseline - 2026-12-14

Each storage-only MV3 build has 427,723 raw file bytes. The sum of files compressed individually with gzip is 130,276 bytes. This is a scaffold baseline. Final store size, translation latency and worker or site resource measurements remain pending. [Phase 2 verification](../development/PHASE_2_VERIFICATION.md)

## Development candidate baseline · 2026-12-15

Playwright Chromium 160.0.8195.19 on Windows ran the two candidate packages serially against a loopback Provider and a synthetic form. Each target ran 16 complete Universal Mode translations with 16 exact Undo restorations and zero form submissions. The warm timings exclude the first run and report 15 samples per target. An accessibility status probe polled at roughly 16 ms intervals. The response timing starts when the loopback server is instructed to finish the response.

| Measurement | Chrome package | Edge package |
| --- | --- | --- |
| Options ready, one sample | 221 ms | 218 ms |
| Translate command to loading, median / p95 | 29 / 31 ms | 29 / 31 ms |
| Response completion to replacement feedback, median / p95 | 31 / 33 ms | 31 / 32 ms |
| Idle renderer task time during 5 seconds before injection | 6 ms | 6 ms |
| Renderer task time over 16 translation and Undo cycles | 245 ms | 234 ms |
| Raw package / individually gzipped files | 907,268 / 283,613 bytes | 907,268 / 283,613 bytes |

The worker and injectable script contain 146,643 and 373,037 raw bytes respectively. The inspected renderer reported about 2.43 MB of live JavaScript heap before injection and 12.42 MB for Chrome or 12.40 MB for Edge after 16 cycles. The renderer values include browser page and injected activity. Dedicated worker memory, long-duration growth, live site latency, model latency and translation quality across styles remain unmeasured. [Candidate evidence](../development/RELEASE_CHECKLIST.md)
