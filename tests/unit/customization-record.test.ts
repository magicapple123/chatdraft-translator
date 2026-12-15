import { describe, expect, it } from 'vitest';

import { readSettingsRecord, validateSettingsRecord } from '../../src/settings/settings-record';
import { resolveSelectedStyle } from '../../src/settings/translation-customization';
import { preferencesPatchSchema } from '../../src/settings/translation-preferences';
import { builtInStyleIds } from '../../src/translation/styles';

const previous = {
  schemaVersion: 3,
  revision: 31,
  preferences: {
    uiLocale: 'zh-CN',
    universalMode: true,
    targetLanguage: 'pt-BR',
    mode: 'preview-before-replace',
  },
  providers: [
    {
      id: 'c77a4e3b-864a-44dd-b7de-90765b513a11',
      revision: 7,
      name: 'Migration fixture',
      model: 'fixture',
      baseUrl: 'http://127.0.0.1:12001',
      apiKey: 'synthetic-v3-migration-key',
    },
  ],
  defaultProviderId: 'c77a4e3b-864a-44dd-b7de-90765b513a11',
  providerDisclosures: {
    'c77a4e3b-864a-44dd-b7de-90765b513a11': 'http://127.0.0.1:12001/v1/chat/completions',
  },
};

describe('translation customization record', () => {
  it('migrates v3 without changing prior values or weakening disclosures', () => {
    const original = structuredClone(previous);
    const result = readSettingsRecord(original);
    expect(result).toEqual({
      state: 'ready',
      record: {
        ...previous,
        schemaVersion: 9,
        preferences: {
          ...previous.preferences,
          discordEnabled: false,
          instagramEnabled: false,
          styleId: 'natural',
          customGuidance: null,
          contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
          translatePageShortcut: null,
          undoPageShortcut: null,
          selectionTranslation: false,
          experimentalContextEnabled: false,
        },
      },
    });
    expect(original).toEqual(previous);
    if (result.state !== 'ready') throw new Error('Expected a migrated fixture.');
    expect(readSettingsRecord(result.record)).toEqual(result);
  });

  it('fails closed for a future record, invalid disclosure or invalid style selection', () => {
    const migrated = readSettingsRecord(previous);
    if (migrated.state !== 'ready') throw new Error('Expected a migrated fixture.');
    const { record } = migrated;
    const invalid = [
      { ...record, schemaVersion: 10 },
      {
        ...previous,
        providerDisclosures: { [previous.defaultProviderId]: 'https://example.test' },
      },
      {
        ...record,
        preferences: { ...record.preferences, styleId: 'custom', customGuidance: null },
      },
      { ...record, preferences: { ...record.preferences, unknownSetting: true } },
    ];
    for (const entry of invalid) {
      expect(readSettingsRecord(entry)).toEqual({
        state: 'error',
        code: 'SETTINGS_RECOVERY_REQUIRED',
      });
    }
  });

  it('keeps each built-in independent of a stored custom instruction', () => {
    const migrated = readSettingsRecord(previous);
    if (migrated.state !== 'ready') throw new Error('Expected a migrated fixture.');
    expect(builtInStyleIds).toEqual([
      'natural',
      'casual',
      'friendly',
      'playful',
      'professional',
      'literal',
    ]);
    for (const styleId of builtInStyleIds) {
      const preferences = {
        ...migrated.record.preferences,
        styleId,
        customGuidance: 'My phrasing',
      };
      expect(validateSettingsRecord({ ...migrated.record, preferences }).state).toBe('ready');
      expect(resolveSelectedStyle(preferences)).toEqual({ kind: 'built-in', id: styleId });
    }
  });

  it('checks custom guidance by encoded bytes and rejects ignorable text', () => {
    for (const guidance of ['\u200b\t\u00a0', '你'.repeat(342), '🙂'.repeat(257)]) {
      expect(preferencesPatchSchema.safeParse({ customGuidance: guidance }).success).toBe(false);
    }
    for (const guidance of ['x'.repeat(1_024), '你'.repeat(341) + 'x', '🙂'.repeat(256)]) {
      expect(
        preferencesPatchSchema.safeParse({ styleId: 'custom', customGuidance: guidance }).success,
      ).toBe(true);
      expect(resolveSelectedStyle({ styleId: 'custom', customGuidance: guidance })).toEqual({
        kind: 'custom',
        guidance,
      });
    }
  });

  it.each([
    [0, 0, true],
    [50, 4_000, true],
    [51, 4_000, false],
    [50, 4_001, false],
    [-1, 20, false],
    [1.5, 20, false],
    [1, -2, false],
    [1, 2.5, false],
  ])(
    'validates a message cap of %s and an estimated token cap of %s',
    (messageCount, estimatedTokens, valid) => {
      expect(
        preferencesPatchSchema.safeParse({ contextLimits: { messageCount, estimatedTokens } })
          .success,
      ).toBe(valid);
    },
  );
});
