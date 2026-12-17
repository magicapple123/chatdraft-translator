/**
 * Centralized selector and semantic rules for Telegram Web A (`/a/`) and Web K
 * (`/k/`). Every DOM choice below is a multi-signal heuristic; an ambiguous or
 * non-unique composer fails closed instead of guessing.
 *
 * Live DOM caveat: the public DOM for both frontends is not fully documented
 * and the implementation cannot be verified against a logged-in page in this
 * batch. The selectors are therefore kept as broad semantic matches (role,
 * contenteditable, aria-label/placeholder, data-testid) plus a small set of
 * community-known class/id hooks, and each candidate must satisfy the
 * semantic signal. When a future live verification finds a stable real hook,
 * extend the rule list here only.
 */

export interface ComposerSignal {
  readonly role?: string;
  readonly contentEditable?: string;
  readonly ariaLabel?: RegExp;
  readonly ariaPlaceholder?: RegExp;
  readonly dataTestid?: readonly string[];
}

export interface ComposerRule {
  readonly css: string;
  readonly signal: ComposerSignal;
}

/** Accepted message composer hooks, Web A and Web K. */
export const composerRules: readonly ComposerRule[] = [
  {
    css: '[role="textbox"][contenteditable="true"]',
    signal: {
      role: 'textbox',
      contentEditable: 'true',
      ariaLabel: /^(?:Message|Message\.{0,3}|Write a message|Send a message|Type a message|Reply)/i,
      ariaPlaceholder: /^(?:Message|Write a message|Send a message|Type a message|Reply)/i,
      dataTestid: ['message-input', 'message-compose'],
    },
  },
  {
    css: '#input-message-input',
    signal: { role: 'textbox', contentEditable: 'true' },
  },
  {
    css: '.input-message-input',
    signal: { role: 'textbox', contentEditable: 'true' },
  },
  {
    css: '[data-testid="message-input"]',
    signal: { role: 'textbox', contentEditable: 'true' },
  },
];

/** Controls that are never the unsent message draft (search, edit box, etc.). */
export const excludedComposerSelectors = [
  '#search-input',
  '.search-input',
  'input[type="search"]',
  '[aria-label="Search"]',
  '[aria-label="Search messages"]',
] as const;

/** An ancestor marker identifying the in-place message editor. */
export const editingIndicatorSelectors = [
  '[data-role="editing-message"]',
  '.editing-message',
  '[aria-label="Edit message"]',
  '[data-testid="editing-message"]',
] as const;

/** Visible transcript containers that hold the current chat's mounted messages. */
export const transcriptSelectors = [
  '.messages-container',
  '[data-testid="messages-list"]',
  '.chat-history',
  '[data-testid="message-list"]',
] as const;

/** Individual mounted message rows inside the transcript. */
export const messageRowSelectors = ['.message', '[data-testid="message"]'] as const;

export type TelegramSessionKind = 'group' | 'supergroup' | 'dm' | 'saved';

/**
 * Classify the hash peer id. Saved Messages peer 777000 (and its signed
 * variant -777000); `-100…` supergroups/channels; other negatives legacy
 * groups; positives are 1:1 or bot DMs (bots are indistinguishable from the
 * route alone, so they fall back to `dm`).
 */
export function classifyTelegramPeer(hash: string):
  | {
      readonly peerId: string;
      readonly kind: TelegramSessionKind;
    }
  | undefined {
  const peer = hash.replace(/^#/u, '');
  if (!/^-?\d{1,15}$/u.test(peer)) return undefined;
  const numeric = Number(peer);
  if (numeric === 777000 || numeric === -777000) return { peerId: peer, kind: 'saved' };
  if (peer.startsWith('-100')) return { peerId: peer, kind: 'supergroup' };
  if (peer.startsWith('-')) return { peerId: peer, kind: 'group' };
  return { peerId: peer, kind: 'dm' };
}
