import { describe, expect, it } from 'vitest';

import { readSettingsRecord } from '../../src/settings/settings-migrations';
import { validateSettingsRecord } from '../../src/settings/settings-record';
import { newProviderSchema, summarizeProvider } from '../../src/settings/provider-record';
import { canonicalTargetLanguage } from '../../src/settings/translation-preferences';

const freshPreferences = {
  uiLocale: 'en',
  universalMode: true,
  discordEnabled: false,
  instagramEnabled: false,
  targetLanguage: null,
  mode: 'instant-replace',
  styleId: 'natural',
  customStyles: [],
  contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
  selectionTranslation: false,
  experimentalContextEnabled: false,
  replySuggestionsEnabled: false,
  replySuggestionMode: 'choose-candidates',
};

describe('settings records', () => {
  it('starts in English with Universal Mode on by default', () => {
    expect(readSettingsRecord(undefined)).toEqual({
      state: 'ready',
      record: {
        schemaVersion: 11,
        revision: 0,
        preferences: freshPreferences,
        providers: [],
        defaultProviderId: null,
        providerDisclosures: {},
      },
    });
  });

  it('reads an existing version-one record without enabling an omitted preference', () => {
    const stored = { schemaVersion: 1, revision: 2, preferences: { uiLocale: 'zh-CN' } };
    expect(readSettingsRecord(stored)).toEqual({
      state: 'ready',
      record: {
        schemaVersion: 11,
        revision: 2,
        preferences: { ...freshPreferences, uiLocale: 'zh-CN', universalMode: false },
        providers: [],
        defaultProviderId: null,
        providerDisclosures: {},
      },
    });
    expect(stored.preferences).not.toHaveProperty('universalMode');
  });

  it('retains explicitly stored universal mode booleans from older records', () => {
    const enabled = {
      schemaVersion: 1,
      revision: 5,
      preferences: { uiLocale: 'en', universalMode: true },
    };
    expect(readSettingsRecord(enabled)).toMatchObject({
      state: 'ready',
      record: { schemaVersion: 11, revision: 5, preferences: { universalMode: true } },
    });
    for (const schemaVersion of [1, 2] as const) {
      const stored = {
        schemaVersion,
        revision: 6,
        ...(schemaVersion === 2 && { providers: [], defaultProviderId: null }),
        preferences: {
          uiLocale: 'en',
          universalMode: false,
          ...(schemaVersion === 2 && { targetLanguage: null, mode: 'instant-replace' }),
        },
      };
      expect(readSettingsRecord(stored)).toMatchObject({
        state: 'ready',
        record: { preferences: { universalMode: false } },
      });
    }
  });

  it.each([
    null,
    { schemaVersion: 1, revision: -1, preferences: { uiLocale: 'en' } },
    { schemaVersion: 1, revision: 1.5, preferences: { uiLocale: 'en' } },
    { schemaVersion: 1, revision: Number.MAX_SAFE_INTEGER + 1, preferences: { uiLocale: 'en' } },
    { schemaVersion: 1, revision: 1, preferences: { uiLocale: 'en-US' } },
    { schemaVersion: 1, revision: 1, preferences: { uiLocale: 'en', universalMode: 'true' } },
    { schemaVersion: 1, revision: 1, preferences: { uiLocale: 'en', futureField: true } },
    { schemaVersion: 1, revision: 1, preferences: { uiLocale: 'en' }, unrecognized: true },
  ])('returns a redacted recovery state for malformed or unsupported data', (stored) => {
    expect(readSettingsRecord(stored)).toEqual({
      state: 'error',
      code: 'SETTINGS_RECOVERY_REQUIRED',
    });
  });
});

const localProvider = {
  name: 'Local',
  baseUrl: 'http://127.0.0.1:8080',
  model: 'fixture',
  apiKey: 'synthetic-key',
};

it('migrates v2 credentials and preferences without assuming disclosure', () => {
  const provider = { ...localProvider, id: crypto.randomUUID(), revision: 15 };
  const previous = {
    schemaVersion: 2,
    revision: 31,
    preferences: {
      uiLocale: 'zh-CN',
      universalMode: true,
      targetLanguage: 'ja',
      mode: 'preview-before-replace',
    },
    providers: [provider],
    defaultProviderId: provider.id,
  };
  expect(readSettingsRecord(previous)).toEqual({
    state: 'ready',
    record: {
      ...previous,
      schemaVersion: 11,
      preferences: {
        ...previous.preferences,
        discordEnabled: false,
        instagramEnabled: false,
        styleId: 'natural',
        customStyles: [],
        contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
        selectionTranslation: false,
        experimentalContextEnabled: false,
        replySuggestionsEnabled: false,
        replySuggestionMode: 'choose-candidates',
      },
      providerDisclosures: {},
    },
  });
  expect(previous).not.toHaveProperty('providerDisclosures');
  const orphaned = { [crypto.randomUUID()]: 'https://unrecorded.example/v1/chat/completions' };
  const mismatched = { [provider.id]: 'http://127.0.0.1:8888/v1/chat/completions' };
  for (const providerDisclosures of [orphaned, mismatched]) {
    expect(readSettingsRecord({ ...previous, schemaVersion: 3, providerDisclosures }).state).toBe(
      'error',
    );
  }
});

it('canonicalizes the target separately from the interface language', () => {
  expect(canonicalTargetLanguage('ZH-tw')).toBe('zh-TW');
  expect(canonicalTargetLanguage('pt-BR')).toBe('pt-BR');
  for (const code of ['und', 'en_US', '<en>', 'x-private', 'en--US']) {
    expect(canonicalTargetLanguage(code)).toBeUndefined();
  }
});

it('migrates v4 custom guidance into an unnamed custom style without changing other preferences', () => {
  const provider = { ...localProvider, id: crypto.randomUUID(), revision: 2 };
  const previous = {
    schemaVersion: 4,
    revision: 12,
    providers: [provider],
    defaultProviderId: provider.id,
    providerDisclosures: { [provider.id]: 'http://127.0.0.1:8080/v1/chat/completions' },
    preferences: {
      uiLocale: 'zh-CN',
      universalMode: true,
      targetLanguage: 'ja',
      mode: 'preview-before-replace',
      styleId: 'custom',
      customGuidance: 'Prefer concise replies.',
      contextLimits: { messageCount: 2, estimatedTokens: 500 },
    },
  };
  const migrated = readSettingsRecord(previous);
  if (migrated.state !== 'ready') throw new Error('Expected a migrated record.');
  const { styleId, customStyles } = migrated.record.preferences;
  expect(customStyles).toHaveLength(1);
  expect(customStyles[0]).toEqual({
    id: styleId,
    name: null,
    guidance: 'Prefer concise replies.',
  });
  expect(styleId).toMatch(/^[0-9a-f-]{36}$/u);
  expect(migrated.record).toEqual({
    ...previous,
    schemaVersion: 11,
    preferences: {
      uiLocale: 'zh-CN',
      universalMode: true,
      discordEnabled: false,
      instagramEnabled: false,
      targetLanguage: 'ja',
      mode: 'preview-before-replace',
      styleId,
      customStyles,
      contextLimits: { messageCount: 2, estimatedTokens: 500 },
      selectionTranslation: false,
      experimentalContextEnabled: false,
      replySuggestionsEnabled: false,
      replySuggestionMode: 'choose-candidates',
    },
  });
  expect(previous.preferences).not.toHaveProperty('discordEnabled');
  expect(previous.preferences).not.toHaveProperty('customStyles');
});

it('drops legacy guidance for built-in styles and rejects old custom selection without guidance', () => {
  const base = {
    schemaVersion: 4,
    revision: 1,
    providers: [],
    defaultProviderId: null,
    providerDisclosures: {},
    preferences: {
      uiLocale: 'en',
      universalMode: true,
      targetLanguage: null,
      mode: 'instant-replace',
      styleId: 'friendly',
      customGuidance: 'Warm but brief.',
      contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
    },
  };
  expect(readSettingsRecord(base)).toMatchObject({
    state: 'ready',
    record: { preferences: { styleId: 'friendly', customStyles: [] } },
  });
  const withCustom = readSettingsRecord({
    ...base,
    preferences: { ...base.preferences, styleId: 'custom' },
  });
  if (withCustom.state !== 'ready') throw new Error('Expected a migrated custom style.');
  expect(withCustom.record.preferences.customStyles).toEqual([
    { id: withCustom.record.preferences.styleId, name: null, guidance: 'Warm but brief.' },
  ]);
  expect(
    readSettingsRecord({
      ...base,
      preferences: { ...base.preferences, styleId: 'custom', customGuidance: '\u200b \t' },
    }),
  ).toEqual({ state: 'error', code: 'SETTINGS_RECOVERY_REQUIRED' });
  expect(
    readSettingsRecord({
      ...base,
      preferences: { ...base.preferences, customGuidance: '\u200b \t' },
    }),
  ).toEqual({ state: 'error', code: 'SETTINGS_RECOVERY_REQUIRED' });
});

it.each([
  'http://api.example.test',
  'http://192.168.0.9',
  'https://api.example.test/v1/chat/completions',
  'https://api.example.test/?key=x',
])('rejects an unsupported Provider destination', (baseUrl) => {
  expect(newProviderSchema.safeParse({ ...localProvider, baseUrl }).success).toBe(false);
});

it('projects a local Provider destination without projecting its key', () => {
  const provider = { ...localProvider, id: crypto.randomUUID(), revision: 1 };
  expect(summarizeProvider(provider)).toEqual({
    id: provider.id,
    revision: 1,
    name: 'Local',
    model: 'fixture',
    baseUrl: localProvider.baseUrl,
    endpoint: 'http://127.0.0.1:8080/v1/chat/completions',
    hasApiKey: true,
  });
  expect(newProviderSchema.safeParse({ ...localProvider, apiKey: 'space in key' }).success).toBe(
    false,
  );
});

it('rejects duplicate or orphaned Provider identities in the persisted envelope', () => {
  const initial = readSettingsRecord(undefined);
  if (initial.state !== 'ready') throw new Error('Missing fresh record');
  const provider = { ...localProvider, id: crypto.randomUUID(), revision: 1 };
  const record = { ...initial.record, providers: [provider], defaultProviderId: provider.id };
  expect(readSettingsRecord(record)).toEqual({ state: 'ready', record });
  expect(readSettingsRecord({ ...record, providers: [] }).state).toBe('error');
  expect(validateSettingsRecord({ ...record, providers: [provider, provider] }).state).toBe(
    'error',
  );
});
