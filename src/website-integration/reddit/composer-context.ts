import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from '../context/conversation-contract';
import type { SiteConfig, SiteSurface } from './composer-surface';
import { visibleAllowed } from './composer-access';

/**
 * Conversation resolver scoped to the current post/thread/live-chat/DM
 * transcript. When no reliable transcript container can be proven, the draft
 * binding omits context rather than guessing.
 */
export function siteContextResolver(
  surface: SiteSurface,
  config: SiteConfig,
): ConversationResolver {
  const transcript = surface.transcript ?? surface.scope;
  const scope: ConversationScope = Object.freeze({
    visitId: surface.visitId,
    conversation: surface.scope,
    transcript,
  });
  const owns = (candidate: ConversationScope): boolean =>
    candidate.visitId === scope.visitId &&
    candidate.conversation === scope.conversation &&
    candidate.transcript === scope.transcript &&
    surface.isCurrent();

  return {
    current: (editor) => (editor === surface.editor && surface.isCurrent() ? scope : undefined),
    *recent(candidate: ConversationScope, limit: number): Iterable<ConversationMessage> {
      if (!owns(candidate) || !Number.isSafeInteger(limit) || limit <= 0) return;
      const items = Array.from(
        transcript.querySelectorAll<HTMLElement>(config.messageSelectors.join(',')),
      ).filter(visibleAllowed);
      const capacity = Math.min(limit, 64);
      const start = Math.max(0, items.length - capacity);
      for (let index = start; index < items.length; index += 1) {
        const body = items[index];
        if (!body) continue;
        yield { id: `${surface.visitId}-msg-${index}`, order: index, body, role: 'unknown' };
      }
    },
    activeQuoteId: () => undefined,
    resolveQuote: () => undefined,
  };
}
