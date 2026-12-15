import { describe, expect, it, vi } from 'vitest';

import type { SettingsRecord } from '../../src/settings/settings-record';
import { SettingsStore } from '../../src/settings/settings-store';

function memoryStorage(initial?: unknown) {
  let value = structuredClone(initial);
  return {
    read: vi.fn(async () => structuredClone(value)),
    write: vi.fn(async (record: SettingsRecord) => {
      value = structuredClone(record);
    }),
  };
}

describe('settings storage coordination', () => {
  it('creates no stored defaults and commits only a verified complete update', async () => {
    const storage = memoryStorage();
    const store = new SettingsStore(storage);
    await expect(store.read()).resolves.toMatchObject({ state: 'ready', record: { revision: 0 } });
    expect(storage.write).not.toHaveBeenCalled();
    const result = await store.updateLocale('zh-CN', 0);
    expect(result).toEqual({
      state: 'ready',
      record: {
        schemaVersion: 9,
        revision: 1,
        preferences: {
          uiLocale: 'zh-CN',
          universalMode: false,
          discordEnabled: false,
          instagramEnabled: false,
          targetLanguage: null,
          mode: 'instant-replace',
          styleId: 'natural',
          customGuidance: null,
          contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
          translatePageShortcut: null,
          undoPageShortcut: null,
          selectionTranslation: false,
          experimentalContextEnabled: false,
        },
        providers: [],
        defaultProviderId: null,
        providerDisclosures: {},
      },
    });
    if (result.state !== 'ready') throw new Error('Expected a verified update.');
    expect(storage.write).toHaveBeenCalledExactlyOnceWith(result.record);
    await expect(new SettingsStore(storage).read()).resolves.toEqual(result);
  });

  it('serializes two writers using the same persisted revision', async () => {
    const storage = memoryStorage();
    const store = new SettingsStore(storage);
    const first = store.updateLocale('zh-CN', 0);
    const stale = store.updateLocale('en', 0);

    await expect(first).resolves.toMatchObject({ state: 'ready', record: { revision: 1 } });
    await expect(stale).resolves.toEqual({ state: 'error', code: 'SETTINGS_CONFLICT' });
    expect(storage.write).toHaveBeenCalledTimes(1);
    await expect(store.read()).resolves.toMatchObject({
      state: 'ready',
      record: { preferences: { uiLocale: 'zh-CN' } },
    });
  });

  it('changes only the locale and leaves a no-op at its current revision', async () => {
    const storage = memoryStorage({
      schemaVersion: 1,
      revision: 7,
      preferences: { uiLocale: 'zh-CN', universalMode: true },
    });
    const store = new SettingsStore(storage);

    await expect(store.updateLocale('zh-CN', 7)).resolves.toMatchObject({
      state: 'ready',
      record: { revision: 7 },
    });
    expect(storage.write).not.toHaveBeenCalled();
    await expect(store.updateLocale('en', 7)).resolves.toMatchObject({
      state: 'ready',
      record: { revision: 8, preferences: { uiLocale: 'en', universalMode: true } },
    });
  });

  it('keeps unknown data intact during recovery', async () => {
    const future = { schemaVersion: 99, opaque: 'test-data' };
    const storage = memoryStorage(future);
    const store = new SettingsStore(storage);
    await expect(store.updateLocale('zh-CN', 0)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_RECOVERY_REQUIRED',
    });
    expect(storage.write).not.toHaveBeenCalled();
    await expect(storage.read()).resolves.toEqual(future);
  });

  it('does not retry a rejected write', async () => {
    const storage = memoryStorage();
    storage.write.mockRejectedValueOnce(new Error('synthetic quota error'));
    const store = new SettingsStore(storage);
    await expect(store.updateLocale('zh-CN', 0)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_WRITE_UNCONFIRMED',
    });
    expect(storage.write).toHaveBeenCalledTimes(1);
    await expect(store.read()).resolves.toMatchObject({ state: 'ready', record: { revision: 0 } });
  });

  it('reports uncertainty after a failed read-back and re-reads actual persisted state', async () => {
    const storage = memoryStorage();
    storage.read.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('disconnected'));
    const store = new SettingsStore(storage);
    await expect(store.updateLocale('zh-CN', 0)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_WRITE_UNCONFIRMED',
    });
    expect(storage.write).toHaveBeenCalledTimes(1);
    await expect(new SettingsStore(storage).read()).resolves.toMatchObject({
      state: 'ready',
      record: { revision: 1, preferences: { uiLocale: 'zh-CN' } },
    });
  });

  it('does not overflow a maximum safe revision', async () => {
    const storage = memoryStorage({
      schemaVersion: 1,
      revision: Number.MAX_SAFE_INTEGER,
      preferences: { uiLocale: 'en', universalMode: false },
    });
    await expect(
      new SettingsStore(storage).updateLocale('zh-CN', Number.MAX_SAFE_INTEGER),
    ).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_RECOVERY_REQUIRED',
    });
    expect(storage.write).not.toHaveBeenCalled();
  });

  it('persists explicit opt-in and canonical target while retaining locale and mode across reads', async () => {
    const storage = memoryStorage({
      schemaVersion: 1,
      revision: 3,
      preferences: { uiLocale: 'zh-CN' },
    });
    const store = new SettingsStore(storage);
    await expect(
      store.updatePreferences(
        { targetLanguage: 'PT-br', mode: 'preview-before-replace', universalMode: true },
        3,
      ),
    ).resolves.toMatchObject({
      state: 'ready',
      record: {
        revision: 4,
        preferences: {
          uiLocale: 'zh-CN',
          universalMode: true,
          targetLanguage: 'pt-BR',
          mode: 'preview-before-replace',
        },
      },
    });
    await expect(
      new SettingsStore(storage).updatePreferences({ universalMode: false }, 4),
    ).resolves.toMatchObject({
      state: 'ready',
      record: {
        revision: 5,
        preferences: {
          uiLocale: 'zh-CN',
          universalMode: false,
          targetLanguage: 'pt-BR',
          mode: 'preview-before-replace',
        },
      },
    });
  });

  it('persists distinct page shortcuts independently and rejects duplicates', async () => {
    const storage = memoryStorage();
    const store = new SettingsStore(storage);
    const translatePageShortcut = 'Ctrl+Alt+Shift+KeyT';
    const undoPageShortcut = 'Ctrl+Alt+Shift+KeyU';

    await expect(store.updatePreferences({ translatePageShortcut }, 0)).resolves.toMatchObject({
      state: 'ready',
      record: {
        schemaVersion: 9,
        revision: 1,
        preferences: { translatePageShortcut, undoPageShortcut: null },
      },
    });
    await expect(
      store.updatePreferences({ undoPageShortcut: translatePageShortcut }, 1),
    ).resolves.toEqual({ state: 'error', code: 'SETTINGS_CONFLICT' });
    await expect(store.updatePreferences({ undoPageShortcut }, 1)).resolves.toMatchObject({
      state: 'ready',
      record: { revision: 2, preferences: { translatePageShortcut, undoPageShortcut } },
    });
    await expect(
      store.updatePreferences({ translatePageShortcut: null }, 2),
    ).resolves.toMatchObject({
      state: 'ready',
      record: { revision: 3, preferences: { translatePageShortcut: null, undoPageShortcut } },
    });
  });

  it('preserves a write-only key on edit and clears the removed default without promoting another', async () => {
    const storage = memoryStorage();
    const store = new SettingsStore(storage);
    const fields = {
      name: 'Local fixture',
      model: 'model-a',
      baseUrl: 'http://localhost:10001',
      apiKey: 'synthetic-key',
    };
    const added = await store.updateProvider({ operation: 'add', fields }, 0);
    if (added.state !== 'ready' || !added.record.providers[0]) throw new Error('Missing Provider');
    const [{ id }] = added.record.providers;
    expect(added.record.defaultProviderId).toBeNull();
    await store.updateProvider({ operation: 'add', fields: { ...fields, name: 'Backup' } }, 1);
    await expect(store.updateProvider({ operation: 'select', id }, 2)).resolves.toMatchObject({
      record: { revision: 3, defaultProviderId: id },
    });
    await expect(
      store.updateProvider(
        {
          operation: 'edit',
          id,
          fields: { name: fields.name, model: 'model-b', baseUrl: 'https://provider.example/v1' },
        },
        3,
      ),
    ).resolves.toMatchObject({
      record: {
        revision: 4,
        providers: [
          { id, revision: 2, apiKey: fields.apiKey, model: 'model-b' },
          { name: 'Backup' },
        ],
        defaultProviderId: id,
      },
    });
    await expect(store.updateProvider({ operation: 'delete', id }, 3)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    await expect(store.updateProvider({ operation: 'delete', id }, 4)).resolves.toMatchObject({
      record: { revision: 5, providers: [{ name: 'Backup' }], defaultProviderId: null },
    });
    await expect(store.updateProvider({ operation: 'select', id }, 5)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    expect(storage.write).toHaveBeenCalledTimes(5);
  });
});
