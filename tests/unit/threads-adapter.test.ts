import { describe, expect, it } from 'vitest';
import type { ComposerScope } from '../../src/translation/task-contract';
import { HostEditLeases } from '../../src/website-integration/editor/host-edit';
import type { SiteDraftInvocation } from '../../src/website-integration/reddit/composer-framework';
import { threadsConfig } from '../../src/website-integration/threads/config';
import { threadsSite } from '../../src/website-integration/threads/site';

function makeInvocation(overrides: Partial<SiteDraftInvocation> = {}): SiteDraftInvocation {
  const scope: ComposerScope = {
    tabId: 1,
    frameId: 0,
    documentId: 'threads-fixture',
    composerId: 'reply-draft',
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

describe('threads adapter', () => {
  it('exposes the required surface and draft entry points', () => {
    expect(typeof threadsSite.surface).toBe('function');
    expect(typeof threadsSite.draft).toBe('function');
  });

  it('fails closed without a real document view', () => {
    expect(threadsSite.surface({} as Document)).toBeUndefined();
    expect(threadsSite.draft(makeInvocation())).toBeUndefined();
  });

  it('refuses non-main-frame drafts', () => {
    const scope: ComposerScope = {
      tabId: 1,
      frameId: 1,
      documentId: 'threads-fixture',
      composerId: 'reply-draft',
    };
    expect(threadsSite.draft(makeInvocation({ scope }))).toBeUndefined();
  });

  it('refuses aborted, stale, or non-idle drafts', () => {
    const aborted = new AbortController();
    aborted.abort();
    expect(threadsSite.draft(makeInvocation({ channelSignal: aborted.signal }))).toBeUndefined();
    expect(threadsSite.draft(makeInvocation({ isCurrent: () => false }))).toBeUndefined();
    expect(threadsSite.draft(makeInvocation({ idle: () => false }))).toBeUndefined();
  });

  it('keeps both approved Threads origins configured', () => {
    expect(threadsConfig.origins.every((origin) => origin.startsWith('https://'))).toBe(true);
    expect(threadsConfig.composerSelectors.length).toBeGreaterThan(0);
    expect(threadsConfig.transcriptSelectors.length).toBeGreaterThan(0);
    expect(threadsConfig.messageSelectors.length).toBeGreaterThan(0);
    expect(threadsConfig.origins).toContain('https://www.threads.net');
    expect(threadsConfig.origins).toContain('https://www.threads.com');
  });
});
