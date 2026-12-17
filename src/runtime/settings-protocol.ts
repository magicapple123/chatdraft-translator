import { z } from 'zod';

import { dedicatedSiteIds, type DedicatedSiteId } from '../dedicated-sites';
import { customStyleChangeSchema } from '../settings/custom-styles';
import {
  maxProviders,
  providerIdSchema,
  providerMutationSchema,
  providerSummarySchema,
  revisionSchema,
} from '../settings/provider-record';
import { providerDisclosureSchema } from '../settings/settings-record';
import {
  popupPreferencesViewSchema,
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
    kind: z.literal('settings.custom-style'),
    expectedRevision: revisionSchema,
    change: customStyleChangeSchema,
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
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.model-list.start'),
    listId: z.uuid(),
    baseUrl: z.string().min(1).max(2048),
    apiKey: z.string().min(1).max(4096),
  }),
  z.strictObject({ version, kind: z.literal('settings.model-list.cancel'), listId: z.uuid() }),
]);

const modelListOutcomeSchema = z.discriminatedUnion('state', [
  z.strictObject({
    state: z.literal('succeeded'),
    models: z.array(z.string().min(1).max(200)).max(500),
  }),
  z.strictObject({
    state: z.literal('failed'),
    reason: z.enum([
      'access',
      'authentication',
      'rate-limit',
      'timeout',
      'network',
      'service',
      'unsupported',
    ]),
  }),
  z.strictObject({ state: z.literal('cancelled') }),
]);

export type ModelListOutcome = z.infer<typeof modelListOutcomeSchema>;

const providerAccessViewSchema = z.union([
  z.strictObject({
    state: z.enum(['needs-disclosure', 'needs-grant', 'allowed']),
    origin: z.string().min(1).max(2070),
  }),
  z.strictObject({ state: z.literal('unavailable') }),
]);

const siteGrantsSchema = z.strictObject(
  Object.fromEntries(dedicatedSiteIds.map((site) => [site, z.boolean()])) as Record<
    DedicatedSiteId,
    z.ZodBoolean
  >,
);

const optionsTranslationViewSchema = z.strictObject({
  preferences: translationPreferencesViewSchema,
  providers: z.array(providerSummarySchema).max(maxProviders),
  defaultProviderId: providerIdSchema.nullable(),
  providerAccesses: z.record(providerIdSchema, providerAccessViewSchema).optional(),
  siteGrants: siteGrantsSchema.optional(),
});

/** Popup projection: no guidance, no site grants, no API keys. */
const popupTranslationViewSchema = z.strictObject({
  preferences: popupPreferencesViewSchema,
  providers: z.array(providerSummarySchema).max(maxProviders),
  defaultProviderId: providerIdSchema.nullable(),
  providerAccesses: z.record(providerIdSchema, providerAccessViewSchema).optional(),
});

const optionsReadyView = z.strictObject({
  state: z.literal('ready'),
  revision: revisionSchema,
  uiLocale: uiLocaleSchema,
  translation: optionsTranslationViewSchema.optional(),
});
const popupReadyView = z.strictObject({
  state: z.literal('ready'),
  revision: revisionSchema,
  uiLocale: uiLocaleSchema,
  translation: popupTranslationViewSchema,
});
const readyView = z.union([optionsReadyView, popupReadyView]);
const errorView = z.strictObject({
  state: z.literal('error'),
  code: z.enum([
    'SETTINGS_UNAVAILABLE',
    'SETTINGS_RECOVERY_REQUIRED',
    'SETTINGS_CONFLICT',
    'SETTINGS_WRITE_UNCONFIRMED',
  ]),
});
const viewSchema = z.union([readyView, errorView]);

export const settingsResponseSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...requestHeader, kind: z.literal('settings.result'), view: viewSchema }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.provider-test.result'),
    testId,
    outcome: providerTestOutcomeSchema,
  }),
  z.strictObject({
    ...requestHeader,
    kind: z.literal('settings.model-list.result'),
    listId: z.uuid(),
    outcome: modelListOutcomeSchema,
  }),
  z.strictObject({ version, kind: z.literal('settings.changed'), view: readyView }),
]);

export type SettingsRequest = z.infer<typeof settingsRequestSchema>;
export type SettingsResponse = z.infer<typeof settingsResponseSchema>;
export type SettingsView = z.infer<typeof viewSchema>;
export type ReadySettingsView = z.infer<typeof readyView>;
export type OptionsReadyView = z.infer<typeof optionsReadyView>;
export type PopupReadyView = z.infer<typeof popupReadyView>;
export type SettingsErrorView = z.infer<typeof errorView>;
export type OptionsSettingsView = OptionsReadyView | SettingsErrorView;
export type PopupSettingsView = PopupReadyView | SettingsErrorView;
export type ProviderAccessView = z.infer<typeof providerAccessViewSchema>;
export type SiteGrants = z.infer<typeof siteGrantsSchema>;
export type TranslationSettingsView = z.infer<typeof optionsTranslationViewSchema>;
export type PopupTranslationSettingsView = z.infer<typeof popupTranslationViewSchema>;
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
export interface ModelListHandle {
  readonly listId: string;
  readonly result: Promise<ModelListOutcome>;
  cancel(): void;
}

export function requestModelList(
  connect: () => SettingsPort,
  baseUrl: string,
  apiKey: string,
): ModelListHandle {
  const listId = crypto.randomUUID();
  let port: SettingsPort | undefined;
  let settled = false;
  let resolveResult: (outcome: ModelListOutcome) => void = () => undefined;
  const result = new Promise<ModelListOutcome>((resolve) => {
    resolveResult = resolve;
  });
  function finish(outcome: ModelListOutcome): void {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    resolveResult(outcome);
    try {
      port?.disconnect();
    } catch {
      // Port may already be closed.
    }
  }

  try {
    port = connect();
  } catch {
    finish({ state: 'failed', reason: 'service' });
    return { listId, result, cancel() {} };
  }
  const requestId = crypto.randomUUID();
  const timeout = setTimeout(() => finish({ state: 'failed', reason: 'timeout' }), 15_000);
  port.onMessage.addListener((payload) => {
    if (!payload || typeof payload !== 'object') return;
    const message = payload as {
      kind?: unknown;
      requestId?: unknown;
      listId?: unknown;
      outcome?: ModelListOutcome;
    };
    if (
      message.kind !== 'settings.model-list.result' ||
      message.requestId !== requestId ||
      message.listId !== listId ||
      !message.outcome
    ) {
      return;
    }
    finish(message.outcome);
  });
  port.onDisconnect.addListener(() => {
    if (!settled) finish({ state: 'failed', reason: 'network' });
  });
  try {
    port.postMessage({
      version: settingsProtocolVersion,
      requestId,
      kind: 'settings.model-list.start',
      listId,
      baseUrl,
      apiKey,
    });
  } catch {
    finish({ state: 'failed', reason: 'service' });
  }
  return {
    listId,
    result,
    cancel() {
      if (settled) return;
      try {
        port?.postMessage({
          version: settingsProtocolVersion,
          kind: 'settings.model-list.cancel',
          listId,
        });
      } catch {
        // Ignore a closed port; the worker aborts on disconnect.
      }
      finish({ state: 'cancelled' });
    },
  };
}
