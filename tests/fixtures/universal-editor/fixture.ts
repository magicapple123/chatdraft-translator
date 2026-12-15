import { createElement, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import type { TranslationTaskIdentity } from '../../../src/translation/task-contract';
import type { DraftTask } from '../../../src/website-integration/editor/draft-transaction';
import {
  bindFocusedDraft,
  type UniversalAccess,
} from '../../../src/website-integration/universal/focused-draft';

function element(id: string): HTMLElement {
  const target = document.getElementById(id);
  if (!target) throw new Error('Fixture element is missing');
  return target;
}

function ControlledInput() {
  const [value, setValue] = useState('Original controlled text');
  const [render, setRender] = useState(0);
  return [
    createElement('input', {
      key: 'input',
      id: 'controlled',
      value,
      onChange: (event) => setValue(event.currentTarget.value),
    }),
    createElement('output', { key: 'state', id: 'controlled-state' }, value),
    createElement(
      'button',
      { key: 'render', type: 'button', id: 'rerender', onClick: () => setRender(render + 1) },
      'Render ' + render,
    ),
  ];
}

const root = createRoot(element('controlled-mount'));
flushSync(() => root.render(createElement(ControlledInput)));

let submissions = 0;
document.addEventListener('submit', (event) => {
  submissions += 1;
  event.preventDefault();
});
HTMLFormElement.prototype.submit = () => {
  submissions += 1;
};

const reads: Record<string, number> = {};
for (const field of document.querySelectorAll('input, textarea')) {
  const descriptor =
    Object.getOwnPropertyDescriptor(field, 'value') ??
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value');
  if (!descriptor?.get || !descriptor.set) throw new Error('Missing native field accessors');
  const { get, set } = descriptor;
  Object.defineProperty(field, 'value', {
    configurable: true,
    get() {
      reads[field.id] = (reads[field.id] ?? 0) + 1;
      return get.call(field);
    },
    set,
  });
}

const privateDraft = element('private').firstChild;
const textValue = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue')?.get;
if (!privateDraft || !textValue) throw new Error('Missing private text fixture');
Object.defineProperty(privateDraft, 'nodeValue', {
  get() {
    reads.private = (reads.private ?? 0) + 1;
    return textValue.call(privateDraft);
  },
});

const scope = { tabId: 3, frameId: 0, documentId: 'universal-fixture', composerId: '' };
let state: UniversalAccess = {
  ...scope,
  document,
  enabled: false,
  granted: true,
  dedicatedEligible: false,
};
const subscriptions = new Set<() => void>();
const setAccess = (update: Partial<UniversalAccess>) => {
  state = { ...state, ...update };
  for (const changed of subscriptions) changed();
};

function prepare(id: string, userInitiated = true, compositionIsIdle = true) {
  const binding = bindFocusedDraft({
    userInitiated,
    document,
    element: element(id),
    scope: { ...scope, composerId: id },
    currentAccess: () => state,
    subscribeAccessChanges(changed) {
      subscriptions.add(changed);
      return () => subscriptions.delete(changed);
    },
    compositionIsIdle: () => compositionIsIdle,
    verifyHostText(target, text) {
      if (target.id === 'controlled') return element('controlled-state').textContent === text;
      return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
        ? target.value === text
        : target.textContent === text;
    },
  });
  const capture = binding?.capture();
  if (!binding || !capture) {
    binding?.dispose();
    return undefined;
  }
  const identity: TranslationTaskIdentity = { scope: capture.snapshot.scope, taskId: 'task' };
  const task: DraftTask = {
    taskId: identity.taskId,
    snapshot: capture.snapshot,
    canAccess: binding.canAccess,
    isCurrent: (candidate) => candidate === identity,
  };
  return { binding, capture, task, identity };
}

const fixture = {
  prepare,
  setAccess,
  reads: () => ({ ...reads }),
  resetReads: () => {
    for (const key of Object.keys(reads)) reads[key] = 0;
  },
  submitCount: () => submissions,
  subscriptionCount: () => subscriptions.size,
};

declare global {
  interface Window {
    universalFixture: typeof fixture;
  }
}

window.universalFixture = fixture;
