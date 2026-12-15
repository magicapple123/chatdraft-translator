import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from '../context/conversation-contract';
import { visibleInstagramElement, type InstagramDirectSurface } from './dm-surface';

const messageArticle = '[role="article"][aria-roledescription="message" i]';
const maxCandidateMessages = 64;

function messageArticles(surface: InstagramDirectSurface): HTMLElement[] {
  return Array.from(surface.messageList.querySelectorAll<HTMLElement>(messageArticle)).filter(
    visibleInstagramElement,
  );
}

/** Resolve only currently mounted message articles inside this Instagram DM transcript. */
export function instagramDirectContext(surface: InstagramDirectSurface): ConversationResolver {
  const scope: ConversationScope = Object.freeze({
    visitId: surface.visitId,
    conversation: surface.conversation,
    transcript: surface.messageList,
  });
  const owns = (candidate: ConversationScope) =>
    candidate.visitId === scope.visitId &&
    candidate.conversation === scope.conversation &&
    candidate.transcript === scope.transcript &&
    surface.isCurrent();

  return {
    current: (editor) => (editor === surface.editor && surface.isCurrent() ? scope : undefined),
    *recent(candidate, limit) {
      if (!owns(candidate) || !Number.isSafeInteger(limit) || limit <= 0) return;
      const mounted = messageArticles(surface);
      const start = Math.max(0, mounted.length - Math.min(limit, maxCandidateMessages));
      for (let index = start; index < mounted.length; index += 1) {
        const body = mounted[index];
        if (!body) continue;
        const message: ConversationMessage = {
          id: 'instagram-message-' + index,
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
