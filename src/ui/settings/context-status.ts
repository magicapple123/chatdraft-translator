import {
  dedicatedSiteDefinitions,
  dedicatedSiteIds,
  type DedicatedSiteId,
  type DedicatedSitePreferenceKey,
} from '../../dedicated-sites';
import type { MessageKey } from '../../i18n/en';
import type { TranslationSettingsView } from '../../runtime/settings-protocol';
import { siteCopyKeys } from '../sites-copy';

type Preferences = TranslationSettingsView['preferences'];

export interface ContextStatusInput {
  readonly preferences: Pick<Preferences, 'experimentalContextEnabled' | 'contextLimits'> &
    Partial<Record<DedicatedSitePreferenceKey, boolean>>;
  readonly siteGrants: Partial<Record<DedicatedSiteId, boolean>>;
}

export interface ContextStatus {
  readonly text: string;
  readonly shown: boolean;
  readonly siteActive: boolean;
  readonly contextActive: boolean;
}

export function contextStatus(
  { preferences, siteGrants }: ContextStatusInput,
  text: (key: MessageKey) => string,
): ContextStatus {
  const enabled = dedicatedSiteIds.filter(
    (site) => preferences[dedicatedSiteDefinitions[site].preferenceKey] === true,
  );
  const active = enabled.filter((site) => siteGrants[site] === true);
  const siteActive = active.length > 0;
  const limits = preferences.contextLimits;
  const contextActive =
    siteActive &&
    preferences.experimentalContextEnabled &&
    limits.messageCount > 0 &&
    limits.estimatedTokens > 0;
  if (enabled.length === 0) {
    return { text: text('contextStatusSitesOff'), shown: true, siteActive, contextActive };
  }
  if (!siteActive) {
    const only = enabled.length === 1 ? enabled[0] : undefined;
    return {
      text: text(only ? siteCopyKeys[only].grantMissing : 'contextStatusGrantMissing'),
      shown: true,
      siteActive,
      contextActive,
    };
  }
  if (!contextActive) {
    return { text: text('contextStatusDraftOnly'), shown: true, siteActive, contextActive };
  }
  return {
    text: text('contextStatusActive')
      .replace('{messages}', String(limits.messageCount))
      .replace('{tokens}', String(limits.estimatedTokens)),
    shown: true,
    siteActive,
    contextActive,
  };
}
