import { dedicatedSiteDefinitions, dedicatedSiteIds } from '../dedicated-sites';
import { describeProviderEndpoint } from '../settings/provider-record';
import type { SettingsRecord } from '../settings/settings-record';

export function readUniversalConfiguration(record: SettingsRecord) {
  const { defaultProviderId, preferences } = record;
  const provider = record.providers.find(({ id }) => id === defaultProviderId);
  const endpoint = provider && describeProviderEndpoint(provider.baseUrl);
  const sites = dedicatedSiteIds.map(
    (site) => preferences[dedicatedSiteDefinitions[site].preferenceKey],
  );
  const signature = JSON.stringify([
    preferences.universalMode,
    ...sites,
    preferences.contextLimits,
    preferences.mode,
    preferences.targetLanguage,
    preferences.selectionTranslation,
    preferences.experimentalContextEnabled,
    preferences.replySuggestionsEnabled,
    preferences.replySuggestionMode,
    preferences.emojiFinderEnabled,
    provider?.id,
    provider?.revision,
    provider && record.providerDisclosures[provider.id],
  ]);
  return { provider, endpoint, preferences, signature };
}
