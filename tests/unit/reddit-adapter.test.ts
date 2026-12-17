import { describe, expect, it } from 'vitest';
import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { SiteDraftInvocation } from '../../src/website-integration/reddit/composer-framework';
import { redditConfig } from '../../src/website-integration/reddit/config';
import { redditSite } from '../../src/website-integration/reddit/site';

function makeInvocation(overrides: Partial<SiteDraftInvocation> = {}): SiteDraftInvocation {
  const scope: ComposerScope = {
    tabId: 1,
    frameId: 0,
    documentId: 'reddit-fixture',
    composerId: 'comment-draft',
  };
  return {
    editor: {} as HTMLElement,
    scope,
    leases: new HostEditLeases(),
    channelSignal: new AbortController().signal,
    messageLimit: 10,
    isCurrent: () => true,
    idle: () => true,
    ...overrides,
  };
}

describe('reddit adapter', () => {
  it('exposes the required surface and draft entry points', () => {
    expect(typeof redditSite.surface).toBe('function');
    expect(typeof redditSite.draft).toBe('function');
  });

  it('fails closed without a real document view', () => {
    expect(redditSite.surface({} as Document)).toBeUndefined();
    expect(redditSite.draft(makeInvocation())).toBeUndefined();
  });

  it('refuses non-main-frame drafts', () => {
    const scope: ComposerScope = {
      tabId: 1,
      frameId: 1,
      documentId: 'reddit-fixture',
      composerId: 'comment-draft',
    };
    expect(redditSite.draft(makeInvocation({ scope }))).toBeUndefined();
  });

  it('refuses aborted, stale, or non-idle drafts', () => {
    const aborted = new AbortController();
    aborted.abort();
    expect(redditSite.draft(makeInvocation({ channelSignal: aborted.signal }))).toBeUndefined();
    expect(redditSite.draft(makeInvocation({ isCurrent: () => false }))).toBeUndefined();
    expect(redditSite.draft(makeInvocation({ idle: () => false }))).toBeUndefined();
  });

  it('keeps origins, selectors, and transcript rules configured', () => {
    expect(redditConfig.origins.every((origin) => origin.startsWith('https://'))).toBe(true);
    expect(redditConfig.composerSelectors.length).toBeGreaterThan(0);
    expect(redditConfig.transcriptSelectors.length).toBeGreaterThan(0);
    expect(redditConfig.messageSelectors.length).toBeGreaterThan(0);
    expect(redditConfig.origins).toContain('https://www.reddit.com');
    expect(redditConfig.origins).toContain('https://chat.reddit.com');
  });
});
