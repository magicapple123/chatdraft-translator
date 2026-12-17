import { describe, expect, it, vi } from 'vitest';

import { readUniversalConfiguration } from '../../src/runtime/universal-configuration';
import { createTrustedStorage } from '../../src/runtime/trusted-storage';
import { SettingsStore } from '../../src/settings/settings-store';
import { defaultTranslationPreferences } from '../../src/settings/translation-preferences';
import {
  fakePort,
  freshPreferences,
  get,
  pages,
  ready,
  result,
  setupWorker,
  update,
} from './settings-test-helpers';

function memoryArea(initial: Record<string, unknown> = {}) {
  let stored: Record<string, unknown> = structuredClone(initial);
  return {
    area: {
      setAccessLevel: vi.fn(async () => undefined),
      get: vi.fn(async () => structuredClone(stored)),
      set: vi.fn(async (items: Record<string, unknown>) => {
        stored = structuredClone(items);
      }),
    },
    stored: () => stored,
  };
}

describe('reply suggestion settings', () => {
  it('defaults to off with candidate presentation for new installs', () => {
    expect(defaultTranslationPreferences.replySuggestionsEnabled).toBe(false);
    expect(defaultTranslationPreferences.replySuggestionMode).toBe('choose-candidates');
  });

  it('saves both reply fields in Options and projects them to connected pages', async () => {
    const { area, connect } = setupWorker();
    const options = fakePort();
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl });
    connect(options);
    connect(popup);

    options.receive({
      ...update,
      requestId: 'reply-on',
      patch: { replySuggestionsEnabled: true, replySuggestionMode: 'direct-replace' },
    });
    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenLastCalledWith(
        result('reply-on', {
          ...ready(1, 'en'),
          translation: {
            preferences: {
              ...freshPreferences,
              replySuggestionsEnabled: true,
              replySuggestionMode: 'direct-replace',
            },
            providers: [],
            defaultProviderId: null,
          },
        }),
      ),
    );
    expect(area.set).toHaveBeenCalledTimes(1);
    expect(popup.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'settings.changed' }),
    );

    options.receive({
      ...update,
      requestId: 'stale',
      expectedRevision: 0,
      patch: { replySuggestionMode: 'choose-candidates' },
    });
    await vi.waitFor(() =>
      expect(options.postMessage).toHaveBeenLastCalledWith(
        expect.objectContaining({ kind: 'settings.result', requestId: 'stale' }),
      ),
    );
    expect(area.set).toHaveBeenCalledTimes(1);
  });

  it('migrates a stored v10 record and persists v11 after the next write', async () => {
    const v10 = {
      schemaVersion: 10,
      revision: 3,
      preferences: {
        uiLocale: 'en',
        universalMode: false,
        discordEnabled: true,
        instagramEnabled: false,
        targetLanguage: 'zh-Hans',
        mode: 'instant-replace',
        styleId: 'natural',
        customStyles: [],
        contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
        selectionTranslation: false,
        experimentalContextEnabled: true,
      },
      providers: [],
      defaultProviderId: null,
      providerDisclosures: {},
    };
    const memory = memoryArea({ 'chatdraft.settings': v10 });
    const store = new SettingsStore(createTrustedStorage(memory.area));
    const loaded = await store.read();
    expect(loaded.state).toBe('ready');
    if (loaded.state !== 'ready') throw new Error('Expected migrated settings');
    expect(loaded.record.schemaVersion).toBe(11);
    expect(loaded.record.preferences).toMatchObject({
      experimentalContextEnabled: true,
      replySuggestionsEnabled: false,
      replySuggestionMode: 'choose-candidates',
    });
    const saved = await store.updatePreferences({ replySuggestionsEnabled: true }, 3);
    expect(saved.state).toBe('ready');
    if (saved.state === 'ready') {
      expect(saved.record.revision).toBe(4);
      expect(saved.record.preferences).toMatchObject({
        replySuggestionsEnabled: true,
        replySuggestionMode: 'choose-candidates',
      });
    }
    const persisted = memory.stored()['chatdraft.settings'] as {
      schemaVersion: number;
      preferences: { replySuggestionsEnabled: boolean; replySuggestionMode: string };
    };
    expect(persisted.schemaVersion).toBe(11);
    expect(persisted.preferences).toMatchObject({
      replySuggestionsEnabled: true,
      replySuggestionMode: 'choose-candidates',
    });
  });

  it('includes reply suggestion settings in the universal lease signature', () => {
    const memory = memoryArea();
    const store = new SettingsStore(createTrustedStorage(memory.area));
    return store.read().then((loaded) => {
      if (loaded.state !== 'ready') throw new Error('Expected settings');
      const record = loaded.record;
      const baseSignature = readUniversalConfiguration(record).signature;
      const enabled = {
        ...record,
        preferences: { ...record.preferences, replySuggestionsEnabled: true },
      };
      const direct = {
        ...record,
        preferences: { ...record.preferences, replySuggestionMode: 'direct-replace' as const },
      };
      expect(readUniversalConfiguration(enabled).signature).not.toBe(baseSignature);
      expect(readUniversalConfiguration(direct).signature).not.toBe(baseSignature);
      expect(readUniversalConfiguration(enabled).signature).not.toBe(
        readUniversalConfiguration(direct).signature,
      );
    });
  });

  it('projects the reply fields to the popup view automatically', async () => {
    const { connect } = setupWorker();
    const popup = fakePort({ id: pages.extensionId, url: pages.popupUrl });
    connect(popup);
    popup.receive(get);
    await vi.waitFor(() => expect(popup.postMessage).toHaveBeenCalled());
    const view = popup.postMessage.mock.calls[0]?.[0] as {
      view?: { translation?: { preferences?: Record<string, unknown> } };
    };
    const projected = view.view?.translation?.preferences ?? {};
    expect(projected).toMatchObject({
      replySuggestionsEnabled: false,
      replySuggestionMode: 'choose-candidates',
    });
  });
});
