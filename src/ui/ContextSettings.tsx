import { useEffect, useState } from 'react';

import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import { contextLimitsSchema } from '../settings/translation-customization';
import type { PreferencesPatch } from '../settings/translation-preferences';
import { maximumContextLimits } from '../translation/context-budget';
import { contextStatus } from './settings/context-status';
import { ReplySuggestionSettings } from './settings/ReplySuggestionSettings';
import { SettingGroup, SettingRow, SettingsSwitch } from './settings/settings-controls';
import { SiteMark } from './site-mark';

interface ContextSettingsProps {
  readonly preferences: TranslationSettingsView['preferences'];
  readonly discordGranted: boolean;
  readonly instagramGranted: boolean;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch, confirmation?: MessageKey): Promise<boolean>;
  onOpenSites(): void;
  onPendingChange?(dirty: boolean): void;
}

function asNumber(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value);
}

export function ContextSettings({
  preferences,
  discordGranted,
  instagramGranted,
  disabled,
  text,
  save,
  onOpenSites,
  onPendingChange,
}: ContextSettingsProps) {
  const saved = preferences.contextLimits;
  const [messageCount, setMessageCount] = useState(String(saved.messageCount));
  const [estimatedTokens, setEstimatedTokens] = useState(String(saved.estimatedTokens));
  const [saving, setSaving] = useState(false);
  const parsed = contextLimitsSchema.safeParse({
    messageCount: asNumber(messageCount),
    estimatedTokens: asNumber(estimatedTokens),
  });
  const valid = parsed.success;
  const dirty =
    messageCount !== String(saved.messageCount) ||
    estimatedTokens !== String(saved.estimatedTokens);
  const status = contextStatus({ preferences, discordGranted, instagramGranted }, text);
  const enabled = preferences.experimentalContextEnabled;
  const saveDisabled = disabled || saving || !enabled || !dirty || !valid;

  useEffect(() => {
    onPendingChange?.(dirty);
  }, [dirty, onPendingChange]);

  async function toggle(next: boolean): Promise<void> {
    if (disabled || saving) return;
    setSaving(true);
    await save({ experimentalContextEnabled: next });
    setSaving(false);
  }

  async function submitLimits(): Promise<void> {
    if (saveDisabled || !parsed.success) return;
    setSaving(true);
    await save({ contextLimits: parsed.data }, 'limitsSaved');
    setSaving(false);
  }

  function discard(): void {
    setMessageCount(String(saved.messageCount));
    setEstimatedTokens(String(saved.estimatedTokens));
    requestAnimationFrame(() => document.getElementById('experimental-context')?.focus());
  }

  return (
    <>
      <SettingGroup
        id="conversation-context-heading"
        title={text('contextHeading')}
        icon="chat"
        badge={text('experimentalBadge')}
      >
        <SettingRow
          htmlFor="experimental-context"
          label={text('contextIncludeMessages')}
          description={
            <span id="context-description">
              <span>{text('contextDescription')}</span>
              <span
                className="context-support"
                role="img"
                aria-label={text('contextSupportedSitesAria')}
              >
                <span className="context-support-label">{text('contextSupportedSitesLabel')}</span>
                <SiteMark site="discord" title={text('contextSiteDiscordTitle')} />
                <SiteMark site="instagram" title={text('contextSiteInstagramTitle')} />
              </span>
            </span>
          }
          control={
            <SettingsSwitch
              id="experimental-context"
              checked={enabled}
              aria-describedby="context-description"
              disabled={disabled || saving}
              onChange={(event) => void toggle(event.currentTarget.checked)}
            />
          }
        />
        <div className="status">
          <span id="context-status" role="status">
            {status.text}
          </span>
          <button
            id="context-site-link"
            type="button"
            hidden={status.siteActive}
            onClick={onOpenSites}
          >
            {text('contextSiteLink')}
          </button>
        </div>
        <form
          className="pair divide"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submitLimits();
          }}
        >
          <div className="pair-field">
            <label htmlFor="context-message-count">{text('contextMessageCount')}</label>
            <input
              id="context-message-count"
              type="number"
              inputMode="numeric"
              min={0}
              max={maximumContextLimits.messageCount}
              step={1}
              aria-label={text('contextMessageCount')}
              aria-invalid={!valid ? true : undefined}
              aria-describedby="context-limit-note context-message-count-range"
              value={messageCount}
              disabled={disabled || saving || !enabled}
              onChange={(event) => setMessageCount(event.currentTarget.value)}
            />
            <small id="context-message-count-range">0 – {maximumContextLimits.messageCount}</small>
          </div>
          <div className="pair-field">
            <label htmlFor="context-token-limit">{text('contextEstimatedTokens')}</label>
            <input
              id="context-token-limit"
              type="number"
              inputMode="numeric"
              min={0}
              max={maximumContextLimits.estimatedTokens}
              step={1}
              aria-label={text('contextEstimatedTokens')}
              aria-invalid={!valid ? true : undefined}
              aria-describedby="context-limit-note context-token-limit-range"
              value={estimatedTokens}
              disabled={disabled || saving || !enabled}
              onChange={(event) => setEstimatedTokens(event.currentTarget.value)}
            />
            <small id="context-token-limit-range">0 – 4,000</small>
          </div>
        </form>
        <div className="row style-footer">
          <small id="context-limit-note">
            {text(valid ? 'contextSettingsNote' : 'contextSettingsInvalid')}
          </small>
          <div className="actions">
            <button type="button" hidden={!dirty} disabled={disabled || saving} onClick={discard}>
              {text('discardChanges')}
            </button>
            <button
              id="save-context-limits"
              type="button"
              disabled={saveDisabled}
              onClick={() => void submitLimits()}
            >
              {text('saveContext')}
            </button>
          </div>
        </div>
      </SettingGroup>
      <ReplySuggestionSettings
        preferences={preferences}
        discordGranted={discordGranted}
        instagramGranted={instagramGranted}
        disabled={disabled}
        text={text}
        save={save}
      />
    </>
  );
}
