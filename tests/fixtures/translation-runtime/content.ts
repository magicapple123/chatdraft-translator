import { browser } from 'wxt/browser';

import {
  openTranslationDocument,
  type DocumentInvitation,
} from '../../../src/runtime/translation-document';
import {
  translationPortName,
  translationProtocolVersion as version,
  translationReplySchema,
} from '../../../src/runtime/translation-wire';
import { captureConversation } from '../../../src/website-integration/context/capture-conversation';
import { DraftTransaction } from '../../../src/website-integration/editor/draft-transaction';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import {
  EditorTask,
  type EditorTaskBinding,
  type EditorTaskChannel,
  type SuggestionContext,
} from '../../../src/website-integration/editor/editor-task';
import { textareaAccess } from '../../../src/website-integration/editor/textarea';
import { DraftUndo } from '../../../src/website-integration/editor/undo';
import { bindFocusedDraft } from '../../../src/website-integration/universal/focused-draft';
import type { FixtureAction } from './worker';

function bindEditor(
  invitation: DocumentInvitation,
  element: HTMLTextAreaElement,
  channel: EditorTaskChannel,
): EditorTaskBinding | undefined {
  const { scope } = invitation;
  if (invitation.path === 'universal') {
    return bindFocusedDraft({
      userInitiated: true,
      document,
      element,
      scope,
      currentAccess: () => ({
        ...scope,
        document,
        enabled: true,
        granted: !channel.signal.aborted,
        dedicatedEligible: false,
      }),
      subscribeAccessChanges(changed) {
        channel.signal.addEventListener('abort', changed);
        return () => channel.signal.removeEventListener('abort', changed);
      },
      compositionIsIdle: () => true,
      verifyHostText: (target, text) => target === element && element.value === text,
    });
  }
  const conversation = element.closest('section');
  const transcript = conversation?.querySelector('.transcript');
  const messageBody = transcript?.querySelector('p');
  if (!conversation || !transcript || !messageBody) return undefined;
  const visitId = scope.documentId;
  const session = new EditorSession({
    scope,
    access: textareaAccess(element),
    conversationId: visitId,
    currentConversation: () => (channel.signal.aborted ? undefined : visitId),
    isEligible: () => !channel.signal.aborted,
    verifyHostText: (text) => element.value === text,
  });
  const transaction = new DraftTransaction(session);
  const canAccess = () => !channel.signal.aborted && element.isConnected;
  return {
    signal: channel.signal,
    transaction,
    canAccess,
    undo: new DraftUndo(session, transaction, canAccess),
    capture() {
      const snapshot = session.capture();
      if (!snapshot) return undefined;
      const message = {
        body: messageBody,
        id: 'fixture-message',
        role: 'other',
        order: 1,
      } as const;
      return {
        snapshot,
        context: captureConversation(session, snapshot, {
          current: () => ({ visitId, transcript, conversation }),
          recent: () => [message],
          activeQuoteId: () => message.id,
          resolveQuote: () => message,
        }),
      };
    },
    dispose: () => session.dispose(),
  };
}

function createFixtureContent() {
  const editors = new Map<string, { task: EditorTask; generation: symbol }>();
  function editor(id: string) {
    const target = document.getElementById(id);
    if (!(target instanceof HTMLTextAreaElement)) throw new Error('Editor fixture missing');
    return target;
  }
  async function launch(
    invitation: DocumentInvitation,
    suggestion?: SuggestionContext,
  ): Promise<void> {
    const id = invitation.scope.composerId;
    const target = editor(id);
    editors.get(id)?.task.cancel();
    const entry = { task: new EditorTask(), generation: Symbol(id) };
    editors.set(id, entry);
    const status = (value: string) => {
      if (editors.get(id)?.generation === entry.generation) target.dataset.status = value;
    };
    status('connecting');
    target.dataset.progress = 'none';
    const port = browser.runtime.connect({ name: translationPortName });
    const admission = await openTranslationDocument(port, invitation);
    if (admission.kind === 'refused') return status(admission.code);
    const { channel } = admission;
    if (editors.get(id) !== entry) return channel.dispose();
    const binding = bindEditor(invitation, target, channel);
    if (!binding) {
      channel.dispose();
      return status('refused');
    }
    channel.signal.addEventListener('abort', () => {
      if (target.dataset.status === 'preview' || target.dataset.status === 'applied')
        status('disconnected');
    });
    const result = await entry.task.start(
      binding,
      channel,
      () => {
        if (editors.get(id) === entry) target.dataset.progress = 'received';
      },
      suggestion,
    );
    if (editors.get(id) !== entry) return;
    status(result.kind === 'failed' ? result.code : result.kind);
    if (result.kind === 'preview') target.dataset.contextCount = String(result.context.length);
    if (result.kind === 'suggestion-choices') {
      target.dataset.request = result.request;
      target.dataset.suggestions = JSON.stringify(result.suggestions);
    }
    if (result.kind === 'suggestion-applied') {
      target.dataset.request = result.request;
      target.dataset.appliedText = result.text;
      target.dataset.conversationId = result.conversationId;
      target.dataset.rephraseable = String(result.rephraseable);
    }
  }
  return (action: FixtureAction): void => {
    if (action.kind === 'launch') {
      void launch(action.invitation, action.suggestion);
      return;
    }
    if (action.kind === 'choose') {
      const { task } = editors.get(action.editorId) ?? {};
      if (!task) return;
      void task.chooseSuggestion(action.index).then((result) => {
        const target = editor(action.editorId);
        target.dataset.status = result.kind;
        if (result.kind === 'suggestion-applied') {
          target.dataset.request = result.request;
          target.dataset.appliedText = result.text;
          target.dataset.conversationId = result.conversationId;
          target.dataset.rephraseable = String(result.rephraseable);
        }
      });
      return;
    }
    if (action.kind === 'check-storage') {
      void browser.storage.local.get('fixture.provider.credential').then(
        (items) => {
          document.body.dataset.storage = Object.keys(items).length ? 'exposed' : 'empty';
        },
        () => {
          document.body.dataset.storage = 'blocked';
        },
      );
      return;
    }
    if (action.kind === 'probe') {
      const port = browser.runtime.connect({ name: translationPortName });
      port.onMessage.addListener((payload: unknown) => {
        const reply = translationReplySchema.parse(payload);
        if (reply.kind === 'translation.ready' && action.start) port.postMessage(action.start);
        if (reply.kind === 'translation.refused') document.body.dataset.probe = reply.code;
      });
      port.postMessage({ version, kind: 'translation.attach', invocationId: action.invocationId });
      return;
    }
    const { task } = editors.get(action.editorId) ?? {};
    if (!task) return;
    if (action.kind === 'cancel') task.cancel();
    if (action.kind === 'confirm') {
      void task.confirm().then((result) => {
        editor(action.editorId).dataset.status = result.kind;
      });
    }
    if (action.kind === 'undo') {
      void task.undo().then((result) => {
        editor(action.editorId).dataset.undo = result;
      });
    }
  };
}

globalThis.translationFixtureContent ??= createFixtureContent();
