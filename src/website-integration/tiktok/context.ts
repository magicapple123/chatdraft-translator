import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from '../context/conversation-contract';
import { visibleTiktokElement, type TiktokSurface } from './surface';
import type { TiktokSurfaceKind } from './selectors';

const messageItems: Record<TiktokSurfaceKind, string | undefined> = {
  comment: '[data-e2e="comment-item"], li[role="listitem"]',
  dm: '[data-e2e="message-item"], [role="row"]',
  caption: undefined,
};
const maxCandidateMessages = 64;

function mountedMessages(surface: TiktokSurface): HTMLElement[] {
  const selector = messageItems[surface.surface];
  const transcript = surface.transcript;
  if (!selector || !transcript) return [];
  return Array.from(transcript.querySelectorAll<HTMLElement>(selector)).filter(
    visibleTiktokElement,
  );
}

/**
 * Resolve only mounted, visible messages inside the current TikTok transcript.
 * No scrolling, no hidden or off-page content; reply-quote resolution fails closed.
 */
export function tiktokContext(surface: TiktokSurface): ConversationResolver {
  const transcript = surface.transcript;
  const scope: ConversationScope | undefined = transcript
    ? Object.freeze({
        visitId: surface.visitId,
        conversation: surface.conversation,
        transcript,
      })
    : undefined;
  const owns = (candidate: ConversationScope) =>
    candidate.visitId === scope?.visitId &&
    candidate.conversation === scope?.conversation &&
    candidate.transcript === scope?.transcript &&
    surface.isCurrent();

  return {
    current: (editor) =>
      editor === surface.editor && surface.isCurrent() && scope ? scope : undefined,
    *recent(candidate, limit) {
      if (!scope || !owns(candidate) || !Number.isSafeInteger(limit) || limit <= 0) return;
      const mounted = mountedMessages(surface);
      const start = Math.max(0, mounted.length - Math.min(limit, maxCandidateMessages));
      for (let index = start; index < mounted.length; index += 1) {
        const body = mounted[index];
        if (!body) continue;
        const message: ConversationMessage = {
          id: surface.visitId + '-message-' + index,
          order: index,
          body,
          role: 'unknown',
        };
        yield message;
      }
    },
    activeQuoteId: () => undefined,
    resolveQuote: () => undefined,
  };
}
