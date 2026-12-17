import { describe, expect, it } from 'vitest';

import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { ConversationResolver } from '../../src/website-integration/context/conversation-contract';
import { xContext } from '../../src/website-integration/x/context';
import type { XSurface } from '../../src/website-integration/x/surface';
import { xSite } from '../../src/website-integration/x/site';
import {
  buildDocument,
  el,
  polyfillMutationObserver,
  type StubElement,
} from './telegram-x-dom-helper';

polyfillMutationObserver();

function requireValue<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('Required test value was undefined');
  return value;
}

const scope: ComposerScope = {
  tabId: 1,
  frameId: 0,
  documentId: 'doc-1',
  composerId: 'composer-1',
};

function entryRow(text: string): StubElement {
  const row = el('div', { 'data-testid': 'messageEntry' });
  row.textContent = text;
  return row;
}

function composer(ariaLabel: string): StubElement {
  const box = el('div', {
    role: 'textbox',
    contenteditable: 'true',
    'data-testid': 'tweetTextarea_0',
    'aria-label': ariaLabel,
  });
  box.textContent = 'Reply draft 🙂';
  return box;
}

describe('x adapter surface', () => {
  it('binds a direct-message composer and scopes the DM transcript', () => {
    const doc = buildDocument('https://x.com/i/chat/1651271798143193097-202708270915462828');
    const list = el('div', {}, [entryRow('First DM'), entryRow('Second DM')]);
    const box = composer('Message');
    doc.root.append(el('main', {}, [list, box]));
    doc.activeElement = box;

    const surface = requireValue(xSite.surface(doc as unknown as Document) as XSurface | undefined);
    expect(surface.mode).toBe('dm');
    expect(surface.editor).toBe(box);

    const resolver: ConversationResolver = xContext(surface);
    const recent = [
      ...resolver.recent(
        {
          visitId: surface.visitId,
          conversation: surface.conversation,
          transcript: surface.transcript,
        },
        10,
      ),
    ];
    expect(recent.map((message) => message.body.textContent)).toEqual(['First DM', 'Second DM']);
  });

  it('binds the reply dialog composer on compose/post with in_reply_to', () => {
    const doc = buildDocument('https://x.com/compose/post?in_reply_to=213357621354131801');
    const quoted = el('div', { role: 'article' });
    quoted.textContent = 'Quoted original tweet';
    const box = composer('Reply to @user');
    doc.root.append(el('div', { role: 'dialog' }, [quoted, box]));
    doc.activeElement = box;

    const surface = requireValue(xSite.surface(doc as unknown as Document) as XSurface | undefined);
    expect(surface.mode).toBe('reply');
    expect(surface.editor).toBe(box);
  });

  it('binds an inline reply composer on a status page', () => {
    const doc = buildDocument('https://x.com/user/status/213357621354131801');
    const original = el('div', { role: 'article' });
    original.textContent = 'Original tweet';
    const box = composer('Tweet your reply');
    const replyArticle = el('div', { role: 'article' }, [box]);
    doc.root.append(el('main', {}, [original, replyArticle]));
    doc.activeElement = box;

    const surface = requireValue(xSite.surface(doc as unknown as Document) as XSurface | undefined);
    expect(surface.mode).toBe('reply');
    expect(surface.editor).toBe(box);
  });

  it('rejects the standalone new-post composer and unqualified routes', () => {
    const home = buildDocument('https://x.com/home');
    const homeBox = composer("What's happening!");
    home.root.append(homeBox);
    expect(xSite.surface(home as unknown as Document)).toBeUndefined();

    const bareCompose = buildDocument('https://x.com/compose/post');
    const bareBox = composer("What's happening!");
    bareCompose.root.append(bareBox);
    expect(xSite.surface(bareCompose as unknown as Document)).toBeUndefined();

    const multi = buildDocument('https://x.com/i/chat/123');
    multi.root.append(el('main', {}, [composer('Message'), composer('Message')]));
    expect(xSite.surface(multi as unknown as Document)).toBeUndefined();
  });
});

describe('x adapter draft binding', () => {
  it('captures the reply draft and owns the conversation', () => {
    const doc = buildDocument('https://x.com/i/chat/1651271798143193097-202708270915462828');
    const list = el('div', {}, [entryRow('First DM')]);
    const box = composer('Message');
    doc.root.append(el('main', {}, [list, box]));
    doc.activeElement = box;

    const leases = new HostEditLeases();
    const controller = new AbortController();
    const binding = requireValue(
      xSite.draft({
        editor: box as unknown as HTMLElement,
        scope,
        leases,
        channelSignal: controller.signal,
        messageLimit: 10,
        isCurrent: () => true,
        idle: () => true,
      }),
    );
    const captured = requireValue(binding.capture());
    expect(captured.snapshot.text).toBe('Reply draft 🙂');
    expect(binding.capture()).toBeUndefined();
    binding.dispose();
  });
});
