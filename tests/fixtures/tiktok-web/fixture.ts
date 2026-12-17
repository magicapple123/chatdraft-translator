/**
 * TikTok fixture harness (FIXTURE-ONLY).
 *
 * Synthetic DOM host view for the tiktok adapter (comment/reply surface shown
 * here; DM and caption surfaces share the same adapter). This page is NOT the
 * real TikTok; selectors are unverified assumptions pending an account. No
 * login wall, no real-site visit, and this harness never posts or sends a message.
 */
import { bindTiktokSurface } from '../../../src/website-integration/tiktok/surface';
import { tiktokDraftBinding } from '../../../src/website-integration/tiktok/access';
import { tiktokContext } from '../../../src/website-integration/tiktok/context';
import { captureConversation } from '../../../src/website-integration/context/capture-conversation';
import {
  type DraftTask,
  type VerifiedDraftWrite,
  DraftTransaction,
} from '../../../src/website-integration/editor/draft-transaction';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import { HostEditLeases } from '../../../src/website-integration/editor/host-edit';

const composer = document.querySelector<HTMLElement>('#composer');
if (!composer) throw new Error('Missing TikTok fixture composer');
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
let surface: ReturnType<typeof bindTiktokSurface>;
let session: EditorSession | undefined;
let transaction: DraftTransaction | undefined;
let pending: DraftTask | undefined;
let undo: VerifiedDraftWrite | undefined;

function bind(): boolean {
  session?.dispose();
  surface?.dispose();
  surface = bindTiktokSurface(document);
  session = surface
    ? new EditorSession(
        tiktokDraftBinding(
          surface,
          {
            tabId: 1,
            frameId: 0,
            documentId: 'tiktok-fixture',
            composerId: 'tiktok-draft',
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
          taskId: 'tiktok-translation',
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
      ? captureConversation(session, snapshot, tiktokContext(surface))
      : { kind: 'unavailable' as const };
  },
};

declare global {
  interface Window {
    tiktokWebFixture: typeof fixture;
  }
}

window.tiktokWebFixture = fixture;
