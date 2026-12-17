import { describe, expect, it } from 'vitest';

import { readSettingsRecord } from '../../src/settings/settings-migrations';
import { validateSettingsRecord } from '../../src/settings/settings-record';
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

function expectMigratedCustom(record: Awaited<ReturnType<typeof readSettingsRecord>>) {
  if (record.state !== 'ready') throw new Error('Expected a migrated configuration.');
  const { styleId, customStyles } = record.record.preferences;
  expect(customStyles).toEqual([{ id: styleId, name: null, guidance: 'Keep the reply brief.' }]);
  return { record: record.record, styleId, customStyles };
}

describe('settings schema migrations after version 5', () => {
  it('migrates v5 to v12 without page shortcuts while preserving configuration and credentials', () => {
    const original = structuredClone(versionFiveRecord);
    const migrated = readSettingsRecord(original);
    const { record, styleId, customStyles } = expectMigratedCustom(migrated);
    expect(record).toEqual({
      ...versionFiveRecord,
      schemaVersion: 12,
      preferences: {
        uiLocale: 'zh-CN',
        universalMode: true,
        discordEnabled: true,
        instagramEnabled: false,
        telegramEnabled: false,
        xEnabled: false,
        redditEnabled: false,
        tiktokEnabled: false,
        facebookEnabled: false,
        whatsappEnabled: false,
        youtubeEnabled: false,
        threadsEnabled: false,
        targetLanguage: 'ja',
        mode: 'preview-before-replace',
        styleId,
        customStyles,
        contextLimits: { messageCount: 4, estimatedTokens: 700 },
        selectionTranslation: false,
        experimentalContextEnabled: false,
        replySuggestionsEnabled: false,
        replySuggestionMode: 'choose-candidates',
        emojiFinderEnabled: false,
      },
    });
    expect(original).toEqual(versionFiveRecord);

    const versionSixRecord = {
      ...versionFiveRecord,
      schemaVersion: 6,
      preferences: {
        ...versionFiveRecord.preferences,
        translatePageShortcut: 'Ctrl+Alt+Shift+KeyT',
        undoPageShortcut: 'Ctrl+Alt+Shift+KeyU',
      },
    };
    const migratedSix = readSettingsRecord(versionSixRecord);
    const six = expectMigratedCustom(migratedSix);
    expect(six.record.preferences).not.toHaveProperty('translatePageShortcut');
    expect(six.record.preferences).not.toHaveProperty('undoPageShortcut');
    expect(six.record.preferences).not.toHaveProperty('customGuidance');
  });

  it('migrates v7 and v8 while preserving the selection choice and dropping shortcut fields', () => {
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
    const seven = expectMigratedCustom(readSettingsRecord(versionSevenRecord));
    expect(seven.record.preferences).toMatchObject({
      selectionTranslation: true,
      experimentalContextEnabled: false,
      instagramEnabled: false,
    });

    const versionEightRecord = {
      ...versionFiveRecord,
      schemaVersion: 8,
      preferences: {
        ...versionFiveRecord.preferences,
        translatePageShortcut: null,
        undoPageShortcut: null,
        selectionTranslation: false,
        experimentalContextEnabled: true,
      },
    };
    const eight = expectMigratedCustom(readSettingsRecord(versionEightRecord));
    expect(eight.record.preferences).toMatchObject({
      experimentalContextEnabled: true,
      instagramEnabled: false,
    });
  });

  it('migrates v9 records and rejects residual legacy fields in v11', () => {
    const versionNineRecord = {
      ...versionFiveRecord,
      schemaVersion: 9,
      preferences: {
        ...versionFiveRecord.preferences,
        translatePageShortcut: 'Ctrl+Alt+Shift+KeyT',
        undoPageShortcut: null,
        selectionTranslation: true,
        experimentalContextEnabled: true,
        instagramEnabled: true,
      },
    };
    const nine = expectMigratedCustom(readSettingsRecord(versionNineRecord));
    expect(nine.record.preferences).toMatchObject({
      selectionTranslation: true,
      experimentalContextEnabled: true,
      instagramEnabled: true,
    });
    expect(validateSettingsRecord(versionNineRecord).state).toBe('error');
    expect(validateSettingsRecord(nine.record).state).toBe('ready');
  });

  it('migrates v10 and v11 records without reply or site fields and closes malformed future fields', () => {
    const migrated = readSettingsRecord({
      schemaVersion: 10,
      revision: 29,
      preferences: {
        uiLocale: 'zh-CN',
        universalMode: true,
        discordEnabled: true,
        instagramEnabled: true,
        targetLanguage: 'ja',
        mode: 'preview-before-replace',
        styleId: 'natural',
        customStyles: [],
        contextLimits: { messageCount: 4, estimatedTokens: 700 },
        selectionTranslation: false,
        experimentalContextEnabled: true,
      },
      providers: [provider],
      defaultProviderId: providerId,
      providerDisclosures: { [providerId]: 'http://127.0.0.1:12345/v1/chat/completions' },
    });
    if (migrated.state !== 'ready') throw new Error('Expected a migrated configuration.');
    expect(migrated.record).toMatchObject({
      schemaVersion: 12,
      preferences: {
        experimentalContextEnabled: true,
        instagramEnabled: true,
        replySuggestionsEnabled: false,
        replySuggestionMode: 'choose-candidates',
        emojiFinderEnabled: false,
        redditEnabled: false,
      },
    });
    const versionEleven = {
      ...migrated.record,
      schemaVersion: 11,
      preferences: Object.fromEntries(
        Object.entries(migrated.record.preferences).filter(
          ([key]) =>
            !key.endsWith('Enabled') ||
            key === 'discordEnabled' ||
            key === 'instagramEnabled' ||
            key === 'replySuggestionsEnabled' ||
            key === 'experimentalContextEnabled' ||
            key === 'selectionTranslation',
        ),
      ),
    };
    const migratedEleven = readSettingsRecord(versionEleven);
    expect(migratedEleven.state).toBe('ready');
    if (migratedEleven.state === 'ready') {
      expect(migratedEleven.record.schemaVersion).toBe(12);
      expect(migratedEleven.record.preferences).toMatchObject({
        emojiFinderEnabled: false,
        telegramEnabled: false,
        threadsEnabled: false,
      });
    }
    expect(readSettingsRecord({ ...migrated.record, schemaVersion: 13 }).state).toBe('error');
    expect(readSettingsRecord({ ...migrated.record, schemaVersion: 9 }).state).toBe('error');
    for (const [key, value] of [
      ['experimentalContextEnabled', 'yes'],
      ['translatePageShortcut', null],
      ['undoPageShortcut', null],
      ['customGuidance', null],
    ] as const) {
      expect(
        validateSettingsRecord({
          ...migrated.record,
          preferences: { ...migrated.record.preferences, [key]: value },
        }).state,
      ).toBe('error');
    }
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
    for (const [key, value] of [
      ['replySuggestionsEnabled', 'yes'],
      ['replySuggestionMode', 'always'],
    ] as const) {
      expect(
        validateSettingsRecord({
          ...migrated.record,
          preferences: { ...migrated.record.preferences, [key]: value },
        }).state,
      ).toBe('error');
    }
    for (const key of ['replySuggestionsEnabled', 'replySuggestionMode']) {
      expect(
        validateSettingsRecord({
          ...migrated.record,
          preferences: Object.fromEntries(
            Object.entries(migrated.record.preferences).filter(([name]) => name !== key),
          ),
        }).state,
      ).toBe('error');
    }
    expect(preferencesPatchSchema.safeParse({ customGuidance: 'x' }).success).toBe(false);
    for (const patch of [
      { translatePageShortcut: null },
      { undoPageShortcut: null },
      { translatePageShortcut: 'Ctrl+Alt+Shift+KeyT' },
    ]) {
      expect(preferencesPatchSchema.safeParse(patch).success).toBe(false);
    }
  });
});
