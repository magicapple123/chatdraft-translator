import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import {
  DraftTransaction,
  type DraftTask,
} from '../../../src/website-integration/editor/draft-transaction';
import type { EditorBinding } from '../../../src/website-integration/editor/editor-contract';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import { plaintextEditableAccess } from '../../../src/website-integration/editor/plaintext-editable';
import { textareaAccess } from '../../../src/website-integration/editor/textarea';
import { DraftUndo } from '../../../src/website-integration/editor/undo';

declare global {
  interface Window {
    readonly draftFixture: typeof fixture;
  }
}

function ControlledTextarea() {
  const [draft, setDraft] = useState('Original controlled draft');
  const [, render] = useState(0);
  return (
    <form>
      <textarea
        id="controlled"
        aria-label="Controlled draft"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <output id="controlled-state" hidden>
        {draft}
      </output>
      <button id="rerender" type="button" onClick={() => render((revision) => revision + 1)}>
        Re-render owner
      </button>
      <button type="submit">Send controlled draft</button>
    </form>
  );
}

let submissions = 0;
document.addEventListener('submit', (event) => {
  submissions += 1;
  event.preventDefault();
});

function syntheticEditor(id: string) {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing fixture editor ' + id);
  const access =
    element instanceof HTMLTextAreaElement
      ? textareaAccess(element)
      : plaintextEditableAccess(element);
  const scope = { tabId: 1, frameId: 0, documentId: 'document-1', composerId: id };
  const controls: {
    currentTask: string;
    conversation: string;
    canAccess: boolean;
    verifyHostText: EditorBinding['verifyHostText'];
    canRestore: NonNullable<EditorBinding['canRestoreUnconfirmed']>;
  } = {
    currentTask: 'task-1',
    conversation: 'conversation-1/visit-1',
    canAccess: true,
    verifyHostText: async (text: string) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const state =
        id === 'controlled'
          ? document.getElementById('controlled-state')?.textContent
          : access.read();
      return state === text;
    },
    canRestore: () => false,
  };
  const session = new EditorSession({
    scope,
    access,
    conversationId: controls.conversation,
    currentConversation: () => controls.conversation,
    isEligible: () => true,
    verifyHostText: (text) => controls.verifyHostText(text),
    canRestoreUnconfirmed: (text) => controls.canRestore(text),
  });
  const transaction = new DraftTransaction(session);
  const canAccess = () => controls.canAccess;
  const undo = new DraftUndo(session, transaction, canAccess);
  const task = (): DraftTask | undefined => {
    const snapshot = session.capture();
    return (
      snapshot && {
        snapshot,
        taskId: controls.currentTask,
        canAccess,
        isCurrent: ({ taskId }) => controls.currentTask === taskId,
      }
    );
  };
  return { access, session, transaction, controls, undo, task };
}

const fixture = {
  prepare: syntheticEditor,
  submitCount: () => submissions,
};
Object.defineProperty(window, 'draftFixture', { value: fixture });

const root = document.getElementById('react-editor');
if (!root) throw new Error('Missing React fixture');
createRoot(root).render(<ControlledTextarea />);
