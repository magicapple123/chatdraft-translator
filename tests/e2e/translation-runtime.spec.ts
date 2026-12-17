import { expect, type Page, type Worker } from '@playwright/test';

import type { DocumentInvitation } from '../../src/runtime/translation-document';
import type { FixtureAction } from '../fixtures/translation-runtime/worker';
import { test } from '../fixtures/translation-runtime/harness';

type Target = Awaited<ReturnType<typeof fixtureTranslationWorker.target>>;
type EditorId = 'first' | 'second';

async function issue(
  worker: Worker,
  page: Page,
  editorId: EditorId = 'first',
  path: DocumentInvitation['path'] = 'universal',
) {
  return worker.evaluate(
    async ({ url, editorId, path }) => {
      const target = await fixtureTranslationWorker.target(url);
      return { target, invitation: fixtureTranslationWorker.ticket(target, editorId, path) };
    },
    { url: page.url(), editorId, path },
  );
}

function deliver(worker: Worker, target: Target, action: FixtureAction) {
  return worker.evaluate(({ target, action }) => fixtureTranslationWorker.deliver(target, action), {
    target,
    action,
  });
}

async function start(
  worker: Worker,
  page: Page,
  editorId: EditorId = 'first',
  path: DocumentInvitation['path'] = 'universal',
) {
  await page.locator('#' + editorId).focus();
  const ticket = await issue(worker, page, editorId, path);
  await deliver(worker, ticket.target, { kind: 'launch', invitation: ticket.invitation });
  return ticket;
}

test.beforeEach(async ({ page, runtime }, info) => {
  await page.goto(runtime.pageOrigin + '/draft');
  const version = page.context().browser()?.version();
  if (version) info.annotations.push({ type: 'browser version', description: version });
});

test.afterEach(async ({ page }) => {
  await expect(page.locator('body')).toHaveAttribute('data-submissions', '0');
});

test('streams through the worker and applies only a complete result with one-use Undo', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  const editor = page.locator('#first');
  const { target } = await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(1);
  const [request] = runtime.requests;
  expect(request).toMatchObject({ draft: 'Draft A 🙂', context: [], authorized: true });
  request?.chunk('明天');
  await expect(editor).toHaveAttribute('data-progress', 'received');
  await expect(editor).toHaveValue('Draft A 🙂');
  request?.finish('见。');
  await expect(editor).toHaveAttribute('data-status', 'applied');
  await expect(editor).toHaveValue('明天见。');
  await expect(editor).toBeFocused();
  await expect(page.locator('#second')).toHaveValue('Draft B');
  await deliver(worker, target, { kind: 'check-storage' });
  await expect(page.locator('body')).toHaveAttribute('data-storage', 'blocked');
  expect(await page.evaluate(() => typeof globalThis.translationFixtureContent)).toBe('undefined');
  await deliver(worker, target, { kind: 'undo', editorId: 'first' });
  await expect(editor).toHaveAttribute('data-undo', 'applied');
  await expect(editor).toHaveValue('Draft A 🙂');
  await deliver(worker, target, { kind: 'undo', editorId: 'first' });
  await expect(editor).toHaveAttribute('data-undo', 'refused');
});

test('routes only the verified quoted context and waits for Preview confirmation', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  await worker.evaluate(() => fixtureTranslationWorker.change({ mode: 'preview-before-replace' }));
  const { target } = await start(worker, page, 'first', 'dedicated');
  await expect.poll(() => runtime.requests.length).toBe(1);
  const [request] = runtime.requests;
  expect(request?.context).toEqual([
    { role: 'other', text: 'Synthetic conversation message', quoted: true },
  ]);
  request?.finish('预览');
  const editor = page.locator('#first');
  await expect(editor).toHaveAttribute('data-status', 'preview');
  await expect(editor).toHaveAttribute('data-context-count', '1');
  await expect(editor).toHaveValue('Draft A 🙂');
  await deliver(worker, target, { kind: 'confirm', editorId: 'first' });
  await expect(editor).toHaveAttribute('data-status', 'applied');
  await expect(editor).toHaveValue('预览');
});

test('refuses cross-frame, stale-document and replayed invitations before egress', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  await page.goto(runtime.pageOrigin + '/framed');
  const { target, invitation } = await issue(worker, page);
  const otherFrame = await worker.evaluate(
    async ({ url, child }) => fixtureTranslationWorker.target(url, child),
    {
      url: page.url(),
      child: runtime.pageOrigin + '/frame',
    },
  );
  expect(otherFrame.frameId).not.toBe(target.frameId);
  const probe: FixtureAction = { kind: 'probe', invocationId: invitation.invocationId };
  await deliver(worker, otherFrame, probe);
  await expect(page.frameLocator('iframe').locator('body')).toHaveAttribute(
    'data-probe',
    'TRANSLATION_UNAUTHORIZED',
  );
  await page.locator('#first').focus();
  await deliver(worker, target, { kind: 'launch', invitation });
  await expect.poll(() => runtime.requests.length).toBe(1);
  runtime.requests[0]?.finish('已翻译');
  await expect(page.locator('#first')).toHaveAttribute('data-status', 'applied');
  await deliver(worker, target, probe);
  await expect(page.locator('body')).toHaveAttribute('data-probe', 'TRANSLATION_UNAUTHORIZED');

  const unused = await issue(worker, page);
  await page.reload();
  const fresh = await issue(worker, page, 'second');
  expect(fresh.target.documentId).not.toBe(unused.target.documentId);
  await deliver(worker, fresh.target, {
    kind: 'probe',
    invocationId: unused.invitation.invocationId,
  });
  await expect(page.locator('body')).toHaveAttribute('data-probe', 'TRANSLATION_UNAUTHORIZED');
  expect(runtime.requestCount()).toBe(1);
});

for (const malformed of ['generic-context', 'oversized-draft', 'wrong-task-id'] as const) {
  test('refuses an invalid message (' + malformed + ')', async ({ page, runtime }) => {
    const worker = await runtime.worker();
    const { target, invitation } = await issue(worker, page);
    const message = {
      version: 3,
      kind: 'translation.start',
      path: 'universal',
      operation: 'translate',
      taskId: malformed === 'wrong-task-id' ? invitation.invocationId : invitation.taskId,
      context: { kind: malformed === 'generic-context' ? 'available' : 'omitted' },
      draft: malformed === 'oversized-draft' ? 'a'.repeat(16_385) : 'Synthetic',
    };
    if (malformed === 'generic-context') Object.assign(message.context, { messages: [] });
    await deliver(worker, target, {
      kind: 'probe',
      invocationId: invitation.invocationId,
      start: message,
    });
    await expect(page.locator('body')).toHaveAttribute('data-probe', 'TRANSLATION_INVALID_MESSAGE');
    expect(runtime.requestCount()).toBe(0);
    await expect(page.locator('#first')).toHaveValue('Draft A 🙂');
  });
}

test('fails closed before request on mode, source, Provider or disclosure and starts after recovery', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  const editor = page.locator('#first');
  for (const gate of ['enabled', 'site', 'provider', 'disclosed'] as const) {
    await worker.evaluate((gate) => fixtureTranslationWorker.change({ [gate]: false }), gate);
    await start(worker, page);
    await expect(editor).toHaveAttribute('data-status', 'TRANSLATION_UNAUTHORIZED');
    await expect(editor).toHaveValue('Draft A 🙂');
    expect(runtime.requestCount()).toBe(0);
    await worker.evaluate((gate) => fixtureTranslationWorker.change({ [gate]: true }), gate);
  }
  await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(1);
  runtime.requests[0]?.finish('获准');
  await expect(editor).toHaveValue('获准');
});

test('supersedes the first composer without disturbing a second in-flight composer', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(1);
  await start(worker, page, 'second');
  await expect.poll(() => runtime.requests.length).toBe(2);
  const first = page.locator('#first');
  await first.fill('New draft');
  await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(3);
  await expect.poll(() => runtime.requests[0]?.aborted).toBe(true);
  expect(runtime.requests[1]).toMatchObject({ draft: 'Draft B', aborted: false });
  expect(runtime.requests[2]?.draft).toBe('New draft');
  runtime.requests[2]?.finish('新译文');
  await expect(first).toHaveValue('新译文');
  const second = page.locator('#second');
  await second.focus();
  runtime.requests[1]?.finish('第二条');
  await expect(second).toHaveValue('第二条');
  await expect(first).toHaveValue('新译文');
});

test('rejects truncation and a result arriving after user typing', async ({ page, runtime }) => {
  const worker = await runtime.worker();
  const editor = page.locator('#first');
  await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(1);
  runtime.requests[0]?.finish('Incomplete', true);
  await expect(editor).toHaveAttribute('data-status', 'PROVIDER_STREAM_INTERRUPTED');
  await expect(editor).toHaveValue('Draft A 🙂');
  await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(2);
  await editor.fill('User edit');
  runtime.requests[1]?.finish('Stale result');
  await expect(editor).toHaveAttribute('data-status', 'refused');
  await expect(editor).toHaveValue('User edit');
});

test('cancellation or loss of mode or grant preserves the draft and closes the network response', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  const editor = page.locator('#first');
  const { target } = await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(1);
  await deliver(worker, target, { kind: 'cancel', editorId: 'first' });
  await expect(editor).toHaveAttribute('data-status', 'cancelled');
  await expect.poll(() => runtime.requests[0]?.aborted).toBe(true);
  for (const [index, gate] of ['enabled', 'site'].entries()) {
    await start(worker, page);
    await expect.poll(() => runtime.requests.length).toBe(index + 2);
    await worker.evaluate((gate) => fixtureTranslationWorker.change({ [gate]: false }), gate);
    await expect(editor).toHaveAttribute('data-status', 'disconnected');
    await expect.poll(() => runtime.requests[index + 1]?.aborted).toBe(true);
    await expect(editor).toHaveValue('Draft A 🙂');
    await worker.evaluate((gate) => fixtureTranslationWorker.change({ [gate]: true }), gate);
  }
});

test('a forced worker loss drops pending work and Undo and requires a fresh invocation', async ({
  page,
  runtime,
}) => {
  const worker = await runtime.worker();
  const originalBoot = await worker.evaluate(() => fixtureTranslationWorker.bootId);
  const first = page.locator('#first');
  await start(worker, page);
  await expect.poll(() => runtime.requests.length).toBe(1);
  runtime.requests[0]?.finish('已完成');
  await expect(first).toHaveAttribute('data-status', 'applied');
  const old = await start(worker, page, 'second');
  await expect.poll(() => runtime.requests.length).toBe(2);
  runtime.requests[1]?.chunk('Partial');
  const second = page.locator('#second');
  await expect(second).toHaveAttribute('data-progress', 'received');
  await runtime.stopWorker();
  await expect(second).toHaveAttribute('data-status', 'disconnected');
  await expect(second).toHaveValue('Draft B');
  await expect.poll(() => runtime.requests[1]?.aborted).toBe(true);
  const restarted = await runtime.worker();
  expect(await restarted.evaluate(() => fixtureTranslationWorker.bootId)).not.toBe(originalBoot);
  await first.focus();
  await deliver(restarted, old.target, { kind: 'undo', editorId: 'first' });
  await expect(first).toHaveAttribute('data-undo', 'refused');
  await expect(first).toHaveValue('已完成');
  await deliver(restarted, old.target, {
    kind: 'probe',
    invocationId: old.invitation.invocationId,
  });
  await expect(page.locator('body')).toHaveAttribute('data-probe', 'TRANSLATION_UNAUTHORIZED');
  await start(restarted, page, 'second');
  await expect.poll(() => runtime.requests.length).toBe(3);
  runtime.requests[2]?.finish('重试成功');
  await expect(second).toHaveValue('重试成功');
});
