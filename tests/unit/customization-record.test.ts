import { describe, expect, it } from 'vitest';

import { validateSettingsRecord } from '../../src/settings/settings-record';
import { composeTranslationPrompt } from '../../src/translation/prompt-composer';
import { builtInStyleIds } from '../../src/translation/styles';
import { resolveSelectedStyle } from '../../src/settings/translation-customization';
import {
  preferencesPatchSchema,
  type TranslationPreferences,
} from '../../src/settings/translation-preferences';

const styleId = '9f1d1a7c-9e55-4a63-9f1e-2f4b0b8f6a11';

function recordWith(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 12,
    revision: 3,
    providers: [],
    defaultProviderId: null,
    providerDisclosures: {},
    preferences: {
      uiLocale: 'en',
      universalMode: true,
      discordEnabled: false,
      instagramEnabled: false,
      targetLanguage: 'en',
      mode: 'instant-replace',
      styleId,
      customStyles: [{ id: styleId, name: 'Polite', guidance: 'Use a courteous tone.' }],
      contextLimits: { messageCount: 10, estimatedTokens: 2_000 },
      selectionTranslation: false,
      experimentalContextEnabled: false,
      replySuggestionsEnabled: false,
      replySuggestionMode: 'choose-candidates',
      telegramEnabled: false,
      xEnabled: false,
      redditEnabled: false,
      tiktokEnabled: false,
      facebookEnabled: false,
      whatsappEnabled: false,
      youtubeEnabled: false,
      threadsEnabled: false,
      emojiFinderEnabled: false,
      ...overrides,
    },
  };
}

describe('translation customization record v10', () => {
  it('accepts valid custom style selections and looks them up by id', () => {
    const parsed = validateSettingsRecord(recordWith());
    expect(parsed.state).toBe('ready');
    if (parsed.state !== 'ready') return;
    expect(resolveSelectedStyle(parsed.record.preferences)).toEqual({
      kind: 'custom',
      guidance: 'Use a courteous tone.',
    });
    for (const id of builtInStyleIds) {
      expect(resolveSelectedStyle({ styleId: id, customStyles: [] })).toEqual({
        kind: 'built-in',
        id,
      });
    }
    expect(() => resolveSelectedStyle({ styleId, customStyles: [] })).toThrowError(
      /Missing custom style/u,
    );
  });

  it.each([
    ['dangling style id', { styleId: '5f1d1a7c-9e55-4a63-9f1e-2f4b0b8f6a12' }, true],
    ['legacy custom id', { styleId: 'custom' }, true],
    [
      'case-insensitive duplicate names',
      {
        styleId,
        customStyles: [
          { id: styleId, name: 'Polite', guidance: 'Use a courteous tone.' },
          { id: crypto.randomUUID(), name: ' polite ', guidance: 'Another guidance.' },
        ],
      },
      true,
    ],
    [
      'more than 20 entries',
      {
        customStyles: Array.from({ length: 21 }, (_, index) => ({
          id: crypto.randomUUID(),
          name: 'Style ' + index,
          guidance: 'Guidance ' + index,
        })),
      },
      true,
    ],
    [
      'duplicate ids',
      {
        customStyles: [
          { id: styleId, name: 'A', guidance: 'Guidance one.' },
          { id: styleId, name: 'B', guidance: 'Guidance two.' },
        ],
      },
      true,
    ],
    [
      'name longer than 40 characters',
      {
        customStyles: [{ id: styleId, name: 'x'.repeat(41), guidance: 'Guidance.' }],
      },
      true,
    ],
    ['empty name', { customStyles: [{ id: styleId, name: '   ', guidance: 'Guidance.' }] }, true],
    [
      'invalid guidance',
      { customStyles: [{ id: styleId, name: 'A', guidance: '\u200b \t' }] },
      true,
    ],
    [
      'guidance over 1,024 bytes',
      { customStyles: [{ id: styleId, name: 'A', guidance: '你'.repeat(342) }] },
      true,
    ],
  ])('rejects %s', (_label, overrides, shouldFail) => {
    const result = validateSettingsRecord(recordWith(overrides));
    expect(result.state === 'error').toBe(shouldFail);
  });

  it('allows migrated unnamed entries and max-size boundary values', () => {
    const styles = Array.from({ length: 20 }, (_, index) => ({
      id: crypto.randomUUID(),
      name: index === 0 ? null : 'Style ' + index,
      guidance: index === 0 ? 'x'.repeat(1_024) : 'Guidance ' + index,
    }));
    const [first, second] = styles;
    if (!first || !second) throw new Error('expected styles');
    expect(
      validateSettingsRecord(recordWith({ styleId: first.id, customStyles: styles })).state,
    ).toBe('ready');
    expect(
      validateSettingsRecord(
        recordWith({
          styleId: second.id,
          customStyles: [first, { ...second, name: 'x'.repeat(40) }, ...styles.slice(2)],
        }),
      ).state,
    ).toBe('ready');
  });

  it('validates style patches without accepting legacy guidance or page shortcut fields', () => {
    for (const patch of [
      { customGuidance: 'ignored' },
      { styleId: 'custom' },
      { translatePageShortcut: null },
      { undoPageShortcut: null },
    ]) {
      expect(preferencesPatchSchema.safeParse(patch).success).toBe(false);
    }
    expect(preferencesPatchSchema.safeParse({ styleId }).success).toBe(true);
    expect(preferencesPatchSchema.safeParse({ styleId: 'friendly' }).success).toBe(true);
  });

  it('never sends custom style names into the translation prompt or request', () => {
    const preferences = recordWith().preferences as unknown as TranslationPreferences;
    const style = resolveSelectedStyle(preferences);
    const composed = composeTranslationPrompt({
      draft: 'Hello there',
      targetLanguage: 'en',
      style,
      context: { kind: 'omitted' },
    });
    const promptText = composed.messages.map(({ content }) => content).join('\n');
    expect(promptText).toContain('Use a courteous tone.');
    expect(promptText).not.toContain('Polite');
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
