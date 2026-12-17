import { describe, expect, it } from 'vitest';
import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { SiteDraftInvocation } from '../../src/website-integration/reddit/composer-framework';
import { youtubeConfig } from '../../src/website-integration/youtube/config';
import { youtubeSite } from '../../src/website-integration/youtube/site';

function makeInvocation(overrides: Partial<SiteDraftInvocation> = {}): SiteDraftInvocation {
  const scope: ComposerScope = {
    tabId: 1,
    frameId: 0,
    documentId: 'youtube-fixture',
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

describe('youtube adapter', () => {
  it('exposes the required surface and draft entry points', () => {
    expect(typeof youtubeSite.surface).toBe('function');
    expect(typeof youtubeSite.draft).toBe('function');
  });

  it('fails closed without a real document view', () => {
    expect(youtubeSite.surface({} as Document)).toBeUndefined();
    expect(youtubeSite.draft(makeInvocation())).toBeUndefined();
  });

  it('refuses non-main-frame drafts', () => {
    const scope: ComposerScope = {
      tabId: 1,
      frameId: 1,
      documentId: 'youtube-fixture',
      composerId: 'comment-draft',
    };
    expect(youtubeSite.draft(makeInvocation({ scope }))).toBeUndefined();
  });

  it('refuses aborted, stale, or non-idle drafts', () => {
    const aborted = new AbortController();
    aborted.abort();
    expect(youtubeSite.draft(makeInvocation({ channelSignal: aborted.signal }))).toBeUndefined();
    expect(youtubeSite.draft(makeInvocation({ isCurrent: () => false }))).toBeUndefined();
    expect(youtubeSite.draft(makeInvocation({ idle: () => false }))).toBeUndefined();
  });

  it('keeps origins, selectors, and transcript rules configured', () => {
    expect(youtubeConfig.origins.every((origin) => origin.startsWith('https://'))).toBe(true);
    expect(youtubeConfig.composerSelectors.length).toBeGreaterThan(0);
    expect(youtubeConfig.transcriptSelectors.length).toBeGreaterThan(0);
    expect(youtubeConfig.messageSelectors.length).toBeGreaterThan(0);
    expect(youtubeConfig.origins).toContain('https://www.youtube.com');
  });
});
