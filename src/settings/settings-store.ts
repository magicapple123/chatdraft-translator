import type { UiLocale } from './preferences';
import {
  describeProviderEndpoint,
  maxProviders,
  providerMutationSchema,
  type ProviderMutation,
} from './provider-record';
import {
  sameSettingsRecord,
  validateSettingsRecord,
  type ProviderDisclosure,
  type SettingsRecord,
  type SettingsRecordResult,
} from './settings-record';
import { readSettingsRecord } from './settings-migrations';
import {
  applyCustomStyleChange,
  customStyleChangeSchema,
  type CustomStyleChange,
} from './custom-styles';
import { hasValidStyleSelection } from './translation-customization';
import {
  canonicalTargetLanguage,
  preferencesPatchSchema,
  type PreferencesPatch,
} from './translation-preferences';

export interface SettingsStorage {
  read(): Promise<unknown>;
  write(record: SettingsRecord): Promise<void>;
}

export type SettingsRead = SettingsRecordResult | { state: 'error'; code: 'SETTINGS_UNAVAILABLE' };

export type SettingsMutation =
  SettingsRead | { state: 'error'; code: 'SETTINGS_CONFLICT' | 'SETTINGS_WRITE_UNCONFIRMED' };

export class SettingsStore {
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly storage: SettingsStorage) {}

  read(): Promise<SettingsRead> {
    return this.enqueue(() => this.readPersisted());
  }

  updateLocale(uiLocale: UiLocale, expectedRevision: number): Promise<SettingsMutation> {
    return this.updatePreferences({ uiLocale }, expectedRevision);
  }

  updatePreferences(input: PreferencesPatch, expectedRevision: number): Promise<SettingsMutation> {
    return this.change(expectedRevision, (record) => {
      const parsed = preferencesPatchSchema.safeParse(input);
      if (!parsed.success) return undefined;
      const patch = parsed.data;
      const base = record.preferences;
      const preferences: SettingsRecord['preferences'] = {
        uiLocale: patch.uiLocale ?? base.uiLocale,
        universalMode: patch.universalMode ?? base.universalMode,
        targetLanguage:
          patch.targetLanguage === undefined
            ? base.targetLanguage
            : patch.targetLanguage === null
              ? null
              : (canonicalTargetLanguage(patch.targetLanguage) ?? null),
        mode: patch.mode ?? base.mode,
        styleId: patch.styleId ?? base.styleId,
        customStyles: base.customStyles,
        contextLimits: patch.contextLimits ?? base.contextLimits,
        discordEnabled: patch.discordEnabled ?? base.discordEnabled,
        instagramEnabled: patch.instagramEnabled ?? base.instagramEnabled,
        telegramEnabled: patch.telegramEnabled ?? base.telegramEnabled,
        xEnabled: patch.xEnabled ?? base.xEnabled,
        redditEnabled: patch.redditEnabled ?? base.redditEnabled,
        tiktokEnabled: patch.tiktokEnabled ?? base.tiktokEnabled,
        facebookEnabled: patch.facebookEnabled ?? base.facebookEnabled,
        whatsappEnabled: patch.whatsappEnabled ?? base.whatsappEnabled,
        youtubeEnabled: patch.youtubeEnabled ?? base.youtubeEnabled,
        threadsEnabled: patch.threadsEnabled ?? base.threadsEnabled,
        selectionTranslation: patch.selectionTranslation ?? base.selectionTranslation,
        experimentalContextEnabled:
          patch.experimentalContextEnabled ?? base.experimentalContextEnabled,
        replySuggestionsEnabled: patch.replySuggestionsEnabled ?? base.replySuggestionsEnabled,
        replySuggestionMode: patch.replySuggestionMode ?? base.replySuggestionMode,
        emojiFinderEnabled: patch.emojiFinderEnabled ?? base.emojiFinderEnabled,
      };
      return hasValidStyleSelection(preferences) ? { ...record, preferences } : undefined;
    });
  }

  updateCustomStyle(
    change: CustomStyleChange,
    expectedRevision: number,
  ): Promise<SettingsMutation> {
    return this.change(expectedRevision, (record) => {
      const parsed = customStyleChangeSchema.safeParse(change);
      if (!parsed.success) return undefined;
      const updated = applyCustomStyleChange(record.preferences, parsed.data);
      if (!updated) return undefined;
      return {
        ...record,
        preferences: {
          ...record.preferences,
          styleId: updated.styleId,
          customStyles: updated.customStyles,
        },
      };
    });
  }

  updateProvider(update: ProviderMutation, expectedRevision: number): Promise<SettingsMutation> {
    return this.change(expectedRevision, (record) => {
      const parsed = providerMutationSchema.safeParse(update);
      if (!parsed.success) return undefined;
      const operation = parsed.data;
      const { providers, defaultProviderId } = record;
      if (operation.operation === 'add') {
        if (providers.length === maxProviders) return undefined;
        return {
          ...record,
          providers: [...providers, { ...operation.fields, id: crypto.randomUUID(), revision: 1 }],
        };
      }
      const current = providers.find(({ id }) => id === operation.id);
      if (!current) return undefined;
      if (operation.operation === 'select') return { ...record, defaultProviderId: current.id };
      const { [current.id]: disclosedEndpoint, ...otherDisclosures } = record.providerDisclosures;
      if (operation.operation === 'delete') {
        return {
          ...record,
          providers: providers.filter(({ id }) => id !== current.id),
          defaultProviderId: defaultProviderId === current.id ? null : defaultProviderId,
          providerDisclosures: otherDisclosures,
        };
      }
      const { name, baseUrl, model, apiKey = current.apiKey } = operation.fields;
      if (
        name === current.name &&
        baseUrl === current.baseUrl &&
        model === current.model &&
        apiKey === current.apiKey
      )
        return record;
      const edited = { ...current, name, baseUrl, model, apiKey, revision: current.revision + 1 };
      return {
        ...record,
        providers: providers.map((provider) => (provider === current ? edited : provider)),
        providerDisclosures:
          disclosedEndpoint === describeProviderEndpoint(baseUrl)
            ? record.providerDisclosures
            : otherDisclosures,
      };
    });
  }

  acknowledgeProvider(
    { providerId, providerRevision, endpoint }: ProviderDisclosure,
    expectedRevision: number,
  ): Promise<SettingsMutation> {
    return this.change(expectedRevision, (record) => {
      const provider = record.providers.find(({ id }) => id === providerId);
      if (
        !provider ||
        provider.revision !== providerRevision ||
        describeProviderEndpoint(provider.baseUrl) !== endpoint
      ) {
        return undefined;
      }
      return {
        ...record,
        providerDisclosures: { ...record.providerDisclosures, [providerId]: endpoint },
      };
    });
  }

  private change(
    expectedRevision: number,
    update: (record: SettingsRecord) => SettingsRecord | undefined,
  ): Promise<SettingsMutation> {
    return this.enqueue(async () => {
      const current = await this.readPersisted();
      if (current.state === 'error') return current;

      const { record } = current;
      if (record.revision !== expectedRevision) {
        return { state: 'error', code: 'SETTINGS_CONFLICT' };
      }
      const next = update(record);
      if (!next) return { state: 'error', code: 'SETTINGS_CONFLICT' };
      if (sameSettingsRecord(next, record)) return current;
      const candidate = validateSettingsRecord({ ...next, revision: record.revision + 1 });
      if (candidate.state === 'error') return candidate;

      try {
        await this.storage.write(candidate.record);
        const verified = validateSettingsRecord(await this.storage.read());
        if (verified.state === 'ready' && sameSettingsRecord(candidate.record, verified.record)) {
          return verified;
        }
      } catch {
        // A browser may persist a write before its acknowledgement is lost.
      }

      return { state: 'error', code: 'SETTINGS_WRITE_UNCONFIRMED' };
    });
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation);
    this.tail = result.catch(() => undefined);
    return result;
  }

  private async readPersisted(): Promise<SettingsRead> {
    try {
      return readSettingsRecord(await this.storage.read());
    } catch {
      return { state: 'error', code: 'SETTINGS_UNAVAILABLE' };
    }
  }
}
