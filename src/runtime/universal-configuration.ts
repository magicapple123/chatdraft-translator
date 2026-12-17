import { describeProviderEndpoint } from '../settings/provider-record';
import type { SettingsRecord } from '../settings/settings-record';

export function readUniversalConfiguration(record: SettingsRecord) {
  const { defaultProviderId, preferences } = record;
  const provider = record.providers.find(({ id }) => id === defaultProviderId);
  const endpoint = provider && describeProviderEndpoint(provider.baseUrl);
  const signature = JSON.stringify([
    preferences.universalMode,
    preferences.discordEnabled,
    preferences.instagramEnabled,
    preferences.contextLimits,
    preferences.mode,
    preferences.targetLanguage,
    preferences.selectionTranslation,
    preferences.experimentalContextEnabled,
    preferences.replySuggestionsEnabled,
    preferences.replySuggestionMode,
    provider?.id,
    provider?.revision,
    provider && record.providerDisclosures[provider.id],
  ]);
  return { provider, endpoint, preferences, signature };
}
