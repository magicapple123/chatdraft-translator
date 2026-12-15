import { describe, expect, it } from 'vitest';

import { readSettingsRecord, validateSettingsRecord } from '../../src/settings/settings-record';
import { preferencesPatchSchema } from '../../src/settings/translation-preferences';

const providerId = 'c77a4e3b-864a-44dd-b7de-90765b513a11';
const provider = {
  id: providerId,
  revision: 4,
  name: 'Local fixture',
  model: 'fixture-model',
  baseUrl: 'http://127.0.0.1:12345',
  apiKey: 'synthetic-key',
};

const versionFiveRecord = {
  schemaVersion: 5,
  revision: 29,
  preferences: {
    uiLocale: 'zh-CN',
    universalMode: true,
    discordEnabled: true,
    targetLanguage: 'ja',
    mode: 'preview-before-replace',
    styleId: 'custom',
    customGuidance: 'Keep the reply brief.',
    contextLimits: { messageCount: 4, estimatedTokens: 700 },
  },
  providers: [provider],
  defaultProviderId: providerId,
  providerDisclosures: { [providerId]: 'http://127.0.0.1:12345/v1/chat/completions' },
};

describe('settings schema migrations after version 5', () => {
  it('adds unset page shortcuts, selection translation and experimental context while preserving existing configuration and credentials', () => {
    const original = structuredClone(versionFiveRecord);
    expect(readSettingsRecord(original)).toEqual({
      state: 'ready',
      record: {
        ...versionFiveRecord,
        schemaVersion: 9,
        preferences: {
          ...versionFiveRecord.preferences,
          translatePageShortcut: null,
          undoPageShortcut: null,
          selectionTranslation: false,
          experimentalContextEnabled: false,
          instagramEnabled: false,
        },
      },
    });
    expect(original).toEqual(versionFiveRecord);

    const versionSixRecord = {
      ...versionFiveRecord,
      schemaVersion: 6,
      preferences: {
        ...versionFiveRecord.preferences,
        translatePageShortcut: null,
        undoPageShortcut: null,
      },
    };
    expect(readSettingsRecord(versionSixRecord)).toEqual({
      state: 'ready',
      record: {
        ...versionSixRecord,
        schemaVersion: 9,
        preferences: {
          ...versionSixRecord.preferences,
          selectionTranslation: false,
          experimentalContextEnabled: false,
          instagramEnabled: false,
        },
      },
    });
  });

  it('migrates v7 to v9 with experimental context off and Instagram off while preserving the selection choice', () => {
    const versionSevenRecord = {
      ...versionFiveRecord,
      schemaVersion: 7,
      preferences: {
        ...versionFiveRecord.preferences,
        translatePageShortcut: null,
        undoPageShortcut: null,
        selectionTranslation: true,
      },
    };
    expect(readSettingsRecord(versionSevenRecord)).toEqual({
      state: 'ready',
      record: {
        ...versionSevenRecord,
        schemaVersion: 9,
        preferences: {
          ...versionSevenRecord.preferences,
          instagramEnabled: false,
          experimentalContextEnabled: false,
        },
      },
    });
  });

  it('migrates v8 without enabling Instagram and rejects a v9 record missing its flag', () => {
    const migrated = readSettingsRecord(versionFiveRecord);
    if (migrated.state !== 'ready') throw new Error('Expected a migrated configuration.');
    const oldPreferences = Object.fromEntries(
      Object.entries(migrated.record.preferences).filter(([key]) => key !== 'instagramEnabled'),
    );
    const versionEightRecord = {
      ...migrated.record,
      schemaVersion: 8,
      preferences: oldPreferences,
    };
    expect(readSettingsRecord(versionEightRecord)).toEqual({
      state: 'ready',
      record: {
        ...versionEightRecord,
        schemaVersion: 9,
        preferences: { ...oldPreferences, instagramEnabled: false },
      },
    });
    expect(validateSettingsRecord(migrated.record).state).toBe('ready');
    expect(
      validateSettingsRecord({
        ...migrated.record,
        preferences: Object.fromEntries(
          Object.entries(migrated.record.preferences).filter(([key]) => key !== 'instagramEnabled'),
        ),
      }).state,
    ).toBe('error');
  });

  it('keeps malformed future or duplicate shortcut configurations closed', () => {
    const migrated = readSettingsRecord(versionFiveRecord);
    if (migrated.state !== 'ready') throw new Error('Expected a migrated configuration.');

    expect(readSettingsRecord({ ...migrated.record, schemaVersion: 10 }).state).toBe('error');
    expect(
      validateSettingsRecord({
        ...migrated.record,
        preferences: { ...migrated.record.preferences, experimentalContextEnabled: 'yes' },
      }).state,
    ).toBe('error');
    expect(
      validateSettingsRecord({
        ...migrated.record,
        preferences: Object.fromEntries(
          Object.entries(migrated.record.preferences).filter(
            ([key]) => key !== 'experimentalContextEnabled',
          ),
        ),
      }).state,
    ).toBe('error');
    expect(
      validateSettingsRecord({
        ...migrated.record,
        preferences: {
          ...migrated.record.preferences,
          translatePageShortcut: 'Ctrl+Alt+Shift+KeyT',
          undoPageShortcut: 'Ctrl+Alt+Shift+KeyT',
        },
      }).state,
    ).toBe('error');
    expect(
      preferencesPatchSchema.safeParse({
        translatePageShortcut: 'Ctrl+Alt+Shift+KeyT',
        undoPageShortcut: 'Ctrl+Alt+Shift+KeyT',
      }).success,
    ).toBe(false);
  });
});
