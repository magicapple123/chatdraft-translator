/**
 * TikTok adapter selector configuration.
 *
 * FIXTURE-ONLY: this stream has no TikTok account and has NOT verified these
 * selectors against the real site. Rules below are assumptions from public
 * sources (data-e2e hints, Draft.js editor classes, role/placeholder semantics);
 * they must be re-verified against the live DOM once an account is available.
 */

export type ComposerKind = 'contenteditable' | 'textarea' | 'input';
export type TiktokSurfaceKind = 'comment' | 'dm' | 'caption';

export interface ComposerSelector {
  readonly surface: TiktokSurfaceKind;
  readonly kind: ComposerKind;
  /** Primary semantic selector for the editor element itself. */
  readonly editor: string;
  /** Fallback semantic selectors (data-e2e, role, placeholder, aria-label). */
  readonly semantic: readonly string[];
  /** Closest() selector that anchors the conversation the editor belongs to. */
  readonly conversation: string;
  /** Transcript list selector; absent for the post-caption compose surface. */
  readonly transcript?: string;
}

/** Exact origin accepted by this adapter. */
export const siteOrigin = 'https://www.tiktok.com';

/**
 * TikTok comment/reply composer, in-site DM composer and publish-caption box.
 * Any zero/ambiguous match or abnormal DOM fails closed.
 */
export const composers: readonly ComposerSelector[] = [
  {
    surface: 'comment',
    kind: 'contenteditable',
    editor: 'div[contenteditable="true"][role="textbox"].public-DraftEditor-content',
    semantic: ['[data-e2e="comment-input"]', '[aria-label*="Comment"], [placeholder*="Comment"]'],
    conversation: 'main, [data-e2e="video-detail"]',
    transcript: '[data-e2e="comment-list"], [data-e2e="comment-scroll"]',
  },
  {
    surface: 'dm',
    kind: 'contenteditable',
    editor: 'div[contenteditable="true"][role="textbox"]',
    semantic: ['[data-e2e="message-input"]', '[aria-label*="Message"], [placeholder*="Message"]'],
    conversation: 'main',
    transcript: '[data-e2e="message-list"], [role="log"]',
  },
  {
    surface: 'caption',
    kind: 'textarea',
    editor:
      'textarea[aria-label="Description"], textarea[placeholder*="description"], [data-e2e="post-caption"]',
    semantic: ['[data-e2e="post-caption"]'],
    conversation: 'main',
  },
];
