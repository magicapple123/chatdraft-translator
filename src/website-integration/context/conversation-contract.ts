import type { ContextMessage } from '../../translation/context-types';

export interface ConversationScope {
  /** A local visit ID shared with the editor binding, including across SPA route changes. */
  readonly visitId: string;
  readonly conversation: Element;
  readonly transcript: Element;
}

export interface ConversationMessage {
  readonly id: string;
  readonly order: number;
  readonly body: Element;
  readonly role?: ContextMessage['role'];
}

export interface ConversationResolver {
  /** Prove this exact editor owns the current transcript. Return undefined on ambiguity. */
  current(editor: HTMLElement): ConversationScope | undefined;
  /** Enumerate at most limit recent candidates in the supplied transcript without reading text. */
  recent(scope: ConversationScope, limit: number): Iterable<ConversationMessage>;
  /** Read only local reply identity metadata associated with this editor. */
  activeQuoteId(scope: ConversationScope, editor: HTMLElement): string | undefined;
  /** Find the exact quoted body in this transcript using a scoped, bounded lookup. */
  resolveQuote(scope: ConversationScope, id: string): ConversationMessage | undefined;
}
