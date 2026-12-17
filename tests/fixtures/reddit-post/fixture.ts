import type { ContextCapture } from '../../../src/translation/context-types';
import type { ComposerScope } from '../../../src/translation/task-contract';
import {
  type DraftTask,
  type VerifiedDraftWrite,
} from '../../../src/website-integration/editor/draft-transaction';
import type { EditorTaskBinding } from '../../../src/website-integration/editor/editor-task';
import { HostEditLeases } from '../../../src/website-integration/editor/host-edit';
import { redditConfig } from '../../../src/website-integration/reddit/config';
import { redditSite } from '../../../src/website-integration/reddit/site';

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing Reddit fixture surface');
  return element;
}

const editor = requireElement<HTMLElement>('#composer');
const placeholder = requireElement<HTMLElement>('#placeholder');

type HostInput = 'accept' | 'ignore' | 'no-render';

let value = '';
let input: HostInput = 'accept';
let revision = 0;
let composing = false;
const events = {
  beforeinput: 0,
  canceled: 0,
  trustedInput: 0,
  untrustedInput: 0,
  submit: 0,
  enter: 0,
};

function paint(text: string): void {
  editor.replaceChildren();
  if (text === '') {
    editor.append(document.createElement('br'));
  } else {
    const paragraph = document.createElement('p');
    const span = document.createElement('span');
    span.dataset.lexicalText = 'true';
    span.textContent = text;
    paragraph.append(span);
    editor.append(paragraph);
  }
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
  placeholder.hidden = value.length > 0;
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
  value = editor.innerText.replaceAll('﻿', '');
});
editor.closest('form')?.addEventListener('submit', (event) => {
  events.submit += 1;
  event.preventDefault();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') events.enter += 1;
});

const leases = new HostEditLeases();
const channel = new AbortController();
const scope: ComposerScope = {
  tabId: 1,
  frameId: 0,
  documentId: 'reddit-fixture',
  composerId: 'comment-draft',
};

let binding: EditorTaskBinding | undefined;
let pending: DraftTask | undefined;
let undo: VerifiedDraftWrite | undefined;
let lastContext: ContextCapture | undefined;
const allowed = true;
const currentTask = true;

function bind(): boolean {
  binding?.dispose();
  const surface = redditSite.surface(document);
  if (!surface) return false;
  binding = redditSite.draft({
    editor: surface.editor,
    scope,
    leases,
    channelSignal: channel.signal,
    messageLimit: 10,
    isCurrent: () => currentTask,
    idle: () => true,
  });
  pending = undefined;
  undo = undefined;
  lastContext = undefined;
  return binding !== undefined;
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
  state: () => ({
    host: value,
    visible: editor.innerText,
    hasPlaceholder: !placeholder.hidden,
    ...events,
  }),
  capture() {
    const captured = binding?.capture();
    lastContext = captured?.context;
    pending = captured
      ? {
          snapshot: captured.snapshot,
          taskId: 'reddit-translation',
          canAccess: () => allowed,
          isCurrent: () => currentTask,
        }
      : undefined;
    return captured?.snapshot.text;
  },
  async replace(text: string) {
    const owner = binding?.transaction;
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
    if (binding?.transaction === owner && pending === task) {
      undo = result.kind === 'applied' ? result.write : undefined;
    }
    return result.kind;
  },
  async undo() {
    if (!binding || !undo) return 'refused';
    return (await binding.undo.run()).kind;
  },
  context(): ContextCapture {
    return lastContext ?? { kind: 'unavailable' };
  },
  config: redditConfig,
};

declare global {
  interface Window {
    redditPostFixture: typeof fixture;
  }
}

window.redditPostFixture = fixture;
