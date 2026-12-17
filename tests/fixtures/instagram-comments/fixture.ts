import {
  type DraftTask,
  type VerifiedDraftWrite,
  DraftTransaction,
} from '../../../src/website-integration/editor/draft-transaction';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import { HostEditLeases } from '../../../src/website-integration/editor/host-edit';
import {
  instagramCommentDraft,
  instagramCommentSelectionDraft,
  readCommentSelection,
} from '../../../src/website-integration/instagram/comment-access';
import { bindInstagramComment } from '../../../src/website-integration/instagram/comment-surface';
import { readInstagramDraft } from '../../../src/website-integration/instagram/dm-access';

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing Instagram comments fixture surface');
  return element;
}

const editor = requireElement<HTMLElement>('#composer');
const replyComposer = requireElement<HTMLElement>('#reply-composer');
const post = requireElement<HTMLElement>('#post');

type HostInput = 'accept' | 'ignore' | 'no-render';

let value = 'Draft A 🙂';
let input: HostInput = 'accept';
let revision = 0;
let composing = false;
const events = {
  beforeinput: 0,
  canceled: 0,
  trustedInput: 0,
  untrustedInput: 0,
  postClicks: 0,
  enter: 0,
  submit: 0,
};

function paint(text: string): void {
  const paragraph = document.createElement('p');
  paragraph.dir = 'auto';
  if (text === '') {
    paragraph.append(document.createElement('br'));
  } else {
    const span = document.createElement('span');
    span.dataset['lexicalText'] = 'true';
    span.textContent = text;
    paragraph.append(span);
  }
  editor.replaceChildren(paragraph);
  if (document.activeElement === editor) {
    const selection = document.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
}

function render(): void {
  paint(value);
}

editor.addEventListener('compositionstart', () => {
  composing = true;
});
editor.addEventListener('compositionend', () => {
  composing = false;
});
editor.addEventListener('beforeinput', (event) => {
  if (
    !(event instanceof InputEvent) ||
    event.isTrusted ||
    event.target !== editor ||
    event.inputType !== 'insertReplacementText'
  ) {
    return;
  }
  events.beforeinput += 1;
  const text = event.dataTransfer?.getData('text/plain');
  if (text === undefined || input === 'ignore') return;
  event.preventDefault();
  events.canceled += 1;
  if (input === 'no-render') return;
  const expectedRevision = revision;
  const route = location.pathname;
  setTimeout(() => {
    if (revision !== expectedRevision || location.pathname !== route || composing) return;
    revision += 1;
    value = text;
    render();
  }, 25);
});
editor.addEventListener('input', (event) => {
  if (event.target !== editor) return;
  if (!event.isTrusted) {
    events.untrustedInput += 1;
    return;
  }
  events.trustedInput += 1;
  revision += 1;
  value = editor.innerText.replaceAll('\uFEFF', '');
});
post.addEventListener('click', () => {
  events.postClicks += 1;
});
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Enter') events.enter += 1;
  },
  true,
);
document.addEventListener(
  'submit',
  (event) => {
    events.submit += 1;
    event.preventDefault();
  },
  true,
);

const leases = new HostEditLeases();
let surface: ReturnType<typeof bindInstagramComment>;
let session: EditorSession | undefined;
let transaction: DraftTransaction | undefined;
let pending: DraftTask | undefined;
let undo: VerifiedDraftWrite | undefined;
let allowed = true;
let currentTask = true;

const scope = {
  tabId: 1,
  frameId: 0,
  documentId: 'instagram-comments-fixture',
  composerId: 'comment-draft',
};

function domSelectionTouches(editor: HTMLElement): boolean {
  const selection = document.getSelection();
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return false;
  return selection.getRangeAt(0).intersectsNode(editor);
}

function bind(): boolean {
  session?.dispose();
  surface?.dispose();
  surface = bindInstagramComment(document);
  const selection = surface ? readCommentSelection(surface.editor) : undefined;
  // An unmappable DOM selection touching the composer must not fall back to the whole draft.
  const unmappable = !!surface && !selection && domSelectionTouches(surface.editor);
  const binding =
    surface && !unmappable
      ? selection
        ? instagramCommentSelectionDraft(surface, scope, leases, selection)
        : instagramCommentDraft(surface, scope, leases)
      : undefined;
  session = binding ? new EditorSession(binding) : undefined;
  transaction = session ? new DraftTransaction(session) : undefined;
  pending = undefined;
  undo = undefined;
  return !!session;
}

function select(start: number, end: number): void {
  const text = readInstagramDraft(editor);
  if (text === undefined || start < 0 || start >= end || end > text.length) return;
  const range = document.createRange();
  const textNode = editor.querySelector('span[data-lexical-text]')?.firstChild;
  if (!(textNode instanceof Text)) return;
  range.setStart(textNode, start);
  range.setEnd(textNode, end);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

const fixture = {
  bind,
  seed(text: string) {
    revision += 1;
    value = text;
    render();
  },
  render,
  setInput(mode: HostInput) {
    input = mode;
  },
  select,
  selection() {
    return readCommentSelection(editor) ?? null;
  },
  revealReplyComposer() {
    replyComposer.hidden = false;
  },
  hideReplyComposer() {
    replyComposer.hidden = true;
  },
  state: () => ({
    host: value,
    visible: editor.innerText,
    features: surface?.features ?? null,
    ...events,
  }),
  revoke() {
    allowed = false;
  },
  supersede() {
    currentTask = false;
  },
  capture() {
    const snapshot = session?.capture();
    pending = snapshot
      ? {
          snapshot,
          taskId: 'instagram-comments-translation',
          canAccess: () => allowed,
          isCurrent: () => currentTask,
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
    return (await transaction.restore(undo, () => allowed)).kind;
  },
  context() {
    if (!session || !surface) return { kind: 'unavailable' as const };
    return { kind: 'omitted' as const };
  },
};

declare global {
  interface Window {
    instagramCommentsFixture: typeof fixture;
  }
}

window.instagramCommentsFixture = fixture;
