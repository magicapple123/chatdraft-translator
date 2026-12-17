import { describe, expect, it } from 'vitest';

import type { ContextCapture } from '../../src/translation/context-types';
import type { ComposerScope, TaskOutcome } from '../../src/translation/task-contract';
import type { DraftSnapshot } from '../../src/website-integration/editor/editor-contract';
import { DraftTransaction } from '../../src/website-integration/editor/draft-transaction';
import type { EditorSession } from '../../src/website-integration/editor/editor-session';
import {
  EditorTask,
  type EditorTaskBinding,
  type EditorTaskChannel,
  type EditorTaskRequest,
  type SuggestionContext,
} from '../../src/website-integration/editor/editor-task';
import { DraftUndo } from '../../src/website-integration/editor/undo';

const scope: ComposerScope = {
  tabId: 1,
  frameId: 0,
  documentId: 'doc-1',
  composerId: 'composer-1',
};
const context: ContextCapture = {
  kind: 'available',
  messages: [{ id: 'm1', order: 1, role: 'other', text: 'Are you free Friday?' }],
};
const noop = () => {};

function harness(initial: string, conversationId = 'visit-1') {
  let value = initial;
  let revision = 0;
  const bindingId = Symbol('binding');
  const invalidation = new Set<() => void>();
  const binding = {
    scope,
    access: {} as never,
    conversationId,
    currentConversation: () => conversationId,
    isEligible: () => true,
    verifyHostText: (text: string) => text === value,
  };
  const snapshot = (): DraftSnapshot => ({
    bindingId,
    scope,
    conversationId,
    revision,
    text: value,
  });
  const session = {
    binding,
    capture: snapshot,
    replace(expected: DraftSnapshot, text: string, canWrite: () => boolean) {
      if (!canWrite() || expected.text !== value || expected.revision !== revision) {
        return { kind: 'refused' as const };
      }
      value = text;
      revision += 1;
      return { kind: 'immediate' as const, snapshot: snapshot() };
    },
    matches: (candidate: DraftSnapshot) =>
      candidate.text === value &&
      candidate.revision === revision &&
      candidate.conversationId === conversationId,
    subscribeInvalidation(listener: () => void) {
      invalidation.add(listener);
      return () => invalidation.delete(listener);
    },
    dispose() {},
  } as unknown as EditorSession;
  const transaction = new DraftTransaction(session);
  const canAccess = () => true;
  const taskBinding: EditorTaskBinding = {
    signal: new AbortController().signal,
    transaction,
    undo: new DraftUndo(session, transaction, canAccess),
    canAccess,
    capture: () => ({ snapshot: snapshot(), context }),
    dispose: noop,
  };
  return {
    binding: taskBinding,
    value: () => value,
    edit(text: string) {
      value = text;
      revision += 1;
    },
  };
}

type TerminalInput = TaskOutcome extends infer Outcome
  ? Outcome extends TaskOutcome
    ? Omit<Outcome, 'identity'>
    : never
  : never;

function channel(taskId = 'task-1') {
  const requests: EditorTaskRequest[] = [];
  let resolve: ((outcome: TaskOutcome | undefined) => void) | undefined;
  const channelValue: EditorTaskChannel = {
    signal: new AbortController().signal,
    taskId,
    request(request) {
      requests.push(request);
      return new Promise((outcome) => {
        resolve = outcome;
      });
    },
    dispose: noop,
  };
  return {
    channel: channelValue,
    requests,
    respond(outcome: TerminalInput) {
      resolve?.({ ...outcome, identity: { scope, taskId } } as TaskOutcome);
    },
  };
}

function startWith(
  task: EditorTask,
  binding: EditorTaskBinding,
  ch: ReturnType<typeof channel>,
  suggestion?: SuggestionContext,
) {
  return task.start(binding, ch.channel, noop, suggestion);
}

describe('reply suggestion editor tasks', () => {
  it('replaces directly, reports a rephraseable result and undoes only once', async () => {
    const h = harness('How should I reply?');
    const ch = channel();
    const task = new EditorTask();
    const pending = startWith(task, h.binding, ch, {});
    expect(ch.requests[0]).toMatchObject({
      operation: 'suggest-reply',
      draft: 'How should I reply?',
      request: 'How should I reply?',
      context,
    });
    expect(ch.requests[0]).not.toHaveProperty('previousSuggestion');

    ch.respond({ kind: 'complete', mode: 'suggestion-direct', text: 'Sure, Friday works.' });
    await expect(pending).resolves.toEqual({
      kind: 'suggestion-applied',
      request: 'How should I reply?',
      text: 'Sure, Friday works.',
      conversationId: 'visit-1',
      rephraseable: true,
    });
    expect(h.value()).toBe('Sure, Friday works.');
    await expect(task.undo()).resolves.toBe('applied');
    expect(h.value()).toBe('How should I reply?');
    await expect(task.undo()).resolves.toBe('refused');
  });

  it('keeps candidates out of the draft until one is chosen, then replaces and undoes once', async () => {
    const h = harness('Reply please');
    const ch = channel();
    const task = new EditorTask();
    const pending = startWith(task, h.binding, ch, {});
    ch.respond({
      kind: 'complete',
      mode: 'suggestion-candidates',
      suggestions: ['Option A', 'Option B', 'Option C'],
    });
    await expect(pending).resolves.toEqual({
      kind: 'suggestion-choices',
      original: 'Reply please',
      request: 'Reply please',
      suggestions: ['Option A', 'Option B', 'Option C'],
    });
    expect(h.value()).toBe('Reply please');

    await expect(task.chooseSuggestion(3)).resolves.toEqual({ kind: 'refused' });
    await expect(task.chooseSuggestion(-1)).resolves.toEqual({ kind: 'refused' });
    expect(h.value()).toBe('Reply please');

    await expect(task.chooseSuggestion(1)).resolves.toEqual({
      kind: 'suggestion-applied',
      request: 'Reply please',
      text: 'Option B',
      conversationId: 'visit-1',
      rephraseable: false,
    });
    expect(h.value()).toBe('Option B');
    await expect(task.chooseSuggestion(0)).resolves.toEqual({ kind: 'refused' });
    expect(h.value()).toBe('Option B');
    await expect(task.undo()).resolves.toBe('applied');
    expect(h.value()).toBe('Reply please');
    await expect(task.undo()).resolves.toBe('refused');
  });

  it('rephrases with the original request when the suggestion is unchanged in the same conversation', async () => {
    const h = harness('How should I reply?');
    const first = channel('task-1');
    const task = new EditorTask();
    const firstPending = startWith(task, h.binding, first, {});
    first.respond({
      kind: 'complete',
      mode: 'suggestion-direct',
      text: 'Sure, Friday works.',
    });
    await expect(firstPending).resolves.toMatchObject({ kind: 'suggestion-applied' });
    expect(h.value()).toBe('Sure, Friday works.');

    const second = channel('task-2');
    const pending = startWith(task, h.binding, second, {
      last: {
        request: 'How should I reply?',
        previous: 'Sure, Friday works.',
        conversationId: 'visit-1',
      },
    });
    expect(second.requests[0]).toMatchObject({
      request: 'How should I reply?',
      previousSuggestion: 'Sure, Friday works.',
      draft: 'Sure, Friday works.',
    });
    second.respond({
      kind: 'complete',
      mode: 'suggestion-direct',
      text: 'Yes — Friday is perfect for me.',
    });
    await expect(pending).resolves.toMatchObject({
      kind: 'suggestion-applied',
      request: 'How should I reply?',
      text: 'Yes — Friday is perfect for me.',
      rephraseable: true,
    });
    expect(h.value()).toBe('Yes — Friday is perfect for me.');
  });

  it('treats edited drafts or another conversation as brand-new requests', async () => {
    const h = harness('A new request');
    const ch = channel();
    const task = new EditorTask();
    const pending = startWith(task, h.binding, ch, {
      last: { request: 'Old request', previous: 'Old reply', conversationId: 'visit-1' },
    });
    expect(ch.requests[0]).toMatchObject({ request: 'A new request', draft: 'A new request' });
    expect(ch.requests[0]).not.toHaveProperty('previousSuggestion');
    ch.respond({ kind: 'cancelled', reason: 'user' });
    await expect(pending).resolves.toMatchObject({ kind: 'cancelled' });

    const otherVisit = harness('Old reply', 'visit-2');
    const otherChannel = channel('task-2');
    const otherTask = new EditorTask();
    const second = startWith(otherTask, otherVisit.binding, otherChannel, {
      last: { request: 'Old request', previous: 'Old reply', conversationId: 'visit-1' },
    });
    expect(otherChannel.requests[0]).toMatchObject({ request: 'Old reply' });
    expect(otherChannel.requests[0]).not.toHaveProperty('previousSuggestion');
    otherChannel.respond({ kind: 'failed', code: 'NO_CONTEXT' });
    await expect(second).resolves.toMatchObject({ kind: 'failed', code: 'NO_CONTEXT' });
  });

  it('refuses pending choices after a manual edit and never overwrites the new text', async () => {
    const h = harness('Reply please');
    const ch = channel();
    const task = new EditorTask();
    const pending = startWith(task, h.binding, ch, {});
    ch.respond({
      kind: 'complete',
      mode: 'suggestion-candidates',
      suggestions: ['A', 'B', 'C'],
    });
    await pending;
    h.edit('Typed by hand');
    await expect(task.chooseSuggestion(0)).resolves.toEqual({ kind: 'refused' });
    expect(h.value()).toBe('Typed by hand');
  });
});
