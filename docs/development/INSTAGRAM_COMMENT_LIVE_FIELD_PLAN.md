# Instagram comment live-DOM field adaptation (2026-12-19)

Owner direction: finish the Instagram comment adaptation on the signed-in live site; other sites out of scope for this round.

## Live DOM facts (installed Edge, real Instagram)

- Post route (`/p/<shortcode>/`): the comment composer is a plain `<textarea aria-label="添加评论..." placeholder="添加评论...">` inside a `<form>`/`<section>`. It is not a Lexical contenteditable.
- Reels route: the comment dialog initially renders an `<input placeholder="添加评论...">`; on focus it becomes the Lexical `[contenteditable="true"][role="textbox"][data-lexical-editor="true"]` composer.
- Comment replies reuse the same field (the value gets an `@user ` prefix).
- Posts with restricted comments show 「这篇帖子限制评论了。」 and no composer (correctly not bound).

## File-level change

| File | Change |
| --- | --- |
| `src/website-integration/instagram/comment-surface.ts` | `commentComposers` also finds visible locale-labelled comment `textarea`/`input` fields (label pattern: 添加评论 / add a comment / …); layout validation accepts native fields (disabled/readOnly rejected); still fails closed on more than one visible composer. |
| `src/website-integration/instagram/comment-textarea-access.ts` (new) | `instagramNativeCommentDraft`: textarea uses `textareaAccess`, input uses `textInputAccess`; with a range it wraps `selectedTextAccess(editor, 'textarea' | 'input', range)`; eligibility = current surface, focus, editing allowed, not disabled/read-only; verifies the host value (or selected span) after the edit. |
| `src/website-integration/instagram/comment-draft.ts` | chooses the native-field binding for `HTMLTextAreaElement`/`HTMLInputElement` editors; keeps the existing Lexical comment binding for the Reels contenteditable and the shared comment-context omission / no-reply-suggestion flags; the single-line guard stays only on the Lexical path (native fields follow their own access rules). |
| `tests/e2e/instagram-comments-field.spec.ts` (new) | Two packaged-E2E cases: live-shaped textarea post comment (translate → applied → omitted context → Undo) and live-shaped Reels input comment (translate → applied → unsent). Both assert submit events stay 0. |
| `tests/scenario-manifest.json` | Adds both new titles under scenario `instagram-comments`. |
| `docs/quality/TESTING.md` | Adds the 2026-12-19 live-field adaptation note and test evidence. |

## Behaviour notes and limits

- Comment context remains omitted even with context enabled; reply suggestion stays gated off (`universalUnsupported`).
- Selection translation works in the textarea through `focusedFieldSelection` → `textControlSelection` → `selectedTextAccess`.
- No new permissions, dependencies or destinations; no send path introduced.
- Covers only the Instagram comment field. DM/thread behaviour untouched. Restricted-comment posts have no field to bind. Comments are never submitted by translation, Emoji finder or Undo.
