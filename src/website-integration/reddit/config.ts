import type { SiteConfig } from './composer-framework';

/**
 * Reddit (Q-07) centralized composer assumptions.
 *
 * Origins (owner-approved companion origins are requested by the shared
 * registry; see SHARED_CHANGE_REQUEST in the batch report):
 *  - https://www.reddit.com  (post comments, replies, new-post form)
 *  - https://chat.reddit.com  (Reddit Chat direct messages)
 *
 * DOM assumptions are based on public layout observations and must be
 * re-verified against the live site during the owner-authorized device pass.
 * The adapter fails closed whenever a candidate composer is not uniquely
 * focused and editable.
 *
 * New-post form strategy: the title field and the body field are separate
 * composers. The focused field is bound for translation/undo; both fields are
 * never replaced together.
 */
export const redditConfig: SiteConfig = {
  origins: ['https://www.reddit.com', 'https://chat.reddit.com'],
  composerSelectors: [
    'div[contenteditable="true"][role="textbox"][aria-multiline="true"]',
    'textarea[role="textbox"]',
    'textarea[aria-label], textarea[placeholder]',
    'input[type="text"][role="textbox"]',
  ],
  excludeKeywords: ['search', 'filter', 'sort', 'login', 'sign up', 'password', 'email'],
  transcriptSelectors: [
    'shreddit-comment-tree',
    '[data-testid="comment-tree"]',
    'shreddit-chat-message-list',
    '[data-testid="message-list"]',
  ],
  messageSelectors: [
    'shreddit-comment',
    '[data-testid="comment"]',
    'shreddit-chat-message',
    '[data-testid="message"]',
  ],
};
