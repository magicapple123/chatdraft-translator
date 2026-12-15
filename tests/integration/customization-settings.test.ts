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
  it('migrates on the first valid write and retains custom guidance while using a built-in', async () => {
    const { store, storage } = setup();
    const guidance = 'Keep the greeting short.';
    await expect(store.updatePreferences({ styleId: 'custom' }, 7)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    await expect(storage.read()).resolves.toEqual(previous);
    const selected = await store.updatePreferences(
      {
        styleId: 'custom',
        customGuidance: guidance,
        contextLimits: { messageCount: 0, estimatedTokens: 4_000 },
      },
      7,
    );
    if (selected.state !== 'ready') throw new Error('Expected a valid write.');
    expect(selected.record).toEqual({
      ...previous,
      revision: 8,
      schemaVersion: 9,
      preferences: {
        ...previous.preferences,
        discordEnabled: false,
        instagramEnabled: false,
        styleId: 'custom',
        customGuidance: guidance,
        contextLimits: { messageCount: 0, estimatedTokens: 4_000 },
        translatePageShortcut: null,
        undoPageShortcut: null,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      },
    });
    await expect(store.updatePreferences({ styleId: 'playful' }, 7)).resolves.toEqual({
      state: 'error',
      code: 'SETTINGS_CONFLICT',
    });
    await expect(store.updatePreferences({ styleId: 'professional' }, 8)).resolves.toMatchObject({
      record: { revision: 9, preferences: { styleId: 'professional', customGuidance: guidance } },
    });
    await expect(storage.read()).resolves.toMatchObject({
      providers: [provider],
      defaultProviderId: provider.id,
      providerDisclosures: disclosure,
    });
    const current = await store.read();
    if (current.state !== 'ready') throw new Error('Expected verified settings.');
    const prompt = (record: SettingsRecord) =>
      composeTranslationPrompt({
        draft: 'Good morning!',
        targetLanguage: 'ja',
        style: resolveSelectedStyle(record.preferences),
        context: { kind: 'unavailable' },
      });
    expect(JSON.parse(prompt(selected.record).messages[1].content)).toEqual({
      draft: 'Good morning!',
      context: [],
      customGuidance: guidance,
    });
    expect(JSON.parse(prompt(current.record).messages[1].content)).toEqual({
      draft: 'Good morning!',
      context: [],
      customGuidance: null,
    });
  });

  it('keeps the narrow view compatible and refuses malformed rich views', async () => {
    const { store } = setup();
    const previous = await store.read();
    if (previous.state !== 'ready') throw new Error('Expected migrated preferences.');
    const { uiLocale, ...preferences } = previous.record.preferences;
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
  });
});
