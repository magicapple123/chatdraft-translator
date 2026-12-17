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

describe('custom style persistence', () => {
  it('persists custom styles atomically with revision checks and delete fallback', async () => {
    const storage = memoryStorage();
    const store = new SettingsStore(storage);
    await expect(
      store.updateCustomStyle({ operation: 'add', name: '  ', guidance: 'Valid guidance.' }, 0),
    ).resolves.toEqual({ state: 'error', code: 'SETTINGS_CONFLICT' });
    await expect(
      store.updateCustomStyle({ operation: 'add', name: 'Polite', guidance: '\u200b' }, 0),
    ).resolves.toEqual({ state: 'error', code: 'SETTINGS_CONFLICT' });
    expect(storage.write).not.toHaveBeenCalled();

    const added = await store.updateCustomStyle(
      { operation: 'add', name: ' Polite ', guidance: 'Use a courteous tone.' },
      0,
    );
    if (added.state !== 'ready') throw new Error('Expected a custom style write.');
    expect(added.record.revision).toBe(1);
    const [first] = added.record.preferences.customStyles;
    const firstId = first?.id ?? '';
    expect(first).toMatchObject({ name: 'Polite', guidance: 'Use a courteous tone.' });
    expect(added.record.preferences.styleId).toBe(first?.id);

    await expect(
      store.updateCustomStyle({ operation: 'add', name: 'polite', guidance: 'Duplicate.' }, 1),
    ).resolves.toEqual({ state: 'error', code: 'SETTINGS_CONFLICT' });
    await expect(
      store.updateCustomStyle({ operation: 'add', name: 'Polite', guidance: 'Duplicate.' }, 0),
    ).resolves.toEqual({ state: 'error', code: 'SETTINGS_CONFLICT' });

    const second = await store.updateCustomStyle(
      { operation: 'add', name: 'Formal', guidance: 'Use formal wording.' },
      1,
    );
    if (second.state !== 'ready') throw new Error('Expected a second custom style.');
    const secondEntry = second.record.preferences.customStyles[1];
    const secondId = secondEntry?.id ?? '';
    expect(second.record.preferences.styleId).toBe(secondEntry?.id);
    await expect(store.updatePreferences({ styleId: first?.id }, 2)).resolves.toMatchObject({
      state: 'ready',
      record: { revision: 3, preferences: { styleId: first?.id } },
    });
    await expect(store.updatePreferences({ styleId: crypto.randomUUID() }, 3)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    await expect(store.updatePreferences({ styleId: 'custom' }, 3)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });

    const edited = await store.updateCustomStyle(
      { operation: 'edit', id: firstId, name: 'Courteous', guidance: 'Keep it courteous.' },
      3,
    );
    expect(edited).toMatchObject({
      state: 'ready',
      record: {
        revision: 4,
        preferences: {
          styleId: first?.id,
          customStyles: [
            { id: first?.id, name: 'Courteous', guidance: 'Keep it courteous.' },
            secondEntry,
          ],
        },
      },
    });
    const deletedOther = await store.updateCustomStyle({ operation: 'delete', id: secondId }, 4);
    expect(deletedOther).toMatchObject({
      state: 'ready',
      record: {
        revision: 5,
        preferences: { styleId: first?.id, customStyles: [{ id: first?.id }] },
      },
    });
    const deletedSelected = await store.updateCustomStyle({ operation: 'delete', id: firstId }, 5);
    expect(deletedSelected).toMatchObject({
      state: 'ready',
      record: { revision: 6, preferences: { styleId: 'natural', customStyles: [] } },
    });
    await expect(store.updateCustomStyle({ operation: 'delete', id: firstId }, 6)).resolves.toEqual(
      { state: 'error', code: 'SETTINGS_CONFLICT' },
    );
    await expect(storage.read()).resolves.toMatchObject({ revision: 6, schemaVersion: 11 });
  });
});
