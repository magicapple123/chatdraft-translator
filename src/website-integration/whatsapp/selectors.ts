/**
 * WhatsApp Web adapter selector configuration.
 *
 * FIXTURE-ONLY: this stream has no WhatsApp account and has NOT verified these
 * selectors against the real site. The rules below are assumptions drawn from
 * public sources; they must be re-verified against the live DOM once an account
 * is available. Do not treat this file as proof that the real composer works.
 */

export type ComposerKind = 'contenteditable' | 'textarea' | 'input';

export interface ComposerSelector {
  readonly kind: ComposerKind;
  /** Primary semantic selector for the editor element itself. */
  readonly editor: string;
  /** Fallback semantic selectors (data-e2e/testid, role, placeholder, aria-label). */
  readonly semantic: readonly string[];
  /** Closest() selector that anchors the conversation the editor belongs to. */
  readonly conversation: string;
  /** Transcript list selector inside the conversation; absent for compose-only surfaces. */
  readonly transcript?: string;
}

/** Exact origin accepted by this adapter. */
export const siteOrigin = 'https://web.whatsapp.com';

/**
 * WhatsApp Web 1:1 / group chat composer. The message list is the only
 * reliable transcript for this surface; a missing or ambiguous list fails closed.
 */
export const composers: readonly ComposerSelector[] = [
  {
    kind: 'contenteditable',
    editor: 'div[contenteditable="true"][role="textbox"]',
    semantic: [
      '[data-testid="conversation-compose-box-input"]',
      '[aria-label="Message input"], [aria-label*="Message"], [placeholder*="Message"]',
    ],
    conversation: 'main',
    transcript: '[data-testid="conversation-messages"], div[role="application"]',
  },
];
