/**
 * TikTok adapter unit tests (FIXTURE-ONLY).
 *
 * No account, no real-site visit, no browser automation. These tests exercise
 * route classification, selector configuration and the draft refusal gates that
 * do not require a live DOM. Surface discovery and draft capture/replace/undo
 * are covered by the synthetic fixture harness under tests/fixtures/tiktok-web/
 * pending real-site verification.
 */
import { describe, expect, it } from 'vitest';
import { matchDedicatedSiteUrl } from '../../src/dedicated-sites';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { SiteDraftInvocation } from '../../src/website-integration/sites/contract';
import { tiktokSite } from '../../src/website-integration/tiktok/site';
import { composers, siteOrigin } from '../../src/website-integration/tiktok/selectors';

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
      documentId: 'tiktok-fixture-doc',
      composerId: 'tiktok-fixture-comp',
    },
    leases: new HostEditLeases(),
    channelSignal: signal.signal,
    messageLimit: 10,
    isCurrent: () => overrides.current ?? true,
    idle: () => overrides.idle ?? true,
  };
}

describe('tiktok adapter routing', () => {
  it('maps the TikTok origin to the tiktok site, including DM paths', () => {
    expect(matchDedicatedSiteUrl(`${siteOrigin}/`)).toBe('tiktok');
    expect(matchDedicatedSiteUrl(`${siteOrigin}/messages/conversation/987`)).toBe('tiktok');
  });

  it('rejects other origins and embedded/fragment variants', () => {
    expect(matchDedicatedSiteUrl('https://example.com/')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://www.tiktok.com.evil.com/')).toBeUndefined();
  });
});

describe('tiktok adapter shape', () => {
  it('exposes surface and draft entry points', () => {
    expect(typeof tiktokSite.surface).toBe('function');
    expect(typeof tiktokSite.draft).toBe('function');
  });

  it('keeps each composer selector configuration valid', () => {
    const surfaces = composers.map((composer) => composer.surface);
    expect(surfaces).toContain('comment');
    expect(surfaces).toContain('dm');
    expect(surfaces).toContain('caption');
    for (const composer of composers) {
      expect(['contenteditable', 'textarea', 'input']).toContain(composer.kind);
      expect(composer.editor.trim()).not.toBe('');
      expect(composer.conversation.trim()).not.toBe('');
      expect(composer.semantic.length).toBeGreaterThan(0);
    }
  });

  it('marks the post-caption surface as compose-only (no transcript)', () => {
    const caption = composers.find((composer) => composer.surface === 'caption');
    expect(caption).toBeDefined();
    expect(caption?.transcript).toBeUndefined();
    for (const composer of composers) {
      if (composer.surface !== 'caption') expect(composer.transcript).toBeTruthy();
    }
  });
});

describe('tiktok draft refusal gates', () => {
  it('refuses a non-zero frame', () => {
    expect(tiktokSite.draft(makeInvocation({ frameId: 1 }))).toBeUndefined();
  });

  it('refuses an aborted channel signal', () => {
    expect(tiktokSite.draft(makeInvocation({ aborted: true }))).toBeUndefined();
  });

  it('refuses a non-current invocation', () => {
    expect(tiktokSite.draft(makeInvocation({ current: false }))).toBeUndefined();
  });

  it('refuses a non-idle invocation', () => {
    expect(tiktokSite.draft(makeInvocation({ idle: false }))).toBeUndefined();
  });
});
