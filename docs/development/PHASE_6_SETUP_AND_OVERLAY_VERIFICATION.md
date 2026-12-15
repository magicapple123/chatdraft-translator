# Setup, Preview Placement and Toolbar Icon Delivery

December 14, 2026. The owner approved the [P6-01 and P6-02 module plan](PHASE_6_SETUP_AND_OVERLAY_PLAN.md) and requested an enlarged cutout of the existing toolbar mark. This work is part of the local Windows development build at version 0.0.1.

## Delivered behavior

- Options preserves display language as the first keyboard control, then shows the next missing setup step. Guidance moves focus to the target selector, Provider controls or the receiving address. Only the existing explicit Provider access action can request a grant. The setup guidance clears when the target and default destination are ready.
- The keyboard section reads the installed extension's Translate and Undo assignments through the browser Commands API. It refreshes when Options regains focus or becomes visible, localizes unassigned and unavailable states, and lists the native Chrome and Edge management addresses.
- A Universal Mode Preview positions itself near the active editor using the visible viewport. It prefers room above or below and can use a sufficiently wide side. Long content scrolls within the chosen rectangle. Editor scroll, resize and direct class or style changes schedule one measurement per frame. The component disconnects those observers when Preview leaves. A preview without usable space preserves the draft, shows an actionable message, and requires an explicit new Translate after repositioning.
- The transparent toolbar mark retains the navy speech bubble, two white strokes and blue center stroke. `action.default_icon` selects the 16 and 32 px assets. The extension manifest includes 16, 32, 48 and 128 px assets. The older opaque versions and original artwork remain available for comparison.

## Changed modules and artifacts

| Area | Files and responsibility |
| --- | --- |
| Read the browser's own shortcuts | `src/runtime/shortcut-assignments.ts`, `entrypoints/options/main.tsx`. The entrypoint supplies a reader to React. The reader projects the two existing command IDs and normalizes missing values. |
| Guided setup and shortcuts | `src/ui/SetupGuidance.tsx`, `src/ui/ShortcutSettings.tsx`, `src/ui/Options.tsx`, `src/ui/ProviderSettings.tsx`, `src/ui/extension.css`. The components consume the current trusted Options view or browser assignment data and use the existing permission and persistence controls. |
| Preview position | `src/ui/universal-panel-placement.ts`, `src/ui/UniversalControls.tsx`. The UI supplies viewport and editor rectangles to a pure calculation and owns the observation lifetime. The translation coordinator continues to own eligibility, Preview confirmation and Undo. |
| Localization | `src/i18n/en.ts` and `src/i18n/zh-CN.ts`. Matched setup, shortcut and insufficient-space guidance. |
| Toolbar assets | `wxt.config.ts`, `assets/brand/chatdraft-translator-cutout.png`, and `assets/brand/extension/icon/{16,32,48,128}.png`. WXT serves the transparent derivatives from a dedicated public assets path. All four rasters have transparent corners. The 16 px raster has 12 columns of visible mark at an alpha threshold of 127. |
| Tests | New `tests/unit/shortcut-assignments.test.ts`, `tests/unit/universal-panel-placement.test.ts`, `tests/e2e/setup-settings.spec.ts` and `tests/e2e/universal-layout.spec.ts`. Updated `tests/integration/manifest.test.ts` for built icon paths, dimensions and PNG alpha. |

Use the source cutout for repeatable raster exports and review. The built-in image editor derived the cutout from the [approved source PNG](../../assets/brand/chatdraft-translator-source.png) with this prompt specification. Extract the original navy bubble and retain its lower-left tail, both white strokes and the middle blue stroke. Keep the shape and color palette. Remove the off-white outer backdrop and halos with true alpha. Center and enlarge the mark proportionally on a square transparent canvas with padding suitable for a browser toolbar. The shipped raster sizes use high-quality bicubic downsampling. [Transparent cutout](../../assets/brand/chatdraft-translator-cutout.png)

The implementation added eight source and test files, edited nine existing code and configuration files, and introduced five artwork files. Both builds use the existing frozen dependency set. No files were removed.

## Verification

| Verification | Actual result |
| --- | --- |
| Clean offline frozen install, WXT prepare, TypeScript strict, ESLint and Prettier | Passed using Node 24.24.0 and Corepack pnpm 12.29.0. |
| `corepack pnpm run build:chrome` and `corepack pnpm run build:edge` | Both unpacked MV3 packages built with 13 files each. A second independent clean build reproduced all file paths and SHA-256 hashes for both packages. |
| `corepack pnpm run test --maxWorkers=1` | 162 passed. |
| `corepack pnpm run test:integration --maxWorkers=1` | 65 passed. |
| `corepack pnpm run test:e2e --workers=1 --output <fresh-short-path> --reporter=dot` | 150 passed across both artifact projects. Twelve package cases cover the new setup and Preview paths. |
| File-size scanner and local import scan | 108 handwritten files scanned. Zero files above 300 or 500 lines, zero entrypoints above 100, and no approved exceptions. Dependencies, generated output, declarations, lockfiles, and raster assets were excluded. Scanned 63 production modules with no import cycles and no forbidden Translation Core or isolated-content imports. |

Fresh installed Windows Chrome 158.0.8127.109 and Edge 159.0.4402.55 profiles displayed the transparent mark in the native pinned toolbar. The built packages showed the expected English first-run guidance and localized controls. A browser settings change from Ctrl+Shift+9 to Ctrl+Shift+7 and a clear action updated the Options view on return in both installed browsers. The final refresh check used actual browser tab activation and the browser shortcut settings backend without Playwright focus emulation. A separate real keyboard-manager trial confirmed the browsers stored the edited assignment. English and Simplified Chinese Options had no horizontal overflow at native 200% page zoom.

Both branded browsers also used 200% native source page zoom, a real Translate shortcut, a disposable loopback Provider and a fixed bottom-right textarea. Preview kept a visible gap from the editor. The user-confirmed replacement and native Undo worked and the source form submission count stayed zero. The packaged E2E fixtures exercised 320 px and 360 px layouts, a direct editor position change and viewport resize, long localized Preview content, keyboard Cancel and Confirm, and an explicit retry after the available space was too small.

The first full regression exposed a setup placement that changed the existing initial keyboard order. The help section now follows Display Language. The layout test now waits for the verified write before invoking Undo. The final regression passed both existing expectations. Shortcut observations collected with Playwright focus emulation did not receive a real browser focus transition. Native tab activation without that emulation resolved the measurement gap.

The Chrome for Testing 140.0.7339.207 candidate opened the current settings but the isolated driver again could not complete the native permission prompt. Keep the common branded minimum, Chrome same-ID v2 to v3 upgrade and store upgrade checks open. Dedicated adapter, toolbar Translate, embedded-frame and full accessibility gates remain in the task board. The [style and context settings plan](PHASE_6_STYLE_AND_CONTEXT_PLAN.md) is proposed for the next settings delivery.
