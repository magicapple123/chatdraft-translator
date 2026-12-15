import type { MessageKey } from '../../i18n/en';
import type { TranslationSettingsView } from '../../runtime/settings-protocol';

type Preferences = TranslationSettingsView['preferences'];

export interface ContextStatusInput {
  readonly preferences: Pick<
    Preferences,
    'discordEnabled' | 'instagramEnabled' | 'experimentalContextEnabled' | 'contextLimits'
  >;
  readonly discordGranted: boolean;
  readonly instagramGranted: boolean;
}

export interface ContextStatus {
  readonly text: string;
  readonly shown: boolean;
  readonly siteActive: boolean;
  readonly contextActive: boolean;
}

export function contextStatus(
  { preferences, discordGranted, instagramGranted }: ContextStatusInput,
  text: (key: MessageKey) => string,
): ContextStatus {
  const discordActive = preferences.discordEnabled && discordGranted;
  const instagramActive = preferences.instagramEnabled && instagramGranted;
  const siteActive = discordActive || instagramActive;
  const limits = preferences.contextLimits;
  const contextActive =
    siteActive &&
    preferences.experimentalContextEnabled &&
    limits.messageCount > 0 &&
    limits.estimatedTokens > 0;
  if (!preferences.discordEnabled && !preferences.instagramEnabled) {
    return {
      text: text('contextStatusSitesOff'),
      shown: true,
      siteActive,
      contextActive,
    };
  }
  if (!siteActive) {
    return {
      text: text(
        preferences.discordEnabled && preferences.instagramEnabled
          ? 'contextStatusGrantMissing'
          : preferences.discordEnabled
            ? 'discordGrantMissing'
            : 'instagramGrantMissing',
      ),
      shown: true,
      siteActive,
      contextActive,
    };
  }
  if (!contextActive) {
    return {
      text: text('contextStatusDraftOnly'),
      shown: true,
      siteActive,
      contextActive,
    };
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
