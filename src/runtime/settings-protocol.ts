import { z } from 'zod';

import {
  maxProviders,
  providerIdSchema,
  providerMutationSchema,
  providerSummarySchema,
  revisionSchema,
} from '../settings/provider-record';
import { providerDisclosureSchema } from '../settings/settings-record';
import {
  preferencesPatchSchema,
  translationPreferencesViewSchema,
  uiLocaleSchema,
} from '../settings/translation-preferences';

export const settingsPortName = 'chatdraft.settings';
export const settingsProtocolVersion = 1;

const version = z.literal(settingsProtocolVersion);
const requestId = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9-]+$/);
const requestHeader = { version, requestId };
const testId = z.uuid();
const providerTestOutcomeSchema = z.discriminatedUnion('state', [
  z.strictObject({
    state: z.literal('succeeded'),
    latencyMs: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  }),
  z.strictObject({
    state: z.literal('failed'),
    reason: z.enum(['access', 'authentication', 'rate-limit', 'timeout', 'network', 'service']),
  }),
  z.strictObject({ state: z.literal('cancelled') }),
]);

export const settingsRequestSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...requestHeader, kind: z.literal('settings.get') }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.update'),
    expectedRevision: revisionSchema,
    patch: preferencesPatchSchema,
  }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.provider'),
    expectedRevision: revisionSchema,
    change: providerMutationSchema,
  }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.provider.acknowledge'),
    expectedRevision: revisionSchema,
    disclosure: providerDisclosureSchema,
  }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.provider-test.start'),
    testId,
    providerId: providerIdSchema,
    providerRevision: revisionSchema,
  }),
  z.strictObject({ version, kind: z.literal('settings.provider-test.cancel'), testId }),
]);

const providerAccessViewSchema = z.union([
  z.strictObject({
    state: z.enum(['needs-disclosure', 'needs-grant', 'allowed']),
    origin: z.string().min(1).max(2070),
  }),
  z.strictObject({ state: z.literal('unavailable') }),
]);

const siteGrantsSchema = z.strictObject({
  discord: z.boolean(),
  instagram: z.boolean(),
});

const readyView = z.strictObject({
  state: z.literal('ready'),
  revision: revisionSchema,
  uiLocale: uiLocaleSchema,
  translation: z
    .strictObject({
      preferences: translationPreferencesViewSchema,
      providers: z.array(providerSummarySchema).max(maxProviders),
      defaultProviderId: providerIdSchema.nullable(),
      providerAccesses: z.record(providerIdSchema, providerAccessViewSchema).optional(),
      siteGrants: siteGrantsSchema.optional(),
    })
    .optional(),
});
const viewSchema = z.discriminatedUnion('state', [
  readyView,
  z.strictObject({
    state: z.literal('error'),
    code: z.enum([
      'SETTINGS_UNAVAILABLE',
      'SETTINGS_RECOVERY_REQUIRED',
      'SETTINGS_CONFLICT',
      'SETTINGS_WRITE_UNCONFIRMED',
    ]),
  }),
]);

export const settingsResponseSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...requestHeader, kind: z.literal('settings.result'), view: viewSchema }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.provider-test.result'),
    testId,
    outcome: providerTestOutcomeSchema,
  }),
  z.strictObject({ version, kind: z.literal('settings.changed'), view: readyView }),
]);

export type SettingsRequest = z.infer<typeof settingsRequestSchema>;
export type SettingsResponse = z.infer<typeof settingsResponseSchema>;
export type SettingsView = z.infer<typeof viewSchema>;
export type ProviderAccessView = z.infer<typeof providerAccessViewSchema>;
export type SiteGrants = z.infer<typeof siteGrantsSchema>;
export type TranslationSettingsView = NonNullable<
  Extract<SettingsView, { state: 'ready' }>['translation']
>;
export type SettingsErrorCode = Extract<SettingsView, { state: 'error' }>['code'];
export type ProviderTestOutcome = z.infer<typeof providerTestOutcomeSchema>;

interface SettingsSender {
  readonly id?: string | undefined;
  readonly url?: string | undefined;
  readonly origin?: string | undefined;
  readonly frameId?: number | undefined;
  readonly documentLifecycle?: string | undefined;
}

export interface SettingsPort {
  readonly name: string;
  readonly sender?: SettingsSender | undefined;
  readonly onMessage: { addListener(listener: (payload: unknown) => void): void };
  readonly onDisconnect: { addListener(listener: () => void): void };
  postMessage(message: SettingsRequest | SettingsResponse): void;
  disconnect(): void;
}
