/**
 * Centralized selector and semantic rules for X (`https://x.com`) direct
 * messages and reply composers. Scope is deliberately narrow:
 * - DM: `/i/chat/...`
 * - Reply: inline box on a status page, or the `/compose/post?in_reply_to=...`
 *   reply dialog.
 * The standalone new-post composer (home timeline, `/compose/post` without
 * `in_reply_to`) is out of scope and must fail closed.
 *
 * X renders a Draft.js contenteditable whose DOM/React state is complex; the
 * rules below are multi-signal (role, contenteditable, data-testid,
 * aria-label) and any non-unique or ambiguous layout refuses the surface.
 */

export type XMode = 'dm' | 'reply';

/** Candidate composer hooks. */
export const composerSelectors = [
  '[role="textbox"][contenteditable="true"]',
  '[data-testid="tweetTextarea_0"]',
] as const;

/** Reply composers (dialog or inline) identify themselves this way. */
export const replyAriaLabel = /^(?:Reply to @|Tweet your reply|Post your reply|Reply)/i;

/** DM composers identify themselves this way. */
export const dmAriaLabel = /^(?:Message|Send a message|Type a message|Reply)/i;

/** New-post composer placeholder/label — excluded even if it matches the hook. */
export const newPostExcludedLabel = /^(?:What'?s happening!|Add to thread)$/i;

export const messageEntrySelector = '[data-testid="messageEntry"]';
export const articleSelector = '[role="article"]';
export const dialogSelector = '[role="dialog"]';

/** Status page path: `/<user>/status/<id>[/rest]`. */
export const statusPath = /^\/[A-Za-z0-9_]{1,30}\/status\/\d{1,25}(?:\/[A-Za-z0-9_/-]*)?$/u;

/** Classify an X URL into an in-scope mode, or undefined when out of scope. */
export function classifyXUrl(url: URL): { readonly mode: XMode } | undefined {
  if (url.origin !== 'https://x.com' || url.username || url.password) return undefined;
  if (url.pathname === '/i/chat' || url.pathname.startsWith('/i/chat/')) return { mode: 'dm' };
  if (url.pathname === '/compose/post') {
    // A standalone new-post composer without a reply target is out of scope.
    return url.searchParams.has('in_reply_to') ? { mode: 'reply' } : undefined;
  }
  if (statusPath.test(url.pathname)) return { mode: 'reply' };
  return undefined;
}
