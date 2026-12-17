/**
 * Facebook/Messenger adapter unit tests (FIXTURE-ONLY).
 *
 * No account, no real-site visit, no browser automation. These tests exercise
 * route classification, selector configuration and the draft refusal gates that
 * do not require a live DOM. Surface discovery and draft capture/replace/undo
 * are covered by the synthetic fixture harness under tests/fixtures/facebook-web/
 * pending real-site verification.
 *
 * Route assumption (owner-approved extra host): www.facebook.com and
 * www.messenger.com both map to the facebook site; the shared registry already
 * carries the messenger.com origin.
 */
import { describe, expect, it } from 'vitest';
import { matchDedicatedSiteUrl } from '../../src/dedicated-sites';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { SiteDraftInvocation } from '../../src/website-integration/sites/contract';
import { facebookSite } from '../../src/website-integration/facebook/site';
import { composers, siteOrigins } from '../../src/website-integration/facebook/selectors';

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
      documentId: 'facebook-fixture-doc',
      composerId: 'facebook-fixture-comp',
    },
    leases: new HostEditLeases(),
    channelSignal: signal.signal,
    messageLimit: 10,
    isCurrent: () => overrides.current ?? true,
    idle: () => overrides.idle ?? true,
  };
}

describe('facebook adapter routing', () => {
  it('maps both approved origins to the facebook site', () => {
    expect(matchDedicatedSiteUrl(`${siteOrigins[0]}/`)).toBe('facebook');
    expect(matchDedicatedSiteUrl(`${siteOrigins[1]}/`)).toBe('facebook');
    expect(matchDedicatedSiteUrl(`${siteOrigins[1]}/t/abc123`)).toBe('facebook');
  });

  it('rejects non-www, other origins and embedded variants', () => {
    expect(matchDedicatedSiteUrl('https://facebook.com/')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://messenger.com/')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://www.facebook.com.evil.com/')).toBeUndefined();
  });
});

describe('facebook adapter shape', () => {
  it('exposes surface and draft entry points', () => {
    expect(typeof facebookSite.surface).toBe('function');
    expect(typeof facebookSite.draft).toBe('function');
  });

  it('keeps each composer selector configuration valid', () => {
    const surfaces = composers.map((composer) => composer.surface);
    expect(surfaces).toContain('comment');
    expect(surfaces).toContain('messenger');
    expect(surfaces).toContain('post');
    expect(surfaces).toContain('story');
    for (const composer of composers) {
      expect(['contenteditable', 'textarea', 'input']).toContain(composer.kind);
      expect(composer.editor.trim()).not.toBe('');
      expect(composer.conversation.trim()).not.toBe('');
      expect(composer.semantic.length).toBeGreaterThan(0);
    }
  });

  it('marks the post composer as compose-only (no transcript)', () => {
    const post = composers.find((composer) => composer.surface === 'post');
    expect(post).toBeDefined();
    expect(post?.transcript).toBeUndefined();
    for (const composer of composers) {
      if (composer.surface !== 'post') expect(composer.transcript).toBeTruthy();
    }
  });
});

describe('facebook draft refusal gates', () => {
  it('refuses a non-zero frame', () => {
    expect(facebookSite.draft(makeInvocation({ frameId: 1 }))).toBeUndefined();
  });

  it('refuses an aborted channel signal', () => {
    expect(facebookSite.draft(makeInvocation({ aborted: true }))).toBeUndefined();
  });

  it('refuses a non-current invocation', () => {
    expect(facebookSite.draft(makeInvocation({ current: false }))).toBeUndefined();
  });

  it('refuses a non-idle invocation', () => {
    expect(facebookSite.draft(makeInvocation({ idle: false }))).toBeUndefined();
  });
});
