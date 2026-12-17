import type { SiteConfig } from '../reddit/composer-framework';

/**
 * Threads (Q-09c) centralized composer assumptions.
 *
 * Origins (owner-approved companion origin requested by the shared registry;
 * see SHARED_CHANGE_REQUEST in the batch report):
 *  - https://www.threads.net
 *  - https://www.threads.com
 *
 * Supported composers: thread reply/comment boxes and direct-message boxes,
 * both assumed to be rich `contenteditable` textboxes.
 *
 * Context is read only from mounted, visible posts/messages uniquely
 * attributable to the current thread or DM window. When no reliable transcript
 * container can be proven, context is omitted (draft-only) rather than guessed.
 *
 * DOM assumptions are based on public layout observations and must be
 * re-verified during the owner-authorized device pass. The adapter fails closed
 * whenever a composer is not uniquely focused and editable.
 */
export const threadsConfig: SiteConfig = {
  origins: ['https://www.threads.net', 'https://www.threads.com'],
  composerSelectors: [
    'div[contenteditable="true"][role="textbox"][aria-multiline="true"]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea[role="textbox"]',
  ],
  excludeKeywords: ['search', 'filter', 'sort', 'login', 'sign up', 'password', 'email'],
  transcriptSelectors: [
    '[data-testid="thread"]',
    'article[role="article"]',
    'div[role="article"]',
    '[data-testid="message-list"]',
  ],
  messageSelectors: ['article[role="article"]', 'div[role="article"]', '[data-testid="message"]'],
};
