import { dedicatedSiteIds, type DedicatedSiteId } from '../dedicated-sites';
import type { SettingsMutation } from '../settings/settings-store';
import { summarizeProvider } from '../settings/provider-record';
import type { ProviderAccess } from './provider-access';
import type {
  ProviderAccessView,
  SettingsRequest,
  SettingsView,
  SiteGrants,
} from './settings-protocol';

export type ParticipantRole = 'options' | 'popup';

const popupPatchFields = new Set(['targetLanguage', 'styleId']);

export function popupAllowsRequest(request: SettingsRequest): boolean {
  switch (request.kind) {
    case 'settings.get':
      return true;
    case 'settings.update':
      return Object.keys(request.patch).every((key) => popupPatchFields.has(key));
    case 'settings.provider':
      return request.change.operation === 'select';
    default:
      return false;
  }
}

export async function settingsView(
  result: SettingsMutation,
  role: ParticipantRole,
  access?: ProviderAccess,
  siteGrant?: (site: DedicatedSiteId) => Promise<boolean>,
): Promise<SettingsView> {
  if (result.state === 'error') return result;
  const {
    preferences: { uiLocale, ...translation },
    revision,
    providers,
    defaultProviderId,
  } = result.record;
  let providerAccesses: Record<string, ProviderAccessView> | undefined;
  if (access) {
    providerAccesses = {};
    for (const { id } of providers) {
      const state = await access.describeProvider(result.record, id);
      if (state) providerAccesses[id] = state;
    }
  }
  if (role === 'popup') {
    const { customStyles, ...rest } = translation;
    return {
      state: 'ready',
      revision,
      uiLocale,
      translation: {
        preferences: {
          ...rest,
          customStyles: customStyles.map(({ id, name }) => ({ id, name })),
        },
        providers: providers.map(summarizeProvider),
        defaultProviderId,
        ...(providerAccesses && { providerAccesses }),
      },
    };
  }
  let siteGrants: SiteGrants | undefined;
  if (siteGrant) {
    const granted = await Promise.all(
      dedicatedSiteIds.map(async (site) => (await siteGrant?.(site)) === true),
    );
    siteGrants = { discord: granted[0] === true, instagram: granted[1] === true };
  }
  return {
    state: 'ready',
    revision,
    uiLocale,
    translation: {
      preferences: translation,
      providers: providers.map(summarizeProvider),
      defaultProviderId,
      ...(providerAccesses && { providerAccesses }),
      ...(siteGrants && { siteGrants }),
    },
  };
}
