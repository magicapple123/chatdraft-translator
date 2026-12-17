/**
 * Facebook/Messenger adapter integration tests (FIXTURE-ONLY).
 *
 * Runs against the in-memory DOM stub in ./whatsapp-tiktok-facebook-dom-stub,
 * not the real site. No account, no browser automation, no real-site screenshot.
 * The messenger.com companion origin and all selector assumptions still need
 * verification against the live Facebook/Messenger DOM once an account exists.
 */
import { describe, expect, it } from 'vitest';

import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import { facebookSite } from '../../src/website-integration/facebook/site';
import type { FacebookComposerSurface } from '../../src/website-integration/facebook/surface';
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
  documentId: 'facebook-doc',
  composerId: 'facebook-composer',
};

function feedArticle(text: string): StubElement {
  const article = el('article', { role: 'article' });
  article.textContent = text;
  return article;
}

function buildCommentFixture(
  url: string,
  options: { composerCount?: number; withTranscript?: boolean } = {},
) {
  const doc = buildDocument(url);
  const feed = el('div', { role: 'feed' }, [
    feedArticle('First visible post comment'),
    feedArticle('Newest visible comment'),
  ]);
  const composerBar = el('div', {}, []);
  for (let index = 0; index < (options.composerCount ?? 1); index += 1) {
    const composer = el('div', {
      role: 'textbox',
      contenteditable: 'true',
      'aria-label': 'Comment',
      'data-lexical-editor': 'true',
    });
    composer.textContent = 'FB draft 🙂';
    composerBar.append(composer);
  }
  const main = el('main', {}, [...(options.withTranscript === false ? [] : [feed]), composerBar]);
  doc.root.append(main);
  const composer = composerBar.children[0];
  if (composer) doc.activeElement = composer;
  return { doc, composer };
}

function buildMessengerFixture(url: string) {
  const doc = buildDocument(url);
  const transcript = el('div', { role: 'log', 'aria-label': 'Message list' });
  const composer = el('div', {
    role: 'textbox',
    contenteditable: 'true',
    'aria-label': 'Message',
    'data-lexical-editor': 'true',
  });
  composer.textContent = 'Messenger draft 🙂';
  doc.root.append(el('main', {}, [transcript, composer]));
  doc.activeElement = composer;
  return { doc, composer };
}

function buildPostFixture(url: string) {
  const doc = buildDocument(url);
  const composer = el('div', {
    role: 'textbox',
    contenteditable: 'true',
    'aria-label': "What's on your mind",
    'data-lexical-editor': 'true',
  });
  composer.textContent = 'Post draft 🙂';
  doc.root.append(el('main', {}, [composer]));
  doc.activeElement = composer;
  return { doc, composer };
}

function buildStoryFixture(url: string) {
  const doc = buildDocument(url);
  const viewer = el('div', { role: 'dialog', 'data-testid': 'story' });
  const transcript = el('div', { role: 'log', 'data-testid': 'story-reply' });
  const composer = el('div', {
    role: 'textbox',
    contenteditable: 'true',
    'aria-label': 'Reply',
  });
  composer.textContent = 'Story reply 🙂';
  viewer.append(transcript);
  viewer.append(composer);
  doc.root.append(viewer);
  doc.activeElement = composer;
  return { doc, composer };
}

describe('facebook adapter surface', () => {
  it('binds the comment composer and scopes the visible feed', () => {
    const { doc, composer } = buildCommentFixture('https://www.facebook.com/posts/123');
    const surface = facebookSite.surface(doc as unknown as Document) as
      FacebookComposerSurface | undefined;
    expect(surface).toBeDefined();
    expect(surface?.surface).toBe('comment');
    expect(surface?.editor).toBe(composer);
    expect(surface?.isCurrent()).toBe(true);
    const recent = Array.from(
      requireValue(requireValue(surface).transcript).querySelectorAll(
        '[role="article"], li[role="listitem"]',
      ),
    );
    expect(recent.map((item) => item.textContent)).toEqual([
      'First visible post comment',
      'Newest visible comment',
    ]);
    surface?.dispose();
  });

  it('classifies the Messenger DM composer on messenger.com', () => {
    const { doc, composer } = buildMessengerFixture('https://www.messenger.com/t/abc123');
    const surface = facebookSite.surface(doc as unknown as Document) as
      FacebookComposerSurface | undefined;
    expect(surface?.surface).toBe('messenger');
    expect(surface?.editor).toBe(composer);
    surface?.dispose();
  });

  it('binds the post composer and the Story reply composer without a feed transcript', () => {
    const post = buildPostFixture('https://www.facebook.com/');
    const postSurface = facebookSite.surface(post.doc as unknown as Document) as
      FacebookComposerSurface | undefined;
    expect(postSurface?.surface).toBe('post');
    expect(postSurface?.transcript).toBeUndefined();
    postSurface?.dispose();

    const story = buildStoryFixture('https://www.facebook.com/stories/123');
    const storySurface = facebookSite.surface(story.doc as unknown as Document) as
      FacebookComposerSurface | undefined;
    expect(storySurface?.surface).toBe('story');
    expect(storySurface?.editor).toBe(story.composer);
    storySurface?.dispose();
  });

  it('fails closed on multiple composers, missing transcript and foreign origin', () => {
    const multi = buildCommentFixture('https://www.facebook.com/posts/123', { composerCount: 2 });
    expect(facebookSite.surface(multi.doc as unknown as Document)).toBeUndefined();

    const noTranscript = buildCommentFixture('https://www.facebook.com/posts/123', {
      withTranscript: false,
    });
    expect(facebookSite.surface(noTranscript.doc as unknown as Document)).toBeUndefined();

    const foreign = buildCommentFixture('https://facebook.com/posts/123');
    expect(facebookSite.surface(foreign.doc as unknown as Document)).toBeUndefined();
  });
});

describe('facebook adapter draft binding', () => {
  it('captures the comment draft and owned conversation, then refuses a second capture', () => {
    const { composer } = buildCommentFixture('https://www.facebook.com/posts/123');
    const leases = new HostEditLeases();
    const controller = new AbortController();
    const binding = facebookSite.draft({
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
    expect(captured?.snapshot.text).toBe('FB draft 🙂');
    expect(captured?.context.kind).toBe('available');
    expect(requireValue(binding).capture()).toBeUndefined();
    requireValue(binding).dispose();
  });

  it('captures the post draft with omitted context', () => {
    const { composer } = buildPostFixture('https://www.facebook.com/');
    const binding = facebookSite.draft({
      editor: requireValue(composer) as unknown as HTMLElement,
      scope,
      leases: new HostEditLeases(),
      channelSignal: new AbortController().signal,
      messageLimit: 10,
      isCurrent: () => true,
      idle: () => true,
    });
    const captured = binding?.capture();
    expect(captured?.snapshot.text).toBe('Post draft 🙂');
    expect(captured?.context.kind).toBe('omitted');
    binding?.dispose();
  });

  it('refuses an aborted channel and a non-current invocation', () => {
    const { composer } = buildCommentFixture('https://www.facebook.com/posts/123');
    const controller = new AbortController();
    controller.abort();
    expect(
      facebookSite.draft({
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
      facebookSite.draft({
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
