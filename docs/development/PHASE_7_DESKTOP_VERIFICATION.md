# Desktop Verification Follow-up

December 14, 2026. Tests used the two unpacked MV3 builds with the approved icon assets, synthetic drafts and disposable Windows browser profiles. Installed versions were Chrome 158.0.8127.109 and Microsoft Edge 159.0.4402.55. The existing production translation route and manifest permissions have the same binaries and declarations apart from the icon entries and raster files.

## Verified desktop behavior

| Experiment | Result | Coverage |
| --- | --- | --- |
| Active packaged service worker stop | Chrome and Edge passed. After one partial SSE delta, close the exact extension worker through DevTools `Target.closeTarget`. The open HTTP response closes, the extension reports interruption and the textarea preserves the original. A new worker accepts one explicit refocus and retry, presents a complete Preview and supports native Undo. The fixture received no form submissions. | P1-01, TC-04, TC-15, TC-20 |
| Native toolbar menu | The installed browsers opened the bundled Popup through a real browser extension-menu gesture. Before the gesture, a metadata-only injection was denied. After it, the exact top-level editor and the same-origin frame were reachable. The adjacent cross-origin frame was absent. The page still reported the original active field and focus while the popup target was observable. The draft stayed intact. | P1-07, TC-09, TC-15, TC-20 |
| Receiving provider over HTTPS | Both packages confirmed the destination in Options, sent one synthetic draft through their worker and received HTTP 200 from DeepSeek `deepseek-flash`. The Japanese greeting appeared in Preview. Explicit confirmation applied it and native Undo restored the original. | P1-03, TC-16, TC-21 |
| Receiving provider over localhost HTTP | Both packages passed with isolated Ollama 0.33.2, `dolphin3:8b`, numeric IPv4 loopback and an explicit origin allowlist for their respective test extension. Both produced a Simplified Chinese greeting, Preview, confirmed replacement and native Undo. The existing Ollama listener returned HTTP 403 to the extension-origin requests. The successful runs used a separate loopback process and the locally installed test model. | P1-03, TC-16, TC-21 |
| Chrome for Testing 140.0.7339.207 | Loaded the unpacked build and saved setup. The fixture did not complete the native loopback permission prompt. The build remains a candidate, pending a full branded version-floor matrix. | P1-05, TC-15 |
| Same-ID Chrome v2 to v3 update | Both test versions used one public test key and one disposable profile. Chrome retained the Provider, preferences and the test extension ID. The current manifest reported the newer fixture version. After switching to the newer artifact in a separate directory and stopping the old worker target, a locale write still left the persisted record in v2 and exposed no destination acknowledgement control. Explicit extension reload also produced a blocked Options navigation in one trial. Keep the Chrome unpacked update open. | P1-04, TC-07, TC-15 |

The hosted probe allowed one exact worker-originated Chat Completions POST. The driver verified the stored synthetic credential, original draft, empty context, and absence of tools before routing. The authorized environment credential replaced the synthetic Authorization header in memory for that exact request only. The receiving service saw the test greeting. The test profile used the synthetic credential. The local model required its own permitted origin. These two positive samples use the packaged worker and the product's normal consent, Preview and Undo flow. Existing failure and interruption fixtures provide separate negative-path evidence.

The native menu experiments measured temporary source access using a synthetic top-level page, same-origin frame and ungranted sibling origin. The Popup is still a settings entry. The actual popup close and caret-return sequence, a dedicated Translate button, and product frame routing retain separate acceptance. The page focus observation alone cannot establish that a toolbar action can safely authorize an editor capture.

To repeat the worker case, use Options to select Preview and confirm a loopback receiver. Start a real Translate command with the field focused, complete the documented refocus step and hold the response open after a partial event. Close only the matching extension worker DevTools target. Check socket close, unchanged content and interruption feedback before retrying in the same document. Finish the second response, confirm and use Undo. Verify a new runtime worker and the fixture's zero submission count.

## Narrow Preview and keyboard

The packaged Chromium fixture checked both target builds at 360 × 600 px in English and 320 × 600 px in Simplified Chinese with reduced motion requested. Four renderer probes measured the standard and deliberately docked editor positions. Each inspected loading, streaming feedback, long mixed-script Preview, confirmation, Undo, truncated-stream error and blank-input guidance. The synthetic Provider returned two requests per case. All four retained zero form submissions. In the long Preview, two Tab presses reached the confirmation button after the scrollable content.

| Layout case | Chrome artifact | Edge artifact |
| --- | --- | --- |
| Normal document flow | Preview inside viewport, zero measured overlap with the active editor, no horizontal overflow. | Same result. |
| Editor docked in the bottom-right corner | Covered 22,188 CSS square pixels of the editor at 360 px and 19,780 at 320 px. | Same measured overlap. |

The ordinary placement left the active textarea readable. Positioning the same editor at the panel's existing fixed corner hid the edited field while Preview was open. TC-18 remains in progress. The proposed corrective placement plan preserves the current guarded editor transaction, confirmation and cancel workflow. Complete browser zoom, external screen-reader and supported site layout checks under the UI acceptance plan. [Module plan](PHASE_6_SETUP_AND_OVERLAY_PLAN.md#p6-02-keep-the-composer-visible-during-preview)

## Icon delivery and build evidence

Derived the 16, 32, 48 and 128 px PNGs under `public/icon/` from the approved 1024 px source using Pillow 11.0.0 and Lanczos resampling. The source retained SHA-256 `1db1f3d175a324342040953465ab2ce5de91bb039916899baa3c05039f082baF` when compared byte for byte with the supplied original. WXT discovered the four files in both manifests. Each of the eight non-manifest files from the previous build retained its hash, and both development packages now contain 13 files. A second clean build matched the file names and SHA-256 hashes of both packages. [Source artwork](../../assets/brand/chatdraft-translator-source.png)

| Command | Actual outcome |
| --- | --- |
| `corepack pnpm install --offline --frozen-lockfile` | Passed in both fresh copies with Node 24.24.0 and pnpm 12.29.0. |
| `corepack pnpm run build:chrome` and `corepack pnpm run build:edge` | Passed twice. Each built manifest is MV3 and lists the expected raster dimensions and existing capabilities. |
| `corepack pnpm run typecheck`, `corepack pnpm run lint`, `corepack pnpm run format:check` | Passed. |
| `corepack pnpm run test --maxWorkers=1` | 153 passed. |
| `corepack pnpm run test:integration --maxWorkers=1` | 63 passed. |
| `corepack pnpm run test:e2e --workers=1 --output <new-short-path> --reporter=dot` | 138 passed. The four narrow Preview measurements are separate fixture observations. |
| `check_file_sizes.py . --soft 300 --hard 500 --entry-max 100 --ext .ts,.tsx,.mjs,.html,.css --lang en` | 100 handwritten files scanned. No warning, hard threshold or entrypoint issue. Assets, dependencies, generated files, declarations, lockfiles and build or test output were excluded. |

## Next authorized evidence and review

Begin dedicated Discord observation with a consented test account in a synthetic channel, direct message and thread. Observe which editor owns the focus, its dialogue or thread identity, quote association, visible transcript membership and controlled-state persistence after editing. Repeat against installed Chrome and Edge. Keep the textarea or contenteditable fixture minimal and synthetic, and collect a file-level adapter plan after evidence. The four other sites follow their independent matrices. [Compatibility procedures](../quality/COMPATIBILITY.md)

The next coding review covers the existing first-run and browser Commands guidance and the reproduced overlay collision. Product popup translation, frames, site coverage, oldest supported branded browsers and real store updates are separately tracked. The project has verified local development packages and remains in development. [Task board](TASK_BOARD.md)
