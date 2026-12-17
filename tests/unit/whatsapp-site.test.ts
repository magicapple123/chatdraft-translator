/**
 * WhatsApp adapter unit tests (FIXTURE-ONLY).
 *
 * No account, no real-site visit, no browser automation. These tests exercise
 * route classification, selector configuration and the draft refusal gates
 * that do not require a live DOM. Surface discovery and draft capture/replace/
 * undo are covered by the synthetic fixture harness under
 * tests/fixtures/whatsapp-web/ pending real-site verification.
 */
import { describe, expect, it } from 'vitest';
import { matchDedicatedSiteUrl } from '../../src/dedicated-sites';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { SiteDraftInvocation } from '../../src/website-integration/sites/contract';
import { whatsappSite } from '../../src/website-integration/whatsapp/site';
import { composers, siteOrigin } from '../../src/website-integration/whatsapp/selectors';

function makeInvocation(
  overrides: Partial<{ frameId: number; current: boolean; idle: boolean; aborted: boolean }> = {},
): SiteDraftInvocation {
  const signal = new AbortController();
  if (overrides.aborted) signal.abort();
  return {
    editor: null as unknown as HTMLElement,
    scope: {
      tabId: 1,
      frameId: overrides.frameId ?? 0,
      documentId: 'whatsapp-fixture-doc',
      composerId: 'whatsapp-fixture-comp',
    },
    leases: new HostEditLeases(),
    channelSignal: signal.signal,
    messageLimit: 10,
    isCurrent: () => overrides.current ?? true,
    idle: () => overrides.idle ?? true,
  };
}

describe('whatsapp adapter routing', () => {
  it('maps the WhatsApp Web origin to the whatsapp site', () => {
    expect(matchDedicatedSiteUrl(`${siteOrigin}/`)).toBe('whatsapp');
    expect(matchDedicatedSiteUrl(`${siteOrigin}/thread/123456`)).toBe('whatsapp');
  });

  it('rejects other origins and embedded/fragment variants', () => {
    expect(matchDedicatedSiteUrl('https://example.com/')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://web.whatsapp.com.evil.com/')).toBeUndefined();
  });
});

describe('whatsapp adapter shape', () => {
  it('exposes surface and draft entry points', () => {
    expect(typeof whatsappSite.surface).toBe('function');
    expect(typeof whatsappSite.draft).toBe('function');
  });

  it('keeps the composer selector configuration valid', () => {
    expect(composers.length).toBeGreaterThan(0);
    for (const composer of composers) {
      expect(['contenteditable', 'textarea', 'input']).toContain(composer.kind);
      expect(composer.editor.trim()).not.toBe('');
      expect(composer.conversation.trim()).not.toBe('');
      expect(composer.transcript).toBeTruthy();
      expect(composer.semantic.length).toBeGreaterThan(0);
    }
  });
});

describe('whatsapp draft refusal gates', () => {
  it('refuses a non-zero frame', () => {
    expect(whatsappSite.draft(makeInvocation({ frameId: 1 }))).toBeUndefined();
  });

  it('refuses an aborted channel signal', () => {
    expect(whatsappSite.draft(makeInvocation({ aborted: true }))).toBeUndefined();
  });

  it('refuses a non-current invocation', () => {
    expect(whatsappSite.draft(makeInvocation({ current: false }))).toBeUndefined();
  });

  it('refuses a non-idle invocation', () => {
    expect(whatsappSite.draft(makeInvocation({ idle: false }))).toBeUndefined();
  });
});
