/**
 * Facebook adapter selector configuration.
 *
 * FIXTURE-ONLY: this stream has no Facebook/Messenger account and has NOT
 * verified these selectors against the real site. Rules below are assumptions
 * from public sources (Lexical editor attributes, role/aria-label/placeholder
 * semantics); they must be re-verified against the live DOM once an account is
 * available.
 *
 * Route assumption (owner-approved extra host): `www.facebook.com` and
 * `www.messenger.com` both resolve to the facebook site. The shared registry
 * already lists `https://www.messenger.com/*` as an extra host; this adapter
 * branches its layout by origin inside `surface.ts`.
 */

export type ComposerKind = 'contenteditable' | 'textarea' | 'input';
export type FacebookSurface = 'comment' | 'messenger' | 'post' | 'story';

export interface ComposerSelector {
  readonly surface: FacebookSurface;
  readonly kind: ComposerKind;
  /** Primary semantic selector for the editor element itself. */
  readonly editor: string;
  /** Fallback semantic selectors (role, aria-label, placeholder, lexical attrs). */
  readonly semantic: readonly string[];
  /** Closest() selector that anchors the conversation the editor belongs to. */
  readonly conversation: string;
  /** Transcript list selector; absent for the post-compose surface. */
  readonly transcript?: string;
}

/** Exact origins accepted by this adapter. */
export const siteOrigins = ['https://www.facebook.com', 'https://www.messenger.com'] as const;

/**
 * Facebook comment/reply composer, Messenger DM composer, post composer and
 * Story reply composer. Any zero/ambiguous match or abnormal DOM fails closed.
 */
export const composers: readonly ComposerSelector[] = [
  {
    surface: 'comment',
    kind: 'contenteditable',
    editor: 'div[role="textbox"][contenteditable="true"]',
    semantic: ['[aria-label*="Comment"], [placeholder*="Comment"]'],
    conversation: 'main',
    transcript: '[role="feed"], [role="article"]',
  },
  {
    surface: 'messenger',
    kind: 'contenteditable',
    editor: 'div[role="textbox"][contenteditable="true"]',
    semantic: ['[aria-label*="Message"], [placeholder*="Message"]'],
    conversation: 'main',
    transcript: '[role="log"], [aria-label="Message list"]',
  },
  {
    surface: 'post',
    kind: 'contenteditable',
    editor: 'div[role="textbox"][contenteditable="true"]',
    semantic: ['[aria-label*="What\'s on your mind"], [placeholder*="What\'s on your mind"]'],
    conversation: 'main',
  },
  {
    surface: 'story',
    kind: 'contenteditable',
    editor: 'div[role="textbox"][contenteditable="true"]',
    semantic: ['[aria-label*="Reply"], [placeholder*="Reply"]'],
    conversation: '[role="dialog"], [data-testid="story"]',
    transcript: '[role="log"], [data-testid="story-reply"]',
  },
];
