import { bindDiscordChannel } from '../../../src/website-integration/discord/channel-surface';
import { discordChannelContext } from '../../../src/website-integration/discord/channel-context';
import { discordChannelDraft } from '../../../src/website-integration/discord/draft-access';
import { captureConversation } from '../../../src/website-integration/context/capture-conversation';
import {
  type DraftTask,
  type VerifiedDraftWrite,
  DraftTransaction,
} from '../../../src/website-integration/editor/draft-transaction';
import { EditorSession } from '../../../src/website-integration/editor/editor-session';
import { HostEditLeases } from '../../../src/website-integration/editor/host-edit';

const editor = document.querySelector<HTMLElement>('#composer');
const form = document.querySelector<HTMLFormElement>('#channel-form');
const placeholder = document.querySelector<HTMLElement>('#placeholder');
if (!editor || !form || !placeholder) throw new Error('Missing Discord thread fixture surface');

type HostInput = 'accept' | 'ignore' | 'visible-only' | 'extra-input' | 'no-render' | 'held';

function plainBlock(text: string): HTMLElement {
  const block = document.createElement('div');
  block.dataset.slateNode = 'element';
  const textNode = document.createElement('span');
  textNode.dataset.slateNode = 'text';
  const leaf = document.createElement('span');
  leaf.dataset.slateLeaf = 'true';
  const marker = document.createElement('span');
  if (text) {
    marker.dataset.slateString = 'true';
    marker.textContent = text;
  } else {
    marker.dataset.slateZeroWidth = 'n';
    marker.dataset.slateLength = '0';
    marker.append('\uFEFF', document.createElement('br'));
  }
  leaf.append(marker);
  textNode.append(leaf);
  block.append(textNode);
  return block;
}

function hostView(editor: HTMLElement, placeholder: HTMLElement) {
  let value = '';
  let input: HostInput = 'accept';
  let revision = 0;
  let composing = false;
  let queued: (() => void) | undefined;
  const events = { trusted: 0, untrusted: 0, beforeinput: 0, canceled: 0, submit: 0 };
  function paint(text: string, placeCaret: boolean) {
    editor.replaceChildren(...text.split('\n').map(plainBlock));
    const end = editor.querySelector(
      ':scope > div:last-child span[data-slate-string], :scope > div:last-child span[data-slate-zero-width]',
    )?.firstChild;
    if (placeCaret && end instanceof Text && document.activeElement === editor) {
      document.getSelection()?.collapse(end, end.data === '\uFEFF' ? 0 : end.length);
    }
  }
  function render() {
    paint(value, true);
    placeholder.hidden = value.length > 0;
  }
  editor.addEventListener('compositionstart', () => (composing = true));
  editor.addEventListener('compositionend', () => (composing = false));
  editor.addEventListener('beforeinput', (event) => {
    if (event.isTrusted || event.target !== editor || event.inputType !== 'insertReplacementText') {
      return;
    }
    events.beforeinput += 1;
    const [range, otherRange] = event.getTargetRanges();
    const text = event.dataTransfer?.getData('text/plain');
    if (
      !range ||
      otherRange ||
      !editor.contains(range.startContainer) ||
      !editor.contains(range.endContainer) ||
      text === undefined ||
      input === 'ignore'
    ) {
      return;
    }
    event.preventDefault();
    events.canceled += 1;
    if (input === 'no-render') return;
    const expectedRevision = revision;
    const route = location.pathname;
    const behavior = input;
    const reconcile = () => {
      if (revision !== expectedRevision || location.pathname !== route || composing) return;
      if (behavior === 'visible-only') {
        paint(text, false);
        return;
      }
      revision += 1;
      value = text;
      render();
    };
    if (input === 'held') queued = reconcile;
    else if (input === 'extra-input') {
      reconcile();
      editor.dispatchEvent(new InputEvent('input', { bubbles: true }));
    } else {
      setTimeout(reconcile, 25);
    }
  });
  editor.addEventListener('input', (event) => {
    if (event.target !== editor) return;
    if (!event.isTrusted) {
      events.untrusted += 1;
      return;
    }
    events.trusted += 1;
    revision += 1;
    const nativeText = editor.innerText.replaceAll('\uFEFF', '');
    const emptyBlockBreak =
      value === '' &&
      event instanceof InputEvent &&
      event.inputType === 'insertText' &&
      !!event.data &&
      !event.data.includes('\n') &&
      editor.querySelector('[data-slate-zero-width="n"] br') &&
      nativeText.endsWith('\n');
    value = emptyBlockBreak ? nativeText.slice(0, -1) : nativeText;
    render();
  });
  editor.closest('form')?.addEventListener('submit', (event) => {
    events.submit += 1;
    event.preventDefault();
  });
  render();
  return {
    render,
    seed(text: string) {
      revision += 1;
      value = text;
      render();
    },
    setInput(mode: HostInput) {
      input = mode;
    },
    flush() {
      const callback = queued;
      queued = undefined;
      callback?.();
    },
    state: () => ({
      host: value,
      visible: editor.innerText.replaceAll('\uFEFF', ''),
      hasPlaceholder: !placeholder.hidden,
      ...events,
    }),
  };
}

const host = hostView(editor, placeholder);
const leases = new HostEditLeases();
let surface: ReturnType<typeof bindDiscordChannel>;
let session: EditorSession | undefined;
let transaction: DraftTransaction | undefined;
let pending: DraftTask | undefined;
let undo: VerifiedDraftWrite | undefined;
let allowed = true;
let currentTask = true;

function bind(): boolean {
  session?.dispose();
  surface?.dispose();
  surface = bindDiscordChannel(document);
  session = surface
    ? new EditorSession(
        discordChannelDraft(
          surface,
          {
            tabId: 1,
            frameId: 0,
            documentId: 'discord-thread-fixture',
            composerId: 'thread-draft',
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
  seed: host.seed,
  render: host.render,
  state: host.state,
  setInput: host.setInput,
  flush: host.flush,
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
          taskId: 'discord-thread-translation',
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
    const snapshot = session?.capture();
    return session && snapshot && surface
      ? captureConversation(session, snapshot, discordChannelContext(surface))
      : { kind: 'unavailable' as const };
  },
};

declare global {
  interface Window {
    discordThreadFixture: typeof fixture;
  }
}

window.discordThreadFixture = fixture;
