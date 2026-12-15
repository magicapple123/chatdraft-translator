import type { ContextLimits } from '../../../src/translation/context-budget';
import { composeTranslationPrompt } from '../../../src/translation/prompt-composer';
import { captureConversation } from '../../../src/website-integration/context/capture-conversation';
import type {
  ConversationMessage,
  ConversationResolver,
} from '../../../src/website-integration/context/conversation-contract';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import { textareaAccess } from '../../../src/website-integration/editor/textarea';

type Scenario =
  | 'normal'
  | 'outside'
  | 'wrong-quote'
  | 'body-root'
  | 'foreign-document'
  | 'stale-draft'
  | 'transcript-replaced'
  | 'route-switch'
  | 'route-switch-after-read'
  | 'resolver-error'
  | 'budgets';

function element(id: string): HTMLElement {
  const target = document.getElementById(id);
  if (!target) throw new Error('Fixture element is missing');
  return target;
}

let submissions = 0;
document.addEventListener('submit', (event) => {
  submissions += 1;
  event.preventDefault();
});

function run(scenario: Scenario, contextLimits?: ContextLimits) {
  const editor = element('draft');
  if (!(editor instanceof HTMLTextAreaElement)) throw new Error('Missing textarea');
  const conversation = element('active');
  const transcript = element('transcript');
  const quote = element('quote');
  const trackedText = element('current').querySelector('p span')?.firstChild;
  let visitId = 'active:1';
  let enumerated = 0;
  let unread = 0;
  const candidates: ConversationMessage[] = [
    { id: 'current', order: 5, body: element('current'), role: 'self' },
    { id: 'hidden', order: 4, body: element('hidden') },
    { id: 'second', order: 3, body: element('second'), role: 'other' },
    { id: 'first', order: 2, body: element('first') },
  ];
  const watchText = (node: Node | null | undefined, accessed: () => void) => {
    if (!(node instanceof Text)) throw new Error('Missing instrumented text');
    const original = node.data;
    Object.defineProperty(node, 'data', {
      get() {
        accessed();
        return original;
      },
    });
  };
  for (const protectedElement of document.querySelectorAll('[data-unread]')) {
    watchText(protectedElement.firstChild, () => (unread += 1));
  }

  if (scenario === 'route-switch-after-read') {
    watchText(trackedText, () => (visitId = 'active:2'));
  }
  if (scenario === 'outside') {
    candidates.unshift({ id: 'outside', order: 6, body: element('other-message') });
  }
  if (scenario === 'budgets') {
    for (let index = 79; index >= 0; index--) {
      const body = document.createElement('div');
      body.textContent = 'Message ' + index;
      transcript.append(body);
      candidates.push({ id: 'message-' + index, order: index + 10, body });
    }
    const tooLong = document.createElement('div');
    tooLong.textContent = 'X'.repeat(2049);
    watchText(tooLong.firstChild, () => (unread += 1));
    const tooManyNodes = document.createElement('div');
    tooManyNodes.append('Incomplete excerpt');
    for (let index = 0; index < 96; index++) tooManyNodes.append(document.createElement('span'));
    transcript.append(tooLong, tooManyNodes);
    candidates.unshift(
      { id: 'large', body: tooLong, order: 100 },
      { id: 'many', body: tooManyNodes, order: 99 },
    );
  }

  const resolver: ConversationResolver = {
    current: () => ({
      visitId,
      conversation: scenario === 'body-root' ? document.body : conversation,
      transcript:
        scenario === 'foreign-document'
          ? document.implementation.createHTMLDocument().body
          : transcript,
    }),
    *recent() {
      if (scenario === 'resolver-error') throw new Error('Synthetic resolver error');
      for (const candidate of candidates) {
        enumerated += 1;
        if (scenario === 'transcript-replaced') transcript.replaceWith(transcript.cloneNode(true));
        if (scenario === 'route-switch') visitId = 'active:2';
        yield candidate;
      }
    },
    activeQuoteId: () => editor.dataset.quote,
    resolveQuote: (_scope, id) => ({
      id: scenario === 'wrong-quote' ? 'different-id' : id,
      body: scenario === 'outside' || scenario === 'wrong-quote' ? element('other-message') : quote,
      order: 1,
      role: 'other',
    }),
  };
  const session = new EditorSession({
    scope: { tabId: 1, frameId: 0, documentId: 'context-fixture', composerId: 'draft' },
    access: textareaAccess(editor),
    conversationId: visitId,
    currentConversation: () => visitId,
    isEligible: () => true,
    verifyHostText: (text) => editor.value === text,
  });
  try {
    const snapshot = session.capture();
    if (!snapshot) throw new Error('Expected a focused fixture editor');
    if (scenario === 'stale-draft') editor.value = 'A newer draft';
    const capture = captureConversation(session, snapshot, resolver);
    const prompt = composeTranslationPrompt({
      draft: snapshot.text,
      targetLanguage: 'fr',
      context: capture,
      ...(contextLimits && { contextLimits }),
    });
    return { capture, prompt, enumerated, unread };
  } finally {
    session.dispose();
  }
}

declare global {
  interface Window {
    conversationFixture: { run: typeof run; submitCount: () => number };
  }
}

window.conversationFixture = { run, submitCount: () => submissions };
