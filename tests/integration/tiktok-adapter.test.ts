/**
 * TikTok adapter integration tests (FIXTURE-ONLY).
 *
 * Runs against the in-memory DOM stub in ./whatsapp-tiktok-facebook-dom-stub,
 * not the real site. No account, no browser automation, no real-site screenshot.
 * Selector assumptions still need verification against the live TikTok DOM once
 * an account is available.
 */
import { describe, expect, it } from 'vitest';

import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import { tiktokSite } from '../../src/website-integration/tiktok/site';
import type { TiktokSurface } from '../../src/website-integration/tiktok/surface';
import {
  buildDocument,
  el,
  polyfillMutationObserver,
  type StubElement,
} from './whatsapp-tiktok-facebook-dom-stub';

polyfillMutationObserver();

function requireValue<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('Required test value was undefined');
  return value;
}

const scope: ComposerScope = {
  tabId: 1,
  frameId: 0,
  documentId: 'tiktok-doc',
  composerId: 'tiktok-composer',
};

function commentItem(text: string): StubElement {
  const item = el('li', { 'data-e2e': 'comment-item', role: 'listitem' });
  item.textContent = text;
  return item;
}

function buildCommentFixture(
  url: string,
  options: { composerCount?: number; withTranscript?: boolean } = {},
) {
  const doc = buildDocument(url);
  const transcript = el('ol', { 'data-e2e': 'comment-list' }, [
    commentItem('First visible comment'),
    commentItem('Newest visible comment'),
  ]);
  const composerBar = el('div', {}, []);
  for (let index = 0; index < (options.composerCount ?? 1); index += 1) {
    const composer = el('div', {
      'data-e2e': 'comment-input',
      class: 'public-DraftEditor-content',
      role: 'textbox',
      contenteditable: 'true',
      'aria-label': 'Comment',
    });
    composer.textContent = 'Draft B 🙂';
    composerBar.append(composer);
  }
  const main = el('main', { 'data-e2e': 'video-detail' }, [
    ...(options.withTranscript === false ? [] : [transcript]),
    composerBar,
  ]);
  doc.root.append(main);
  const composer = composerBar.children[0];
  if (composer) doc.activeElement = composer;
  return { doc, composer };
}

function buildDmFixture(url: string) {
  const doc = buildDocument(url);
  const transcript = el('div', { 'data-e2e': 'message-list', role: 'log' });
  const composer = el('div', {
    'data-e2e': 'message-input',
    role: 'textbox',
    contenteditable: 'true',
    'aria-label': 'Message',
  });
  composer.textContent = 'DM draft 🙂';
  doc.root.append(el('main', {}, [transcript, composer]));
  doc.activeElement = composer;
  return { doc, composer };
}

function buildCaptionFixture(url: string) {
  const doc = buildDocument(url);
  const composer = el('textarea', {
    'data-e2e': 'post-caption',
    'aria-label': 'Description',
    placeholder: 'Add a description',
  });
  composer.value = 'Caption draft 🙂';
  doc.root.append(el('main', {}, [composer]));
  doc.activeElement = composer;
  return { doc, composer };
}

describe('tiktok adapter surface', () => {
  it('binds the comment composer and scopes the visible comment list', () => {
    const { doc, composer } = buildCommentFixture('https://www.tiktok.com/@user/video/1');
    const surface = tiktokSite.surface(doc as unknown as Document) as TiktokSurface | undefined;
    expect(surface).toBeDefined();
    expect(surface?.surface).toBe('comment');
    expect(surface?.editor).toBe(composer);
    expect(surface?.isCurrent()).toBe(true);
    const recent = Array.from(
      requireValue(requireValue(surface).transcript).querySelectorAll(
        '[data-e2e="comment-item"], li[role="listitem"]',
      ),
    );
    expect(recent.map((item) => item.textContent)).toEqual([
      'First visible comment',
      'Newest visible comment',
    ]);
    surface?.dispose();
  });

  it('classifies the in-site DM composer', () => {
    const { doc, composer } = buildDmFixture('https://www.tiktok.com/messages/conversation/9');
    const surface = tiktokSite.surface(doc as unknown as Document) as TiktokSurface | undefined;
    expect(surface?.surface).toBe('dm');
    expect(surface?.editor).toBe(composer);
    surface?.dispose();
  });

  it('binds the post-caption compose surface without a transcript', () => {
    const { doc, composer } = buildCaptionFixture('https://www.tiktok.com/upload');
    const surface = tiktokSite.surface(doc as unknown as Document) as TiktokSurface | undefined;
    expect(surface?.surface).toBe('caption');
    expect(surface?.transcript).toBeUndefined();
    expect(surface?.editor).toBe(composer);
    surface?.dispose();
  });

  it('fails closed on multiple composers, missing transcript and foreign origin', () => {
    const multi = buildCommentFixture('https://www.tiktok.com/@user/video/1', { composerCount: 2 });
    expect(tiktokSite.surface(multi.doc as unknown as Document)).toBeUndefined();

    const noTranscript = buildCommentFixture('https://www.tiktok.com/@user/video/1', {
      withTranscript: false,
    });
    expect(tiktokSite.surface(noTranscript.doc as unknown as Document)).toBeUndefined();

    const foreign = buildCommentFixture('https://www.tiktok.com.evil/');
    expect(tiktokSite.surface(foreign.doc as unknown as Document)).toBeUndefined();
  });
});

describe('tiktok adapter draft binding', () => {
  it('captures the comment draft and owned conversation, then refuses a second capture', () => {
    const { composer } = buildCommentFixture('https://www.tiktok.com/@user/video/1');
    const leases = new HostEditLeases();
    const controller = new AbortController();
    const binding = tiktokSite.draft({
      editor: requireValue(composer) as unknown as HTMLElement,
      scope,
      leases,
      channelSignal: controller.signal,
      messageLimit: 10,
      isCurrent: () => true,
      idle: () => true,
    });
    expect(binding).toBeDefined();
    const captured = requireValue(binding).capture();
    expect(captured?.snapshot.text).toBe('Draft B 🙂');
    expect(captured?.context.kind).toBe('available');
    expect(requireValue(binding).capture()).toBeUndefined();
    requireValue(binding).dispose();
  });

  it('captures the caption draft with omitted context', () => {
    const { composer } = buildCaptionFixture('https://www.tiktok.com/upload');
    const binding = tiktokSite.draft({
      editor: requireValue(composer) as unknown as HTMLElement,
      scope,
      leases: new HostEditLeases(),
      channelSignal: new AbortController().signal,
      messageLimit: 10,
      isCurrent: () => true,
      idle: () => true,
    });
    const captured = binding?.capture();
    expect(captured?.snapshot.text).toBe('Caption draft 🙂');
    expect(captured?.context.kind).toBe('omitted');
    binding?.dispose();
  });

  it('refuses an aborted channel and a non-current invocation', () => {
    const { composer } = buildCommentFixture('https://www.tiktok.com/@user/video/1');
    const controller = new AbortController();
    controller.abort();
    expect(
      tiktokSite.draft({
        editor: requireValue(composer) as unknown as HTMLElement,
        scope,
        leases: new HostEditLeases(),
        channelSignal: controller.signal,
        messageLimit: 10,
        isCurrent: () => true,
        idle: () => true,
      }),
    ).toBeUndefined();

    expect(
      tiktokSite.draft({
        editor: requireValue(composer) as unknown as HTMLElement,
        scope,
        leases: new HostEditLeases(),
        channelSignal: new AbortController().signal,
        messageLimit: 10,
        isCurrent: () => false,
        idle: () => true,
      }),
    ).toBeUndefined();
  });
});
