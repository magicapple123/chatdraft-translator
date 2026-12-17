import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from '../context/conversation-contract';
import { visibleWhatsappElement, type WhatsappSurface } from './surface';

const messageItem = '[data-testid="msg-container"], [role="row"]';
const maxCandidateMessages = 64;

function mountedMessages(surface: WhatsappSurface): HTMLElement[] {
  return Array.from(surface.transcript.querySelectorAll<HTMLElement>(messageItem)).filter(
    visibleWhatsappElement,
  );
}

/**
 * Resolve only mounted, visible messages inside the current WhatsApp transcript.
 * No scrolling, no hidden or off-page content; reply-quote resolution fails closed.
 */
export function whatsappContext(surface: WhatsappSurface): ConversationResolver {
  const scope: ConversationScope = Object.freeze({
    visitId: surface.visitId,
    conversation: surface.conversation,
    transcript: surface.transcript,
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
