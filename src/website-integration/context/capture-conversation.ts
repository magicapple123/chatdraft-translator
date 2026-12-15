import type { ContextCapture, ContextMessage } from '../../translation/context-types';
import type { DraftSnapshot } from '../editor/editor-contract';
import type { EditorSession } from '../editor/editor-session';
import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from './conversation-contract';
import { readMessageBody } from './message-text';

const maxCandidates = 64;
const maxMessages = 50;
const unavailable: ContextCapture = Object.freeze({ kind: 'unavailable' });

function validId(id: string): boolean {
  return id.length > 0 && id.length <= 256;
}

function validScope(
  editor: HTMLElement,
  snapshot: DraftSnapshot,
  scope: ConversationScope | undefined,
): scope is ConversationScope {
  if (!scope || scope.visitId !== snapshot.conversationId) return false;
  const { conversation, transcript } = scope;
  const document = editor.ownerDocument;
  return (
    editor.getRootNode() === document &&
    conversation.getRootNode() === document &&
    transcript.getRootNode() === document &&
    conversation !== document.documentElement &&
    conversation !== document.body &&
    conversation !== editor &&
    conversation.contains(editor) &&
    conversation !== transcript &&
    conversation.contains(transcript) &&
    !transcript.contains(editor) &&
    !editor.contains(transcript)
  );
}

function sameScope(original: ConversationScope, current: ConversationScope | undefined): boolean {
  return (
    current !== undefined &&
    original.visitId === current.visitId &&
    original.conversation === current.conversation &&
    original.transcript === current.transcript
  );
}

function project(candidate: ConversationMessage, transcript: Element): ContextMessage | undefined {
  const { body, id, order, role = 'unknown' } = candidate;
  if (
    !validId(id) ||
    !Number.isSafeInteger(order) ||
    body === transcript ||
    body.getRootNode() !== transcript.ownerDocument ||
    !transcript.contains(body)
  ) {
    return undefined;
  }
  const text = readMessageBody(body);
  return text === undefined ? undefined : Object.freeze({ id, order, role, text });
}

/** Synchronously capture the transcript of a currently owned dedicated editor. */
export function captureConversation(
  session: EditorSession,
  snapshot: DraftSnapshot,
  resolver: ConversationResolver,
  messageLimit = maxMessages,
): ContextCapture {
  try {
    if (!Number.isSafeInteger(messageLimit) || messageLimit < 0) return unavailable;
    if (messageLimit === 0) return { kind: 'omitted' };
    if (snapshot.bindingId !== session.id || !session.matches(snapshot)) return unavailable;
    const editor = session.binding.access.element;
    const proposed = resolver.current(editor);
    if (!validScope(editor, snapshot, proposed)) return unavailable;
    const scope = Object.freeze({ ...proposed });
    const stillOwned = () =>
      sameScope(scope, resolver.current(editor)) &&
      validScope(editor, snapshot, scope) &&
      session.matches(snapshot);

    const candidates: ConversationMessage[] = [];
    for (const candidate of resolver.recent(scope, maxCandidates)) {
      candidates.push({ ...candidate });
      if (candidates.length === maxCandidates) break;
    }
    const quoteId = resolver.activeQuoteId(scope, editor);
    const quoteCandidate =
      quoteId && validId(quoteId) ? resolver.resolveQuote(scope, quoteId) : undefined;
    if (!stillOwned()) return unavailable;

    const quoted =
      quoteCandidate?.id === quoteId && quoteCandidate
        ? project(quoteCandidate, scope.transcript)
        : undefined;
    const messages: ContextMessage[] = [];
    const capacity = Math.min(maxMessages, messageLimit) - Number(quoted !== undefined);
    candidates.sort((first, second) => second.order - first.order);
    for (const candidate of candidates) {
      if (messages.length === capacity) break;
      if (candidate.id === quoted?.id) continue;
      const message = project(candidate, scope.transcript);
      if (message) messages.push(message);
    }
    if (!stillOwned()) return unavailable;

    return Object.freeze({
      kind: 'available',
      messages: Object.freeze(messages.reverse()),
      ...(quoted && { quoted }),
    });
  } catch {
    return unavailable;
  }
}
