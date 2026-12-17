/**
 * WhatsApp adapter integration tests (FIXTURE-ONLY).
 *
 * Runs against the in-memory DOM stub in ./whatsapp-tiktok-facebook-dom-stub,
 * not the real site. No account, no browser automation, no real-site screenshot.
 * Selector assumptions still need verification against the live WhatsApp Web DOM
 * once an account is available.
 */
import { describe, expect, it } from 'vitest';

import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import { whatsappSite } from '../../src/website-integration/whatsapp/site';
import type { WhatsappSurface } from '../../src/website-integration/whatsapp/surface';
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
  documentId: 'whatsapp-doc',
  composerId: 'whatsapp-composer',
};

function messageRow(text: string): StubElement {
  const row = el('div', { role: 'row', 'data-testid': 'msg-container' });
  row.textContent = text;
  return row;
}

interface FixtureOptions {
  readonly composerCount?: number;
  readonly withTranscript?: boolean;
}

function buildWhatsapp(url: string, options: FixtureOptions = {}) {
  const doc = buildDocument(url);
  const transcript = el(
    'div',
    {
      role: 'application',
      'data-testid': 'conversation-messages',
    },
    [messageRow('First visible message'), messageRow('Second visible message')],
  );
  const composerBar = el('div', {}, []);
  for (let index = 0; index < (options.composerCount ?? 1); index += 1) {
    const composer = el('div', {
      'data-testid': 'conversation-compose-box-input',
      role: 'textbox',
      contenteditable: 'true',
      'aria-label': 'Message input',
    });
    composer.textContent = 'Draft A 🙂';
    composerBar.append(composer);
  }
  const main = el('main', {}, [
    ...(options.withTranscript === false ? [] : [transcript]),
    composerBar,
  ]);
  doc.root.append(main);
  const composer = composerBar.children[0];
  if (composer) doc.activeElement = composer;
  return { doc, composer };
}

describe('whatsapp adapter surface', () => {
  it('binds the single chat composer and scopes the visible transcript', () => {
    const { doc, composer } = buildWhatsapp('https://web.whatsapp.com/thread/123');
    const surface = whatsappSite.surface(doc as unknown as Document) as WhatsappSurface | undefined;
    expect(surface).toBeDefined();
    expect(surface?.editor).toBe(composer);
    expect(surface?.isCurrent()).toBe(true);
    const recent = [
      ...whatsappContextMessages(requireValue(surface).transcript as unknown as StubElement),
    ];
    expect(recent).toEqual(['First visible message', 'Second visible message']);
    surface?.dispose();
  });

  it('fails closed when two composers are visible at once', () => {
    const { doc } = buildWhatsapp('https://web.whatsapp.com/', { composerCount: 2 });
    expect(whatsappSite.surface(doc as unknown as Document)).toBeUndefined();
  });

  it('fails closed without a transcript and on a foreign origin', () => {
    const noTranscript = buildWhatsapp('https://web.whatsapp.com/', { withTranscript: false });
    expect(whatsappSite.surface(noTranscript.doc as unknown as Document)).toBeUndefined();

    const foreign = buildWhatsapp('https://web.whatsapp.com.evil/thread/1');
    expect(whatsappSite.surface(foreign.doc as unknown as Document)).toBeUndefined();
  });
});

describe('whatsapp adapter draft binding', () => {
  it('captures the draft and owned conversation, then refuses a second capture', () => {
    const { composer } = buildWhatsapp('https://web.whatsapp.com/thread/123');
    const leases = new HostEditLeases();
    const controller = new AbortController();
    const binding = whatsappSite.draft({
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
    expect(captured?.snapshot.text).toBe('Draft A 🙂');
    expect(captured?.context.kind).toBe('available');
    expect(requireValue(binding).capture()).toBeUndefined();
    requireValue(binding).dispose();
  });

  it('refuses an aborted channel and a non-current invocation', () => {
    const { composer } = buildWhatsapp('https://web.whatsapp.com/');
    const controller = new AbortController();
    controller.abort();
    const aborted = whatsappSite.draft({
      editor: requireValue(composer) as unknown as HTMLElement,
      scope,
      leases: new HostEditLeases(),
      channelSignal: controller.signal,
      messageLimit: 10,
      isCurrent: () => true,
      idle: () => true,
    });
    expect(aborted).toBeUndefined();

    const notCurrent = whatsappSite.draft({
      editor: requireValue(composer) as unknown as HTMLElement,
      scope,
      leases: new HostEditLeases(),
      channelSignal: new AbortController().signal,
      messageLimit: 10,
      isCurrent: () => false,
      idle: () => true,
    });
    expect(notCurrent).toBeUndefined();
  });
});

function whatsappContextMessages(transcript: StubElement): string[] {
  return transcript
    .querySelectorAll('[data-testid="msg-container"], [role="row"]')
    .map((row) => row.textContent);
}
