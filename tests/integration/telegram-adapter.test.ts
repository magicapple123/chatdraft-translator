import { describe, expect, it } from 'vitest';

import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { ConversationResolver } from '../../src/website-integration/context/conversation-contract';
import { telegramContext } from '../../src/website-integration/telegram/context';
import type { TelegramSurface } from '../../src/website-integration/telegram/surface';
import { telegramSite } from '../../src/website-integration/telegram/site';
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

function messageRow(text: string): StubElement {
  const row = el('div', { class: 'message' });
  row.textContent = text;
  return row;
}

interface FixtureOptions {
  readonly composerCount?: number;
  readonly includeSearch?: boolean;
  readonly outsideMessage?: boolean;
}

function buildTelegram(hash: string, options: FixtureOptions = {}) {
  const doc = buildDocument(`https://web.telegram.org/a/${hash}`);
  const messages = el('div', { class: 'messages-container' }, [
    messageRow('First visible'),
    messageRow('Second visible'),
    messageRow('Newest visible'),
  ]);
  const composerBar = el('div', {}, []);
  for (let index = 0; index < (options.composerCount ?? 1); index += 1) {
    const composer = el('div', {
      role: 'textbox',
      contenteditable: 'true',
      'aria-label': 'Message',
    });
    composer.textContent = 'Draft A 🙂';
    composerBar.append(composer);
  }
  if (options.includeSearch) {
    const search = el('div', {
      role: 'textbox',
      contenteditable: 'true',
      id: 'search-input',
      'aria-label': 'Search',
    });
    composerBar.append(search);
  }
  const main = el('main', {}, [messages, composerBar]);
  doc.root.append(main);
  if (options.outsideMessage)
    doc.root.append(el('aside', {}, [messageRow('Outside context sentinel')]));
  const composer = composerBar.children[0];
  if (composer) doc.activeElement = composer;
  return { doc, composer };
}

describe('telegram adapter surface', () => {
  it('binds a Web A supergroup composer and scopes the visible transcript', () => {
    const { doc, composer } = buildTelegram('#-1002213793309', { outsideMessage: true });
    const surface = requireValue(
      telegramSite.surface(doc as unknown as Document) as TelegramSurface | undefined,
    );
    expect(surface.kind).toBe('supergroup');
    expect(surface.peerId).toBe('-1002213793309');
    expect(surface.editor).toBe(composer);
    expect(surface.isCurrent()).toBe(true);

    const resolver: ConversationResolver = telegramContext(surface);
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
    expect(recent.map((message) => message.body.textContent)).toEqual([
      'First visible',
      'Second visible',
      'Newest visible',
    ]);
  });

  it('classifies Web K direct messages and Saved Messages', () => {
    const dm = buildTelegram('/k/#123456789');
    const dmSurface = requireValue(
      telegramSite.surface(dm.doc as unknown as Document) as TelegramSurface | undefined,
    );
    expect(dmSurface.kind).toBe('dm');
    expect(dmSurface.peerId).toBe('123456789');

    const saved = buildTelegram('/a/#777000');
    const savedSurface = requireValue(
      telegramSite.surface(saved.doc as unknown as Document) as TelegramSurface | undefined,
    );
    expect(savedSurface.kind).toBe('saved');
    expect(savedSurface.peerId).toBe('777000');
  });

  it('excludes the search box and keeps the single message composer', () => {
    const { doc } = buildTelegram('#-1002213793309', { includeSearch: true });
    const surface = requireValue(
      telegramSite.surface(doc as unknown as Document) as TelegramSurface | undefined,
    );
    expect(surface.editor.getAttribute('aria-label')).toBe('Message');
  });

  it('fails closed on multiple composers, missing transcript and foreign origin', () => {
    const multi = buildTelegram('#-1002213793309', { composerCount: 2 });
    expect(telegramSite.surface(multi.doc as unknown as Document)).toBeUndefined();

    const noTranscript = buildDocument('https://web.telegram.org/a/#-1002213793309');
    const bar = el('div', {}, [
      el('div', { role: 'textbox', contenteditable: 'true', 'aria-label': 'Message' }),
    ]);
    noTranscript.root.append(bar);
    expect(telegramSite.surface(noTranscript as unknown as Document)).toBeUndefined();

    const foreign = buildDocument('https://web.telegram.org.evil/a/#-1002213793309');
    expect(telegramSite.surface(foreign as unknown as Document)).toBeUndefined();
  });
});

describe('telegram adapter draft binding', () => {
  it('captures the draft and owned conversation, then refuses a second capture', () => {
    const { composer } = buildTelegram('#-1002213793309');
    const leases = new HostEditLeases();
    const controller = new AbortController();
    const binding = requireValue(
      telegramSite.draft({
        editor: requireValue(composer) as unknown as HTMLElement,
        scope,
        leases,
        channelSignal: controller.signal,
        messageLimit: 10,
        isCurrent: () => true,
        idle: () => true,
      }),
    );
    const captured = requireValue(binding.capture());
    expect(captured.snapshot.text).toBe('Draft A 🙂');
    expect(captured.context.kind).toBe('available');
    expect(binding.capture()).toBeUndefined();
    binding.dispose();
  });

  it('refuses a multi-line draft and an aborted channel', () => {
    const { composer } = buildTelegram('#-1002213793309');
    const editor = requireValue(composer);
    editor.textContent = 'line one\nline two';
    const leases = new HostEditLeases();
    const controller = new AbortController();
    const binding = telegramSite.draft({
      editor: editor as unknown as HTMLElement,
      scope,
      leases,
      channelSignal: controller.signal,
      messageLimit: 10,
      isCurrent: () => true,
      idle: () => true,
    });
    expect(binding?.capture()).toBeUndefined();
    binding?.dispose();

    controller.abort();
    const aborted = telegramSite.draft({
      editor: editor as unknown as HTMLElement,
      scope,
      leases: new HostEditLeases(),
      channelSignal: controller.signal,
      messageLimit: 10,
      isCurrent: () => true,
      idle: () => true,
    });
    expect(aborted).toBeUndefined();
  });
});
