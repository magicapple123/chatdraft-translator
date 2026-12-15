import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import type { SettingsCategory } from './settings/SettingsNav';

interface SetupGuidanceProps {
  readonly settings: TranslationSettingsView;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  onNavigate(category: SettingsCategory, targetId: string): void;
}

interface SetupStep {
  readonly message: MessageKey;
  readonly action: MessageKey;
  readonly category: SettingsCategory;
  readonly targetId: string;
}

function nextStep(settings: TranslationSettingsView): SetupStep | undefined {
  if (!settings.preferences.targetLanguage) {
    return {
      message: 'setupTarget',
      action: 'setupGoToTarget',
      category: 'language',
      targetId: 'target-language',
    };
  }
  if (!settings.defaultProviderId) {
    return {
      message: settings.providers.length === 0 ? 'setupAddProvider' : 'setupSelectProvider',
      action: 'setupGoToProviders',
      category: 'providers',
      targetId: settings.providers.length === 0 ? 'add-provider' : 'providers-title',
    };
  }
  const access = settings.providerAccesses?.[settings.defaultProviderId]?.state;
  if (access !== 'allowed') {
    return {
      message:
        access === 'needs-disclosure' || access === 'needs-grant'
          ? 'setupConfirmProvider'
          : 'setupReviewProvider',
      action: 'setupGoToDestination',
      category: 'providers',
      targetId: 'default-provider',
    };
  }
}

export function SetupGuidance({ settings, disabled, text, onNavigate }: SetupGuidanceProps) {
  const step = nextStep(settings);
  if (!step) return null;

  return (
    <section className="status setup-guidance" aria-label={text('setupHeading')}>
      <span>{text(step.message)}</span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onNavigate(step.category, step.targetId)}
      >
        {text(step.action)}
      </button>
    </section>
  );
}
