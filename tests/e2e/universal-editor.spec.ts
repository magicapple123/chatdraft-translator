import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, test as base } from '@playwright/test';
import { build } from 'vite';

const test = base.extend({
  channel: async ({ channel }, use, testInfo) => {
    await use(
      process.env.CHATDRAFT_TEST_BRANDED === '1'
        ? testInfo.project.name === 'edge-mv3'
          ? 'msedge'
          : 'chrome'
        : channel,
    );
  },
});
const fixture = new URL('../fixtures/universal-editor/', import.meta.url);
let markup: string;
let script: string;

test.beforeAll(async () => {
  markup = await readFile(new URL('index.html', fixture), 'utf8');
  const entry = fileURLToPath(new URL('fixture.ts', fixture));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { write: false, lib: { entry, name: 'UniversalFixture', formats: ['iife'] } },
  });
  const bundle = Array.isArray(built) ? built[0] : built;
  const chunk = bundle && 'output' in bundle && bundle.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing universal editor fixture bundle');
  script = chunk.code;
});

test.beforeEach(async ({ page }) => {
  await page.route('https://editor.test/**', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: markup }),
  );
  await page.goto('https://editor.test/draft');
  await page.addScriptTag({ content: script });
});

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.universalFixture.submitCount())).toBe(0);
});

for (const [id, source, translated] of [
  ['plain', 'Original text 🙂', 'Texte traduit 👩🏽‍💻'],
  ['search', 'Original search', 'Nouvelle recherche'],
  ['notes', 'First line\n第二行', 'Texte\n第二行 👍\n'],
  ['plaintext', 'Original plaintext', 'Texte\n第二行 🙂\n'],
  ['email', 'user@example.test', 'utilisateur@exemple.test'],
  ['site', 'https://example.test/path', 'https://exemple.test/chemin'],
  ['phone', '+1 555 0100', '+33 1 23 45 67 89'],
] as const) {
  test(
    'captures one ordinary field and verifies replacement and Undo (' + id + ')',
    async ({ page }) => {
      await page.locator('#' + id).focus();
      const result = await page.evaluate(
        async ({ id, translated }) => {
          const fixture = window.universalFixture;
          fixture.setAccess({ enabled: true });
          const prepared = fixture.prepare(id);
          if (!prepared) throw new Error('Expected the eligible field');
          const { binding, capture, task, identity } = prepared;
          const initialReads = fixture.reads();
          const duplicate = binding.capture();
          const instant = { kind: 'complete', mode: 'instant-replace', contextCount: 0 } as const;
          const applied = await binding.transaction.commit(
            task,
            { ...instant, identity, text: translated },
            'instant',
          );
          if (applied.kind === 'applied') binding.undo.remember(applied.write);
          const restored = await binding.undo.run();
          const secondUndo = await binding.undo.run();
          binding.dispose();
          return {
            source: capture.snapshot.text,
            context: capture.context,
            initialReads,
            retried: duplicate !== undefined,
            written: applied.kind === 'applied' ? applied.write.applied.text : applied.kind,
            restored: restored.kind,
            secondUndo: secondUndo.kind,
            allReads: fixture.reads(),
          };
        },
        { id, translated },
      );
      expect(result.source).toBe(source);
      expect(result.context).toEqual({ kind: 'omitted' });
      expect(result.initialReads).toEqual(id === 'plaintext' ? {} : { [id]: 1 });
      expect(result.retried).toBe(false);
      expect(result.written).toBe(translated);
      expect(result.restored).toBe('applied');
      expect(result.secondUndo).toBe('refused');
      expect(Object.keys(result.allReads).filter((field) => field !== id)).toEqual([]);
      await expect(page.locator('#' + id)).toBeFocused();
      await expect(page.locator('#adjacent')).toHaveValue('Adjacent draft');
    },
  );
}

test('verifies a React-controlled input after Preview Confirm and a host rerender', async ({
  page,
}) => {
  await page.locator('#controlled').focus();
  const result = await page.evaluate(async () => {
    const fixture = window.universalFixture;
    fixture.setAccess({ enabled: true });
    const prepared = fixture.prepare('controlled');
    if (!prepared) throw new Error('Expected a controlled editor');
    const { binding, task, identity } = prepared;
    const instant = { kind: 'complete', mode: 'instant-replace', contextCount: 0 } as const;
    const rejected = await binding.transaction.commit(
      task,
      { ...instant, identity, text: 'Unexpected\nline' },
      'instant',
    );
    const outcome = {
      identity,
      kind: 'complete',
      mode: 'preview-before-replace',
      text: 'New controlled text',
      context: [],
    } as const;
    const early = await binding.transaction.commit(task, outcome, 'instant');
    const confirmed = await binding.transaction.commit(task, outcome, 'confirm');
    document.getElementById('rerender')?.click();
    return [rejected.kind, early.kind, confirmed.kind];
  });
  expect(result).toEqual(['refused', 'refused', 'applied']);
  await expect(page.locator('#controlled-state')).toHaveText('New controlled text');
  await expect(page.locator('#controlled')).toBeFocused();
  await page.keyboard.insertText('!');
  await expect(page.locator('#controlled-state')).toHaveText('New controlled text!');
});

test('rejects off, untrusted, ungranted, dedicated, composing and mismatched focus or scope before reading', async ({
  page,
}) => {
  await page.locator('#plain').focus();
  const result = await page.evaluate(() => {
    const fixture = window.universalFixture;
    const rejected = [fixture.prepare('plain')];
    fixture.setAccess({ enabled: true });
    rejected.push(fixture.prepare('plain', false), fixture.prepare('plain', true, false));
    rejected.push(fixture.prepare('adjacent'));
    fixture.setAccess({ granted: false });
    rejected.push(fixture.prepare('plain'));
    fixture.setAccess({ granted: true, dedicatedEligible: true });
    rejected.push(fixture.prepare('plain'));
    fixture.setAccess({ dedicatedEligible: false, frameId: 4 });
    rejected.push(fixture.prepare('plain'));
    fixture.setAccess({ frameId: 0, documentId: 'stale' });
    rejected.push(fixture.prepare('plain'));
    fixture.setAccess({ documentId: 'universal-fixture', tabId: 8 });
    rejected.push(fixture.prepare('plain'));
    fixture.setAccess({ tabId: 3, document: document.implementation.createHTMLDocument() });
    rejected.push(fixture.prepare('plain'));
    return {
      rejected: rejected.filter((attempt) => attempt === undefined).length,
      reads: fixture.reads(),
      subscriptions: fixture.subscriptionCount(),
    };
  });
  expect(result).toEqual({ rejected: 10, reads: {}, subscriptions: 0 });
});

test('screens private, sensitive and unsupported controls before any value read', async ({
  page,
}) => {
  const result = await page.evaluate(() => {
    const fixture = window.universalFixture;
    fixture.setAccess({ enabled: true });
    const rejected = [
      'masked',
      'account-field',
      'contact',
      'auth-code',
      'card',
      'recovery',
      'chinese-label',
      'css-masked',
      'readonly',
      'disabled',
      'hidden',
      'inert',
      'unknown-type',
      'rich',
      'private',
    ].map((id) => {
      const field = document.getElementById(id);
      if (!field) throw new Error('Missing negative fixture');
      field.focus();
      return fixture.prepare(id) === undefined;
    });
    return { rejected, reads: fixture.reads() };
  });
  expect(result.rejected).toEqual(Array.from({ length: 15 }, () => true));
  expect(result.reads).toEqual({});
});

test('refuses an ordinary field in a protected route before reading', async ({ page }) => {
  await page.goto('https://editor.test/account/checkout');
  await page.addScriptTag({ content: script });
  await page.locator('#plain').focus();
  const result = await page.evaluate(() => {
    const fixture = window.universalFixture;
    fixture.setAccess({ enabled: true });
    return { blocked: fixture.prepare('plain') === undefined, reads: fixture.reads() };
  });
  expect(result).toEqual({ blocked: true, reads: {} });
});

for (const loss of ['mode', 'grant', 'document', 'navigation'] as const) {
  test('invalidates pending results and Undo permanently after ' + loss, async ({ page }) => {
    await page.locator('#plain').focus();
    const result = await page.evaluate(async (reason) => {
      const fixture = window.universalFixture;
      fixture.setAccess({ enabled: true });
      const completed = fixture.prepare('plain');
      if (!completed) throw new Error('Expected a first authorized editor');
      const instant = { kind: 'complete', mode: 'instant-replace', contextCount: 0 } as const;
      const outcome = { ...instant, text: 'Previously translated' } as const;
      const done = await completed.binding.transaction.commit(
        completed.task,
        { ...outcome, identity: completed.identity },
        'instant',
      );
      if (done.kind !== 'applied') throw new Error('Expected a verified edit');
      completed.binding.undo.remember(done.write);
      const pending = fixture.prepare('plain');
      if (!pending) throw new Error('Expected a second authorization');
      if (reason === 'mode') fixture.setAccess({ enabled: false });
      if (reason === 'grant') fixture.setAccess({ granted: false });
      if (reason === 'document') fixture.setAccess({ documentId: 'different-document' });
      if (reason === 'navigation') {
        history.replaceState(null, '', '/different-page');
        fixture.setAccess({});
      }
      fixture.setAccess({ enabled: true, granted: true, documentId: 'universal-fixture' });
      const late = await pending.binding.transaction.commit(
        pending.task,
        { ...outcome, text: 'Late text', identity: pending.identity },
        'instant',
      );
      return {
        late: late.kind,
        undo: (await completed.binding.undo.run()).kind,
        invalidated: completed.binding.signal.aborted && pending.binding.signal.aborted,
        subscriptions: fixture.subscriptionCount(),
      };
    }, loss);
    expect(result).toEqual({
      late: 'refused',
      undo: 'refused',
      invalidated: true,
      subscriptions: 0,
    });
    await expect(page.locator('#plain')).toHaveValue('Previously translated');
  });
}

test('rejects cancellation and screens newly sensitive metadata again before reading', async ({
  page,
}) => {
  await page.locator('#plain').focus();
  const result = await page.evaluate(async () => {
    const fixture = window.universalFixture;
    fixture.setAccess({ enabled: true });
    const prepared = fixture.prepare('plain');
    if (!prepared) throw new Error('Expected an authorized editor');
    const { binding, task, identity } = prepared;
    const instant = { kind: 'complete', mode: 'instant-replace', contextCount: 0 } as const;
    fixture.resetReads();
    const cancelled = await binding.transaction.commit(
      task,
      { identity, kind: 'cancelled', reason: 'user' },
      'instant',
    );
    document.getElementById('plain')?.setAttribute('autocomplete', 'one-time-code');
    const blocked = await binding.transaction.commit(
      task,
      { ...instant, identity, text: 'Blocked' },
      'instant',
    );
    return { cancelled: cancelled.kind, blocked: blocked.kind, reads: fixture.reads() };
  });
  expect(result).toEqual({ cancelled: 'refused', blocked: 'refused', reads: { plain: 0 } });
  await expect(page.locator('#plain')).toHaveValue('Original text 🙂');
});
