# UI Guidelines

Phase 0 visual specification. Values below are initial design tokens for screenshot and accessibility review. For the final Settings page, the owner-approved local `settings-polished.html` prototype (kept outside Git in `local-reference/settings-prototypes/`) and the dedicated tokens in [Settings prototype](#settings-prototype--2026-12-15) below supersede the earlier Settings guidance. Keep ChatDraft Translator quiet alongside the host chat, with dense but readable controls, clear hierarchy, and a single primary action in each surface.

## Visual system

| Token | Proposed value and use |
| --- | --- |
| Canvas / surface | `#F7F8FA` / `#FFFFFF`. Use a flat canvas and one elevated surface for a popup, preview, or transient editor tool. |
| Text | `#171D28` primary and `#4D5869` secondary. Use labels and short assistance only where they improve a decision or recovery. |
| Accent / on accent | `#2158BA` / `#FFFFFF`. Use for primary action and focus. Reserve the brighter source-icon color for the identity asset. |
| Borders | `#DBE0E7` for separators and `#6C7685` where a visible control boundary is the only affordance. Check focus visibility on actual backgrounds. |
| Feedback | `#A13625` for errors and `#235E43` for success. Pair state with a label or icon so meaning is independent of color. |
| Typography | Use a locally available Inter or system sans stack with system CJK fallbacks. Do not load fonts from third-party services. Use 13–14 px body/controls, 12 px supplementary labels, 16–18 px headings, and compact but readable line height around 1.45. |
| Space and shape | Use a 4 px base, primarily 8, 12, 16 and 24 px spacing. Use 6 px control and 10 px overlay radius. Use a single soft shadow on floating surfaces and a visible border for separation. |
| Icons | Use simple consistent stroke icons with labeled controls. The owner-selected PNG is the product mark. Validate its derived small raster sizes in both browsers. |
| Focus and target | Use a strong visible focus indicator and comfortable hit areas without crowding the composer. Verify WCAG 2.2 AA color contrast, zoom and keyboard use. |

Keep content concise. Retain meaningful status, field labels, and progress. Use clean rows, small headings, borders and spacing. Avoid gradients, heavy shadows, glass effects, decorative badges, unnecessary charts, prominent AI motifs and layered card stacks. Begin with one reviewed light palette. Evaluate a dark counterpart on real dark host pages before adding a product theme setting or calling dark mode supported.

## Surfaces

| Surface | Layout and primary task |
| --- | --- |
| Popup | Compact state, Translate where a valid editor can be targeted, concise no-access or setup guidance, and a Settings link. Let advanced controls live in Settings. |
| Options | The final prototype uses five top-level categories (Language & translation, Sites & permissions, Model service, Shortcuts, Experiments), a fixed sidebar on desktop, and a 760px centred single column. See [Settings prototype](#settings-prototype--2026-12-15). Popup remains on the earlier shared tokens. |
| Provider management | Simple list with clear default selection; focused form for name, Base URL, model, Key and supported parameters. Use a credential-redacted edit model and confirmation for removing saved configuration. |
| In-page tool | Small status/action group anchored to the active editor without covering typed text or host actions. Match the site's usable geometry, avoid layout shift, and use isolated styles. |
| Preview | Keep Original and Translation readable. Show the effective context in an optional read-only region, use Confirm and Cancel, and stack sections when narrow. |
| Loading, error, Undo | Use compact actionable feedback near the editor. Show Cancel during a task, Retry for retryable issues and Undo only while the write can be safely reverted. Use a text label for meaningful feedback. |

## Locale, responsiveness and accessibility

Support English and Simplified Chinese on all product surfaces with one localized key contract. Use layout-driven widths instead of per-language branching. Allow wrapping in errors, buttons and menus. Avoid uncontrolled ellipses on key instructions. Use minimum and maximum widths and scroll within bounded long content. Start popup checks at 320 and 400 px. Check settings and overlays at mobile-width constraints even though the launch platforms are desktop Chromium browsers. Verify 200% zoom, long Provider names and localized error strings. Use `lang` for the active surface and preserve local text direction and boundaries for chat and mixed-language results. Avoid control widths based on an English string.

Use semantic names and roles, proper dialogs, visible keyboard focus, adequate target sizes and polite status announcements. Tooltips provide supplementary information and stay within viewport bounds. No base controls should depend on color, motion or hover alone. [Interaction specification](INTERACTION_SPEC.md) · [Visual testing](../quality/TESTING.md)

## Settings prototype · 2026-12-15

The owner-approved local `settings-polished.html` prototype (kept outside Git in `local-reference/settings-prototypes/`) is the visual source of truth for the Settings page. It is a local reference only and is not loaded by the extension. Popup and in-page surfaces keep the earlier tokens above; Settings deliberately loads its own isolated stylesheet family so those surfaces are not affected.

| Element | Final Settings rule |
| --- | --- |
| Shell | 60px sticky header (52px below 840px) with the 34px brand mark, product name, separator + localized Settings label, GitHub link; 190–216px sticky sidebar with footer; a 760px main column centred inside the remaining width with `clamp(24px,3vw,68px)` side gap. Below 840px the sidebar becomes a horizontally scrollable top rail and the footer is hidden. |
| Tokens | Blue #245ac2, text #1c2839, muted #606c7e, dividers #e2e6ed, light blue status surface #f3f7ff. 14px/1.55 Segoe UI/Microsoft YaHei body; 22px h1; 16px section heading with a bottom rule; 13px notes; 32px controls (38px under 520px); 34×20 switches; control radius 5px; light palette only. |
| Categories | Exactly five, in order: Language & translation (target, mode, selection, style preview + named custom styles, Interface), Sites & permissions (Discord switch, Universal Mode, protection note), Model service, Shortcuts (browser shortcuts only), Experiments. No All/General entry and no duplicated category. |
| Rows | Reusable group/row/switch primitives; labels on the left, control right-aligned, short muted help beneath the label; compact 50px rows with 1px separators. Long values wrap inside their column. The page title comes from the active category. |
| Meaningful additions | Setup guidance uses the prototype status strip only while setup is incomplete. Real Provider CRUD, access disclosure, connection testing, model fetching and custom-style editing live in native dialogs styled with the same tokens; these add only the minimum controls the prototype entry buttons imply. |
| Feedback and focus | Success uses the bottom toast; persistent save/recovery errors use the alert block. Keyboard focus uses a visible blue ring; dialog focus returns to its opener after close; pending dots are not the only indicator (nav labels include the localized pending phrase). Body scroll is locked while a modal is open. |
| Review evidence | Layout checks at 2560×1440, 1920×1080, 1440×900, 1280×720, 1024×768 and 390×844; installed Chrome 158 and Edge 159 screenshot passes; [TESTING](../quality/TESTING.md#settings-prototype-refactor--2026-12-15). |

## Issue batch Q-01 – Q-09 visual rules · 2026-12-17

- **Categories row:** Language & translation contains target, mode, selection, device-language style preview and the custom-style list/dialog; Shortcuts contains only the browser shortcut rows and test/open/copy controls; experimental context copy is generic with a supported-sites icon row.
- **Provider cards:** all Provider cards share white background, 1px light border, 8px radius and 12px gap. The default state uses only a pale-blue badge; no blue vertical bar, fill or border. Header actions for non-default services are Set as default (text) and Manage service (secondary). Access status and Test connection align in one row with feedback below; the fixed-sample notice appears once at list bottom. Placeholders use muted secondary ink.
- **Site mark:** `.site-mark` is 24×24, white, 1px `#d9e0ea`, radius 6px, inline 14×14 SVG glyph, Discord `#5865f2`, Instagram `#ff0069`; reused by Sites & permissions and the shared `SiteSupport` label-plus-icons row in Context and Reply suggestions settings.
- **Popup and custom styles:** the popup is 360px fixed width, stays within the browser's 600px popup height without vertical scrolling at 360px width, including a Provider, preview, and Save/Discard actions, and shrink-wraps its content with no trailing blank space when content is short. Style buttons use the existing underline pressed state; sections use compact spacing; Add a service shares the provider heading row. Custom list rows are compact with edit/delete text actions, and the custom-style dialog uses the shared dialog/toast tokens. The style preview bubbles add `dir="auto"` and `lang` so RTL and long scripts wrap without horizontal overflow; the same-language note uses muted helper text.
- **Overlay:** in-page panels never animate opacity; only a ≤4px translate is allowed, with `prefers-reduced-motion` disabling motion. The panel remains opaque and isolated even under faded, filtered, transformed or clipped host ancestors.
- **Shortcuts:** browser shortcut rows are compact white cards with 8px radius; keycaps use existing kbd tokens; the inline test waiting strip is light blue and result text is `role="status"`.

- **Context reference notice (2026-12-17):** on a verified success notice, the secondary line sits below `Draft translated.` / `草稿已翻译。` in the overlay message column, using 12px muted secondary text (`#4D5869`) and `overflow-wrap: anywhere`; it is conditionally rendered (positive context count only), so the status row keeps existing Undo/Close actions and panel width behavior.
- **Reply suggestions (2026-12-17):** the Experiments group uses the existing SettingGroup card with the Experimental badge, switch, select and note styles; disabled dependencies keep the muted helper text. Its description ends with the shared muted `Supported sites` label and Discord/Instagram `SiteMark` icons, matching Conversation context, and avoids site names in the sentence. The overlay choices panel reuses the opaque isolated preview/status surface, title and three full-width suggestion buttons (`.blocks.suggestions`, `button.suggestion`) with `dir="auto"` and `overflow-wrap: anywhere`, followed by the existing Cancel action; the inserted notice uses the standard applied status row with Undo and Close plus the 6-second auto-dismiss.

## Emoji finder and expanded ten-site surface · 2026-12-18

- **Companion button:** the 😊 Emoji finder button reuses the existing companion row and button sizing; it appears only when the feature is on and translation readiness holds. It never steals focus or shifts the host Send control; its disabled state follows the muted helper/control tokens.
- **Emoji panel:** the finder panel reuses the opaque, isolated overlay surface and existing pending/empty/error/status primitives. The description input, example chips, Match and Cancel controls, candidate list and empty-result/failure states follow the Settings/overlay tokens. Candidate rows render the emoji beside a short label; the label is text content only (`textContent`, never `innerHTML`), control-character-stripped, whitespace-collapsed and bounded. Up to six rows fit the panel width; long labels wrap with `overflow-wrap: anywhere` and `dir="auto"`. No raw model text, request or credential appears in any state.
- **Site rows and marks:** the Sites & permissions section lists the ten registered sites in order: Discord, Instagram, Telegram, X, Reddit, TikTok, Facebook, WhatsApp Web, YouTube, Threads. Rows reuse the compact group/row/switch and Grant/Revoke primitives; the `.site-mark` 24×24 primitive is reused with each site's own local inline SVG glyph. Companion origins are not separate rows or toggles.
- **Supported-sites icon row and context note:** the Context and Reply suggestions settings reuse the shared `SiteSupport` label-plus-icons row for the eligible sites. The context card carries a short note that Instagram comment boxes never read comments as context; the note uses muted helper text and does not name other sites in the sentence.
- **Instagram comment exception:** Instagram comment boxes follow the per-site selection rule in the interaction spec; the direct-message selection refusal copy is not reused on comment boxes.
- **Honesty of status:** no composer or Settings copy claims live verification for a fixture-only or fixture-backed surface. The WhatsApp Web, TikTok and Facebook entries are fixture-only until real pages are checked; verification status lives in the testing evidence and documentation, not as an in-composer badge.
