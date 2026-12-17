import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from '../context/conversation-contract';
import { articleSelector, messageEntrySelector } from './config';
import { visibleElement } from './dom';
import type { XSurface } from './surface';

const maxCandidateMessages = 64;

/** Resolve only currently mounted entries inside this X transcript. */
export function xContext(surface: XSurface): ConversationResolver {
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

  const rowSelector = surface.mode === 'dm' ? messageEntrySelector : articleSelector;

  return {
    current: (editor) => (editor === surface.editor && surface.isCurrent() ? scope : undefined),
    *recent(candidate, limit) {
      if (!owns(candidate) || !Number.isSafeInteger(limit) || limit <= 0) return;
      const rows = Array.from(surface.transcript.querySelectorAll<HTMLElement>(rowSelector)).filter(
        visibleElement,
      );
      const start = Math.max(0, rows.length - Math.min(limit, maxCandidateMessages));
      for (let index = start; index < rows.length; index += 1) {
        const body = rows[index];
        if (!body) continue;
        const message: ConversationMessage = {
          id: surface.mode === 'dm' ? 'x-dm-message-' + index : 'x-reply-message-' + index,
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
