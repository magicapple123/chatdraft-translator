import type { MessageKey } from '../../i18n/en';
import type { TranslationSettingsView } from '../../runtime/settings-protocol';

type Preferences = TranslationSettingsView['preferences'];

export interface ContextStatusInput {
  readonly preferences: Pick<
    Preferences,
    'discordEnabled' | 'experimentalContextEnabled' | 'contextLimits'
  >;
  readonly discordGranted: boolean;
}

export interface ContextStatus {
  readonly text: string;
  readonly shown: boolean;
  readonly discordActive: boolean;
  readonly contextActive: boolean;
}

export function contextStatus(
  { preferences, discordGranted }: ContextStatusInput,
  text: (key: MessageKey) => string,
): ContextStatus {
  const discordActive = preferences.discordEnabled && discordGranted;
  const limits = preferences.contextLimits;
  const contextActive =
    discordActive &&
    preferences.experimentalContextEnabled &&
    limits.messageCount > 0 &&
    limits.estimatedTokens > 0;
  if (!preferences.discordEnabled) {
    return {
      text: text('contextStatusDiscordOff'),
      shown: true,
      discordActive,
      contextActive,
    };
  }
  if (!discordGranted) {
    return {
      text: text('discordGrantMissing'),
      shown: true,
      discordActive,
      contextActive,
    };
  }
  if (!contextActive) {
    return {
      text: text('contextStatusDraftOnly'),
      shown: true,
      discordActive,
      contextActive,
    };
  }
  return {
    text: text('contextStatusActive')
      .replace('{messages}', String(limits.messageCount))
      .replace('{tokens}', String(limits.estimatedTokens)),
    shown: true,
    discordActive,
    contextActive,
  };
}
