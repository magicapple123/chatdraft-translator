import { z } from 'zod';

import { defaultPreferences } from './preferences';
import { defaultTranslationCustomization } from './translation-customization';
import {
  describeProviderEndpoint,
  maxProviders,
  providerIdSchema,
  providerRecordSchema,
  revisionSchema,
} from './provider-record';
import {
  defaultTranslationPreferences,
  legacyTranslationPreferencesSchema,
  translationPreferencesSchema,
  uiLocaleSchema,
  versionFourPreferencesSchema,
  versionFivePreferencesSchema,
  versionSixPreferencesSchema,
  versionSevenPreferencesSchema,
  versionEightPreferencesSchema,
} from './translation-preferences';

const legacyRecordSchema = z.strictObject({
  schemaVersion: z.literal(1),
  revision: revisionSchema,
  preferences: z.strictObject({
    uiLocale: uiLocaleSchema,
    universalMode: z.boolean().default(defaultPreferences.universalMode),
  }),
});

const recordFields = {
  revision: revisionSchema,
  providers: z.array(providerRecordSchema).max(maxProviders),
  defaultProviderId: providerIdSchema.nullable(),
};

function hasValidProviderIds({
  providers,
  defaultProviderId,
}: {
  providers: readonly { id: string }[];
  defaultProviderId: string | null;
}): boolean {
  const ids = new Set(providers.map(({ id }) => id));
  return (
    ids.size === providers.length && (defaultProviderId === null || ids.has(defaultProviderId))
  );
}

const versionTwo = z
  .strictObject({
    schemaVersion: z.literal(2),
    ...recordFields,
    preferences: legacyTranslationPreferencesSchema,
  })
  .refine(hasValidProviderIds);

const endpointSchema = z.string().min(1).max(2070);
export const providerDisclosureSchema = z.strictObject({
  providerId: providerIdSchema,
  providerRevision: revisionSchema,
  endpoint: endpointSchema,
});

const disclosedFields = {
  ...recordFields,
  providerDisclosures: z.record(providerIdSchema, endpointSchema).transform((entries) => {
    return Object.fromEntries(
      Object.entries(entries).sort(([first], [second]) => first.localeCompare(second, 'en')),
    );
  }),
};

function hasValidDisclosures({
  providers,
  providerDisclosures,
}: {
  providers: readonly { id: string; baseUrl: string }[];
  providerDisclosures: Readonly<Record<string, string>>;
}): boolean {
  const destinations = new Map(
    providers.map(({ id, baseUrl }) => [id, describeProviderEndpoint(baseUrl)]),
  );
  return Object.entries(providerDisclosures).every(([id, endpoint]) => {
    return destinations.get(id) === endpoint;
  });
}

const versionThree = z
  .strictObject({
    schemaVersion: z.literal(3),
    ...disclosedFields,
    preferences: legacyTranslationPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
const versionFour = z
  .strictObject({
    schemaVersion: z.literal(4),
    ...disclosedFields,
    preferences: versionFourPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
const versionFiveRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(5),
    ...disclosedFields,
    preferences: versionFivePreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
const versionSixRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(6),
    ...disclosedFields,
    preferences: versionSixPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
const versionSevenRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(7),
    ...disclosedFields,
    preferences: versionSevenPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
const versionEightRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(8),
    ...disclosedFields,
    preferences: versionEightPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
const settingsRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(9),
    ...disclosedFields,
    preferences: translationPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);

export type SettingsRecord = z.infer<typeof settingsRecordSchema>;
export type ProviderDisclosure = z.infer<typeof providerDisclosureSchema>;
export type SettingsRecordResult =
  | { state: 'ready'; record: SettingsRecord }
  | { state: 'error'; code: 'SETTINGS_RECOVERY_REQUIRED' };

function initialRecord(): SettingsRecord {
  return {
    schemaVersion: 9,
    revision: 0,
    preferences: { ...defaultTranslationPreferences },
    providers: [],
    defaultProviderId: null,
    providerDisclosures: {},
  };
}

export function validateSettingsRecord(value: unknown): SettingsRecordResult {
  const parsed = settingsRecordSchema.safeParse(value);
  return parsed.success
    ? { state: 'ready', record: parsed.data }
    : { state: 'error', code: 'SETTINGS_RECOVERY_REQUIRED' };
}

export function readSettingsRecord(value: unknown): SettingsRecordResult {
  if (value === undefined) return { state: 'ready', record: initialRecord() };
  const legacy = legacyRecordSchema.safeParse(value);
  if (legacy.success) {
    return {
      state: 'ready',
      record: {
        ...initialRecord(),
        revision: legacy.data.revision,
        preferences: { ...defaultTranslationPreferences, ...legacy.data.preferences },
      },
    };
  }
  const v8 = versionEightRecordSchema.safeParse(value);
  if (v8.success) {
    return validateSettingsRecord({
      ...v8.data,
      schemaVersion: 9,
      preferences: { ...v8.data.preferences, instagramEnabled: false },
    });
  }
  const v7 = versionSevenRecordSchema.safeParse(value);
  if (v7.success) {
    return validateSettingsRecord({
      ...v7.data,
      schemaVersion: 9,
      preferences: {
        ...v7.data.preferences,
        instagramEnabled: false,
        experimentalContextEnabled: false,
      },
    });
  }
  const v6 = versionSixRecordSchema.safeParse(value);
  if (v6.success) {
    return validateSettingsRecord({
      ...v6.data,
      schemaVersion: 9,
      preferences: {
        ...v6.data.preferences,
        instagramEnabled: false,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      },
    });
  }
  const v5 = versionFiveRecordSchema.safeParse(value);
  if (v5.success) {
    return validateSettingsRecord({
      ...v5.data,
      schemaVersion: 9,
      preferences: {
        ...v5.data.preferences,
        instagramEnabled: false,
        translatePageShortcut: null,
        undoPageShortcut: null,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      },
    });
  }
  const v4 = versionFour.safeParse(value);
  if (v4.success) {
    return validateSettingsRecord({
      ...v4.data,
      schemaVersion: 9,
      preferences: {
        ...v4.data.preferences,
        instagramEnabled: false,
        discordEnabled: false,
        translatePageShortcut: null,
        undoPageShortcut: null,
        selectionTranslation: false,
        experimentalContextEnabled: false,
      },
    });
  }
  const v2 = versionTwo.safeParse(value);
  const v3 = v2.success
    ? { ...v2.data, providerDisclosures: {} }
    : versionThree.safeParse(value).data;
  if (!v3) return validateSettingsRecord(value);
  return validateSettingsRecord({
    ...v3,
    schemaVersion: 9,
    preferences: {
      ...v3.preferences,
      ...defaultTranslationCustomization,
      instagramEnabled: false,
      discordEnabled: false,
      translatePageShortcut: null,
      undoPageShortcut: null,
      selectionTranslation: false,
      experimentalContextEnabled: false,
    },
  });
}

/** Validated records use the same schema-defined field order. */
export function sameSettingsRecord(first: SettingsRecord, second: SettingsRecord): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
