import { z } from 'zod';

import {
  defaultTranslationPreferences,
  translationPreferencesSchema,
  uiLocaleSchema,
  legacyTranslationPreferencesSchema,
  versionFivePreferencesSchema,
  versionFourPreferencesSchema,
  versionNinePreferencesSchema,
  versionSevenPreferencesSchema,
  versionSixPreferencesSchema,
  versionEightPreferencesSchema,
  versionElevenPreferencesSchema,
  versionTenPreferencesSchema,
} from './translation-preferences';
import {
  maxProviders,
  providerIdSchema,
  providerRecordSchema,
  revisionSchema,
} from './provider-record';
import { describeProviderEndpoint } from './provider-record';

// Legacy v1 records without an explicit value keep Universal Mode off.
export const legacyRecordSchema = z.strictObject({
  schemaVersion: z.literal(1),
  revision: revisionSchema,
  preferences: z.strictObject({
    uiLocale: uiLocaleSchema,
    universalMode: z.boolean().default(false),
  }),
});

const recordFields = {
  revision: revisionSchema,
  providers: z.array(providerRecordSchema).max(maxProviders),
  defaultProviderId: providerIdSchema.nullable(),
};

export function hasValidProviderIds({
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

export const versionTwo = z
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

export const versionThree = z
  .strictObject({
    schemaVersion: z.literal(3),
    ...disclosedFields,
    preferences: legacyTranslationPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
export const versionFour = z
  .strictObject({
    schemaVersion: z.literal(4),
    ...disclosedFields,
    preferences: versionFourPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
export const versionFiveRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(5),
    ...disclosedFields,
    preferences: versionFivePreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
export const versionSixRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(6),
    ...disclosedFields,
    preferences: versionSixPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
export const versionSevenRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(7),
    ...disclosedFields,
    preferences: versionSevenPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
export const versionEightRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(8),
    ...disclosedFields,
    preferences: versionEightPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);
export const versionNineRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(9),
    ...disclosedFields,
    preferences: versionNinePreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);

export const versionTenRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(10),
    ...disclosedFields,
    preferences: versionTenPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);

export const versionElevenRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(11),
    ...disclosedFields,
    preferences: versionElevenPreferencesSchema,
  })
  .refine(hasValidProviderIds)
  .refine(hasValidDisclosures);

export const settingsSchemaVersion = 12;

export const settingsRecordSchema = z
  .strictObject({
    schemaVersion: z.literal(settingsSchemaVersion),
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

export function initialRecord(): SettingsRecord {
  return {
    schemaVersion: settingsSchemaVersion,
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

/** Validated records use the same schema-defined field order. */
export function sameSettingsRecord(first: SettingsRecord, second: SettingsRecord): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
