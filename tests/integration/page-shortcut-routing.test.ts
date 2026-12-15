import { describe, expect, it, vi } from 'vitest';
import type { Browser } from 'wxt/browser';

import { createUniversalShortcutRouter } from '../../src/runtime/universal-shortcut-router';
import type { TranslationPortSender, UniversalScope } from '../../src/runtime/translation-wire';

const extensionId = 'synthetic-extension';
const scope: UniversalScope = {
  leaseId: 'dd349d14-61e4-4b0a-b706-984ca6411932',
  tabId: 4,
  documentId: 'document-current',
  url: 'https://example.test/chat',
};
const sender: TranslationPortSender = {
  id: extensionId,
  tab: { id: scope.tabId },
  frameId: 0,
  documentId: scope.documentId,
  documentLifecycle: 'active',
  url: scope.url,
};
const activeTab = { active: true, url: scope.url } as Browser.tabs.Tab;

function makeRouter(
  overrides: {
    activeScope?: () => UniversalScope | undefined;
    getTab?: () => Promise<Browser.tabs.Tab | undefined>;
  } = {},
) {
  const translate = vi.fn();
  const undo = vi.fn();
  const reply = vi.fn();
  const activeScope = overrides.activeScope ?? (() => scope);
  const getTab = vi.fn(overrides.getTab ?? (() => Promise.resolve(activeTab)));
  const router = createUniversalShortcutRouter({
    extensionId,
    activeScope: () => activeScope(),
    getTab: () => getTab(),
    translate,
    undo,
  });
  return { getTab, reply, router, translate, undo };
}

describe('active-document shortcut routing', () => {
  it('dispatches Translate only for the exact current top-level document', async () => {
    const route = makeRouter();
    route.router({ kind: 'universal.shortcut', scope, action: 'translate' }, sender, route.reply);

    expect(route.reply).toHaveBeenCalledExactlyOnceWith(true);
    await vi.waitFor(() => expect(route.translate).toHaveBeenCalledExactlyOnceWith(activeTab));
    expect(route.undo).not.toHaveBeenCalled();
  });

  it.each([
    { ...sender, frameId: 2 },
    { ...sender, documentId: 'old-document' },
    { ...sender, url: 'https://example.test/other' },
    { ...sender, documentLifecycle: 'prerender' },
    { ...sender, id: 'other-extension' },
  ])('refuses an untrusted or stale sender before reading the active tab', (invalidSender) => {
    const route = makeRouter();
    route.router(
      { kind: 'universal.shortcut', scope, action: 'translate' },
      invalidSender,
      route.reply,
    );

    expect(route.reply).toHaveBeenCalledExactlyOnceWith(false);
    expect(route.getTab).not.toHaveBeenCalled();
    expect(route.translate).not.toHaveBeenCalled();
    expect(route.undo).not.toHaveBeenCalled();
  });

  it('ignores a lease replaced while the browser resolves the current tab', async () => {
    const tab = Promise.withResolvers<Browser.tabs.Tab | undefined>();
    let active: UniversalScope | undefined = scope;
    const route = makeRouter({ activeScope: () => active, getTab: () => tab.promise });
    route.router({ kind: 'universal.shortcut', scope, action: 'translate' }, sender, route.reply);
    active = { ...scope, leaseId: '785eac14-342c-4f57-9f0b-70de331e84a7' };
    tab.resolve(activeTab);

    await vi.waitFor(() => expect(route.reply).toHaveBeenCalledOnce());
    await Promise.resolve();
    expect(route.translate).not.toHaveBeenCalled();
  });

  it.each([
    { active: false, url: scope.url },
    { active: true, url: 'https://example.test/other' },
  ])('does not dispatch against an inactive or navigated tab', async (tabState) => {
    const route = makeRouter({ getTab: () => Promise.resolve(tabState as Browser.tabs.Tab) });
    route.router({ kind: 'universal.shortcut', scope, action: 'undo' }, sender, route.reply);
    await vi.waitFor(() => expect(route.reply).toHaveBeenCalledOnce());
    await Promise.resolve();
    expect(route.undo).not.toHaveBeenCalled();
  });

  it('routes Undo only after verifying the focused tab and current lease', async () => {
    const route = makeRouter();
    route.router({ kind: 'universal.shortcut', scope, action: 'undo' }, sender, route.reply);
    await vi.waitFor(() => expect(route.undo).toHaveBeenCalledExactlyOnceWith(scope));
    expect(route.translate).not.toHaveBeenCalled();
  });
});
