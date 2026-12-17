import { isValidCustomGuidance } from '../translation/styles';
import type { CustomStyle } from './custom-styles';
import {
  initialRecord,
  legacyRecordSchema,
  settingsRecordSchema,
  settingsSchemaVersion,
  validateSettingsRecord,
  versionEightRecordSchema,
  versionElevenRecordSchema,
  versionFiveRecordSchema,
  versionFour,
  versionNineRecordSchema,
  versionSevenRecordSchema,
  versionSixRecordSchema,
  versionTenRecordSchema,
  versionThree,
  versionTwo,
  type SettingsRecordResult,
} from './settings-record';
import { defaultTranslationCustomization } from './translation-customization';
import {
  defaultReplySuggestionMode,
  defaultTranslationPreferences,
} from './translation-preferences';

interface LegacyCustomization {
  readonly styleId: string;
  readonly customGuidance: string | null;
}

function migrateCustomization({ styleId, customGuidance }: LegacyCustomization): {
  readonly styleId: string;
  readonly customStyles: CustomStyle[];
} {
  if (styleId === 'custom' && customGuidance !== null && isValidCustomGuidance(customGuidance)) {
    const id = crypto.randomUUID();
    return { styleId: id, customStyles: [{ id, name: null, guidance: customGuidance }] };
  }
  return {
    styleId: styleId === 'custom' ? defaultTranslationCustomization.styleId : styleId,
    customStyles: [],
  };
}

/** Added in v12: eight new dedicated sites stay off and the emoji finder is opt-in. */
const v12PreferenceDefaults = {
  telegramEnabled: false,
  xEnabled: false,
  redditEnabled: false,
  tiktokEnabled: false,
  facebookEnabled: false,
  whatsappEnabled: false,
  youtubeEnabled: false,
  threadsEnabled: false,
  emojiFinderEnabled: false,
};

function upgradePreferences(
  legacy: LegacyCustomization & Record<string, unknown>,
  overrides: Record<string, unknown>,
): Record<string, unknown> {
  const {
    styleId,
    customGuidance,
    translatePageShortcut: _translate,
    undoPageShortcut: _undo,
    ...rest
  } = legacy;
  void _translate;
  void _undo;
  return {
    ...rest,
    replySuggestionsEnabled: false,
    replySuggestionMode: defaultReplySuggestionMode,
    ...v12PreferenceDefaults,
    ...overrides,
    ...migrateCustomization({ styleId, customGuidance }),
  };
}

export function readSettingsRecord(value: unknown): SettingsRecordResult {
  if (value === undefined) return { state: 'ready', record: initialRecord() };
  const current = settingsRecordSchema.safeParse(value);
  if (current.success) return { state: 'ready', record: current.data };
  if ((value as { schemaVersion?: unknown } | null)?.schemaVersion === settingsSchemaVersion) {
    return { state: 'error', code: 'SETTINGS_RECOVERY_REQUIRED' };
  }

  const legacy = legacyRecordSchema.safeParse(value);
  if (legacy.success) {
    return validateSettingsRecord({
      ...initialRecord(),
      revision: legacy.data.revision,
      preferences: { ...defaultTranslationPreferences, ...legacy.data.preferences },
    });
  }
  const v11 = versionElevenRecordSchema.safeParse(value);
  if (v11.success) {
    return validateSettingsRecord({
      ...v11.data,
      schemaVersion: settingsSchemaVersion,
      preferences: { ...v11.data.preferences, ...v12PreferenceDefaults },
    });
  }
  const v10 = versionTenRecordSchema.safeParse(value);
  if (v10.success) {
    return validateSettingsRecord({
      ...v10.data,
      schemaVersion: settingsSchemaVersion,
      preferences: {
        ...v10.data.preferences,
        ...v12PreferenceDefaults,
        replySuggestionsEnabled: false,
        replySuggestionMode: defaultReplySuggestionMode,
      },
    });
  }
  const v9 = versionNineRecordSchema.safeParse(value);
  if (v9.success) {
    return validateSettingsRecord({
      ...v9.data,
      schemaVersion: settingsSchemaVersion,
      preferences: upgradePreferences(v9.data.preferences, {}),
    });
  }
  const v8 = versionEightRecordSchema.safeParse(value);
  if (v8.success) {
    return validateSettingsRecord({
      ...v8.data,
      schemaVersion: settingsSchemaVersion,
      preferences: upgradePreferences(v8.data.preferences, { instagramEnabled: false }),
    });
  }
  const v7 = versionSevenRecordSchema.safeParse(value);
  if (v7.success) {
    return validateSettingsRecord({
      ...v7.data,
      schemaVersion: settingsSchemaVersion,
      preferences: upgradePreferences(v7.data.preferences, {
        instagramEnabled: false,
        experimentalContextEnabled: false,
      }),
    });
  }
  const v6 = versionSixRecordSchema.safeParse(value);
  if (v6.success) {
    return validateSettingsRecord({
      ...v6.data,
      schemaVersion: settingsSchemaVersion,
      preferences: upgradePreferences(v6.data.preferences, {
        instagramEnabled: false,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      }),
    });
  }
  const v5 = versionFiveRecordSchema.safeParse(value);
  if (v5.success) {
    return validateSettingsRecord({
      ...v5.data,
      schemaVersion: settingsSchemaVersion,
      preferences: upgradePreferences(v5.data.preferences, {
        instagramEnabled: false,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      }),
    });
  }
  const v4 = versionFour.safeParse(value);
  if (v4.success) {
    return validateSettingsRecord({
      ...v4.data,
      schemaVersion: settingsSchemaVersion,
      preferences: upgradePreferences(v4.data.preferences, {
        instagramEnabled: false,
        discordEnabled: false,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      }),
    });
  }
  const v2 = versionTwo.safeParse(value);
  const v3 = v2.success
    ? { ...v2.data, providerDisclosures: {} }
    : versionThree.safeParse(value).data;
  if (!v3) return validateSettingsRecord(value);
  const { styleId, customGuidance, ...base } = v3.preferences as Record<string, unknown>;
  void styleId;
  void customGuidance;
  return validateSettingsRecord({
    ...v3,
    schemaVersion: settingsSchemaVersion,
    preferences: {
      ...base,
      ...defaultTranslationCustomization,
      replySuggestionsEnabled: false,
      replySuggestionMode: defaultReplySuggestionMode,
      ...v12PreferenceDefaults,
      instagramEnabled: false,
      discordEnabled: false,
      selectionTranslation: false,
      experimentalContextEnabled: false,
    },
  });
}
