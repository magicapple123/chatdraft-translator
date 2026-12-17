import type { SiteConfig } from '../reddit/composer-framework';

/**
 * YouTube (Q-09b) centralized composer assumptions.
 *
 * Origin: https://www.youtube.com.
 *
 * Supported composers:
 *  - Video / Short comment box and reply box: a rich `contenteditable` root
 *    (`#contenteditable-root`) inside the comment/reply editor.
 *  - Live chat input: the native `<textarea>` inside the live chat message
 *    input renderer.
 *
 * Context is read only from mounted, visible entries uniquely attributable to
 * the current video or live chat. When no reliable transcript container can be
 * proven, context is omitted (draft-only) rather than guessed.
 *
 * DOM assumptions are based on public layout observations and must be
 * re-verified during the owner-authorized device pass. The adapter fails closed
 * whenever a composer is not uniquely focused and editable.
 */
export const youtubeConfig: SiteConfig = {
  origins: ['https://www.youtube.com'],
  composerSelectors: [
    '#contenteditable-root[contenteditable="true"][role="textbox"]',
    'yt-live-chat-message-input-renderer textarea#input',
    'textarea[role="textbox"]',
  ],
  excludeKeywords: ['search', 'filter', 'sort', 'channel search', 'login', 'password'],
  transcriptSelectors: [
    'ytd-comments #comments-entries',
    '#comments #contents',
    'yt-live-chat-item-list-renderer #items',
    '#item-list-container',
  ],
  messageSelectors: [
    'ytd-comment-thread-renderer',
    'ytd-comment-renderer',
    'yt-live-chat-text-message-renderer',
  ],
};
