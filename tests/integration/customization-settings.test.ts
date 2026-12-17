import { describe, expect, it } from 'vitest';

import { settingsResponseSchema } from '../../src/runtime/settings-protocol';
import type { SettingsRecord } from '../../src/settings/settings-record';
import { SettingsStore } from '../../src/settings/settings-store';
import { resolveSelectedStyle } from '../../src/settings/translation-customization';
import { composeTranslationPrompt } from '../../src/translation/prompt-composer';

const provider = {
  id: 'c77a4e3b-864a-44dd-b7de-90765b513a11',
  revision: 7,
  name: 'Migration fixture',
  model: 'fixture',
  baseUrl: 'http://127.0.0.1:12001',
  apiKey: 'synthetic-settings-key',
};
const disclosure = { [provider.id]: provider.baseUrl + '/v1/chat/completions' };
const previous = {
  schemaVersion: 3,
  revision: 7,
  preferences: {
    uiLocale: 'en',
    universalMode: true,
    targetLanguage: 'ja',
    mode: 'preview-before-replace',
  },
  providers: [provider],
  defaultProviderId: provider.id,
  providerDisclosures: disclosure,
};

function setup() {
  let stored: unknown = structuredClone(previous);
  const storage = {
    read: async () => structuredClone(stored),
    write: async (record: SettingsRecord) => {
      stored = structuredClone(record);
    },
  };
  return { store: new SettingsStore(storage), storage };
}

describe('revisioned translation customization', () => {
  it('migrates on the first valid write and applies custom style CRUD with fallback', async () => {
    const { store, storage } = setup();
    const guidance = 'Keep the greeting short.';
    await expect(store.updatePreferences({ styleId: 'custom' }, 7)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    await expect(storage.read()).resolves.toEqual(previous);

    const added = await store.updateCustomStyle(
      { operation: 'add', name: 'Short greeting', guidance },
      7,
    );
    if (added.state !== 'ready') throw new Error('Expected a valid write.');
    const created = added.record.preferences.customStyles[0];
    if (!created) throw new Error('Expected a created custom style.');
    expect(added.record).toEqual({
      schemaVersion: 12,
      revision: 8,
      providers: [provider],
      defaultProviderId: provider.id,
      providerDisclosures: disclosure,
      preferences: {
        uiLocale: 'en',
        universalMode: true,
        targetLanguage: 'ja',
        mode: 'preview-before-replace',
        discordEnabled: false,
        instagramEnabled: false,
        telegramEnabled: false,
        xEnabled: false,
        redditEnabled: false,
        tiktokEnabled: false,
        facebookEnabled: false,
        whatsappEnabled: false,
        youtubeEnabled: false,
        threadsEnabled: false,
        styleId: created.id,
        customStyles: [{ id: created.id, name: 'Short greeting', guidance }],
        contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
        selectionTranslation: false,
        experimentalContextEnabled: false,
        replySuggestionsEnabled: false,
        replySuggestionMode: 'choose-candidates',
        emojiFinderEnabled: false,
      },
    });

    await expect(store.updatePreferences({ styleId: 'playful' }, 7)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    const builtIn = await store.updatePreferences({ styleId: 'professional' }, 8);
    if (builtIn.state !== 'ready') throw new Error('Expected a built-in selection.');
    expect(builtIn.record.preferences).toMatchObject({
      styleId: 'professional',
      customStyles: [{ id: created.id, name: 'Short greeting', guidance }],
    });

    const promptOf = (record: SettingsRecord) =>
      composeTranslationPrompt({
        draft: 'Good morning!',
        targetLanguage: 'ja',
        style: resolveSelectedStyle(record.preferences),
        context: { kind: 'unavailable' },
      });
    expect(JSON.parse(promptOf(added.record).messages[1].content)).toEqual({
      draft: 'Good morning!',
      context: [],
      customGuidance: guidance,
    });
    expect(promptOf(added.record).messages[0].content).not.toContain('Short greeting');
    expect(JSON.parse(promptOf(builtIn.record).messages[1].content)).toEqual({
      draft: 'Good morning!',
      context: [],
      customGuidance: null,
    });

    const selected = await store.updatePreferences({ styleId: created.id }, 9);
    if (selected.state !== 'ready') throw new Error('Expected custom selection.');
    const edited = await store.updateCustomStyle(
      { operation: 'edit', id: created.id, name: 'Longer greeting', guidance: 'Friendly hello.' },
      10,
    );
    expect(edited).toMatchObject({
      state: 'ready',
      record: {
        revision: 11,
        preferences: {
          styleId: created.id,
          customStyles: [{ id: created.id, name: 'Longer greeting', guidance: 'Friendly hello.' }],
        },
      },
    });
    const deleted = await store.updateCustomStyle({ operation: 'delete', id: created.id }, 11);
    expect(deleted).toMatchObject({
      state: 'ready',
      record: {
        revision: 12,
        preferences: { styleId: 'natural', customStyles: [] },
      },
    });
    await expect(storage.read()).resolves.toMatchObject({
      providers: [provider],
      defaultProviderId: provider.id,
      providerDisclosures: disclosure,
    });
  });

  it('keeps the narrow view compatible and refuses malformed or unredacted views', async () => {
    const { store } = setup();
    const previousRecord = await store.read();
    if (previousRecord.state !== 'ready') throw new Error('Expected migrated preferences.');
    const { uiLocale, ...preferences } = previousRecord.record.preferences;
    const view = { state: 'ready', revision: 7, uiLocale };
    const message = { version: 1, kind: 'settings.result', requestId: 'read' };
    expect(settingsResponseSchema.parse({ ...message, view })).toEqual({ ...message, view });
    expect(
      settingsResponseSchema.safeParse({
        ...message,
        view: {
          ...view,
          translation: {
            preferences: { ...preferences, styleId: 'custom' },
            providers: [],
            defaultProviderId: null,
          },
        },
      }).success,
    ).toBe(false);
    expect(
      settingsResponseSchema.safeParse({
        ...message,
        view: {
          ...view,
          translation: {
            preferences: { ...preferences, styleId: 'custom' },
            providers: [],
            defaultProviderId: null,
          },
        },
      }).success,
    ).toBe(false);
  });
});
