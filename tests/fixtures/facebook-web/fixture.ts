/**
 * Facebook/Messenger fixture harness (FIXTURE-ONLY).
 *
 * Synthetic DOM host view for the facebook adapter (comment/reply surface shown
 * here; Messenger DM, post and Story reply surfaces share the same adapter).
 * This page is NOT the real Facebook/Messenger; selectors are unverified
 * assumptions pending an account. No login wall, no real-site visit, and this
 * harness never posts or sends a message.
 */
import { bindFacebookSurface } from '../../../src/website-integration/facebook/surface';
import { facebookDraftBinding } from '../../../src/website-integration/facebook/access';
import { facebookContext } from '../../../src/website-integration/facebook/context';
import { captureConversation } from '../../../src/website-integration/context/capture-conversation';
import {
  type DraftTask,
  type VerifiedDraftWrite,
  DraftTransaction,
} from '../../../src/website-integration/editor/draft-transaction';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import { HostEditLeases } from '../../../src/website-integration/editor/host-edit';

const composer = document.querySelector<HTMLElement>('#composer');
if (!composer) throw new Error('Missing Facebook fixture composer');
const editor: HTMLElement = composer;

function paint(text: string): void {
  editor.replaceChildren();
  if (text === '') {
    editor.append(document.createElement('br'));
    return;
  }
  const paragraph = document.createElement('p');
  const span = document.createElement('span');
  span.textContent = text;
  paragraph.append(span);
  editor.append(paragraph);
}

const leases = new HostEditLeases();
let surface: ReturnType<typeof bindFacebookSurface>;
let session: EditorSession | undefined;
let transaction: DraftTransaction | undefined;
let pending: DraftTask | undefined;
let undo: VerifiedDraftWrite | undefined;

function bind(): boolean {
  session?.dispose();
  surface?.dispose();
  surface = bindFacebookSurface(document);
  session = surface
    ? new EditorSession(
        facebookDraftBinding(
          surface,
          {
            tabId: 1,
            frameId: 0,
            documentId: 'facebook-fixture',
            composerId: 'facebook-draft',
          },
          leases,
        ),
      )
    : undefined;
  transaction = session ? new DraftTransaction(session) : undefined;
  pending = undefined;
  undo = undefined;
  return !!session;
}

const fixture = {
  bind,
  seed(text: string) {
    paint(text);
  },
  state() {
    return {
      host: editor.textContent ?? '',
      visible: editor.innerText.replaceAll('\uFEFF', ''),
    };
  },
  capture() {
    const snapshot = session?.capture();
    pending = snapshot
      ? {
          snapshot,
          taskId: 'facebook-translation',
          canAccess: () => true,
          isCurrent: () => true,
        }
      : undefined;
    return snapshot?.text;
  },
  async replace(text: string) {
    const owner = transaction;
    const task = pending;
    if (!owner || !task) return 'refused';
    const result = await owner.commit(
      task,
      {
        kind: 'complete',
        identity: { taskId: task.taskId, scope: task.snapshot.scope },
        mode: 'instant-replace',
        contextCount: 0,
        text,
      },
      'instant',
    );
    if (owner === transaction && pending === task) {
      undo = result.kind === 'applied' ? result.write : undefined;
    }
    return result.kind;
  },
  async undo() {
    if (!transaction || !undo) return 'refused';
    return (await transaction.restore(undo, () => true)).kind;
  },
  context() {
    const snapshot = session?.capture();
    return session && snapshot && surface
      ? captureConversation(session, snapshot, facebookContext(surface))
      : { kind: 'unavailable' as const };
  },
};

declare global {
  interface Window {
    facebookWebFixture: typeof fixture;
  }
}

window.facebookWebFixture = fixture;
