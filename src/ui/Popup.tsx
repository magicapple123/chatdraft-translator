import { useState } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import type { SettingsClient } from '../runtime/settings-client';
import type { PopupSettingsView } from '../runtime/settings-protocol';
import { isBuiltInStyleId } from '../settings/custom-styles';
import type { PreferencesPatch } from '../settings/translation-preferences';
import type { BuiltInStyleId } from '../translation/styles';
import { PopupStyleSection } from './PopupStyleSection';
import { SettingRow } from './settings/settings-controls';
import { settingsDestinationUrl, type SettingsDestination } from './settings/settings-destination';
import type { StyleChoice } from './settings/style-choices';
import { resolveStyleSample, styleSample } from './settings/style-samples';
import { TARGET_LANGUAGES } from './settings/target-languages';
import { settingsErrorKeys, useSettings } from './use-settings';

interface PopupProps {
  client: SettingsClient;
  openOptions(): Promise<void>;
}

export function Popup({ client, openOptions }: PopupProps) {
  const { locale, view, text } = useSettings<PopupSettingsView>(client, 'productName');
  const [openFailed, setOpenFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [chosenChoice, setChosenChoice] = useState<StyleChoice | null>(null);
  const [chosenCustomId, setChosenCustomId] = useState<string | null>(null);
  const [error, setError] = useState<MessageKey>();
  const ready = view?.state === 'ready' ? view : undefined;
  const translation = ready?.translation;
  const preferences = translation?.preferences;

  const savedIsCustom = preferences ? !isBuiltInStyleId(preferences.styleId) : false;
  const savedChoice: StyleChoice = preferences
    ? savedIsCustom
      ? 'custom'
      : (preferences.styleId as BuiltInStyleId)
    : 'natural';
  const choice = chosenChoice ?? savedChoice;
  const selectedCustomId =
    chosenCustomId ?? (preferences && savedIsCustom ? preferences.styleId : '');
  const styleDirty =
    chosenChoice !== null && chosenChoice !== 'custom' && chosenChoice !== savedChoice;

  async function apply(patch: PreferencesPatch): Promise<boolean> {
    if (saving || view?.state !== 'ready') return false;
    setSaving(true);
    setError(undefined);
    const result = await client.updatePreferences(patch, view.revision);
    setSaving(false);
    if (result.state === 'error') {
      setError(settingsErrorKeys[result.code]);
      return false;
    }
    return true;
  }

  async function selectProvider(providerId: string): Promise<void> {
    if (saving || view?.state !== 'ready' || !providerId) return;
    setSaving(true);
    setError(undefined);
    const result = await client.updateProvider(
      { operation: 'select', id: providerId },
      view.revision,
    );
    setSaving(false);
    if (result.state === 'error') setError(settingsErrorKeys[result.code]);
  }

  async function openSettings(): Promise<void> {
    try {
      setOpenFailed(false);
      await openOptions();
    } catch {
      setOpenFailed(true);
    }
  }

  async function openDestination(destination: SettingsDestination): Promise<void> {
    try {
      await browser.tabs.create({ url: settingsDestinationUrl(destination) });
    } catch {
      setError('openingSettingsFailed');
    }
  }

  function chooseStyle(next: StyleChoice): void {
    setChosenCustomId(null);
    if (next !== 'custom') {
      setChosenChoice(next);
      return;
    }
    setChosenChoice('custom');
  }

  async function chooseCustomStyle(id: string): Promise<void> {
    if (!id) return;
    setChosenCustomId(id);
    if (id === preferences?.styleId) return;
    const ok = await apply({ styleId: id });
    if (ok) {
      setChosenChoice(null);
      setChosenCustomId(null);
    } else {
      setChosenCustomId(null);
    }
  }

  async function saveStyle(): Promise<void> {
    if (!styleDirty || chosenChoice === null) return;
    const ok = await apply({ styleId: chosenChoice });
    if (ok) setChosenChoice(null);
  }

  function discardStyle(): void {
    setChosenChoice(null);
    setChosenCustomId(null);
  }

  const names = new Intl.DisplayNames([locale], { type: 'language' });
  const targetLanguage = preferences?.targetLanguage ?? null;
  const targets = [
    ...new Set(targetLanguage ? [...TARGET_LANGUAGES, targetLanguage] : TARGET_LANGUAGES),
  ]
    .map((value) => ({ value, label: names.of(value) ?? value }))
    .sort((first, second) => first.label.localeCompare(second.label, locale));
  const builtInChoice = choice === 'custom' ? undefined : styleSample(targetLanguage, choice);
  const resolvedSample = resolveStyleSample(targetLanguage);
  const customStyles = preferences?.customStyles ?? [];
  const selectedProvider = translation?.providers.find(
    ({ id }) => id === translation.defaultProviderId,
  );
  const access = selectedProvider
    ? translation?.providerAccesses?.[selectedProvider.id]
    : undefined;
  const errorKey = error ?? (view?.state === 'error' ? settingsErrorKeys[view.code] : undefined);

  return (
    <main className="popup-panel" lang={locale}>
      <h1>{text('productName')}</h1>
      {ready && preferences && translation ? (
        <>
          <section className="popup-section">
            <SettingRow
              htmlFor="popup-target-language"
              label={text('targetLanguage')}
              control={
                <select
                  id="popup-target-language"
                  value={targetLanguage ?? ''}
                  disabled={saving}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    if (value) void apply({ targetLanguage: value });
                  }}
                >
                  <option value="" disabled>
                    {text('chooseTargetLanguage')}
                  </option>
                  {targets.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              }
            />
          </section>
          <PopupStyleSection
            choice={choice}
            customStyles={customStyles}
            selectedCustomId={selectedCustomId}
            targetLanguage={targetLanguage}
            builtInChoice={builtInChoice}
            resolvedSample={resolvedSample}
            styleDirty={styleDirty}
            saving={saving}
            text={text}
            onChoose={chooseStyle}
            onChooseCustom={(id) => void chooseCustomStyle(id)}
            onSave={() => void saveStyle()}
            onDiscard={discardStyle}
            onCreateCustom={() => void openDestination('custom-style')}
          />
          <section className="popup-section">
            <div className="popup-section-head">
              <h2>{text('popupProviderHeading')}</h2>
              <button
                type="button"
                className="link-button"
                id="popup-add-provider"
                onClick={() => void openDestination('providers')}
              >
                {text('popupAddProvider')}
              </button>
            </div>
            {translation.providers.length === 0 ? (
              <p className="popup-note">{text('providerEmpty')}</p>
            ) : (
              <select
                id="popup-provider-select"
                aria-label={text('popupProviderHeading')}
                value={translation.defaultProviderId ?? ''}
                disabled={saving}
                onChange={(event) => void selectProvider(event.currentTarget.value)}
              >
                {translation.providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name} · {provider.model}
                  </option>
                ))}
              </select>
            )}
            {selectedProvider && access && (
              <p className="popup-access">
                <span
                  className={access.state === 'allowed' ? 'dot ok' : 'dot warn'}
                  aria-hidden="true"
                />
                {text(
                  access.state === 'allowed'
                    ? 'providerAccessAllowedShort'
                    : 'providerAccessNotAuthorized',
                )}
              </p>
            )}
          </section>
        </>
      ) : (
        <p className="settings-feedback" role="status">
          {text(view ? (errorKey ?? 'loadingSettings') : 'loadingSettings')}
        </p>
      )}
      {errorKey && ready && (
        <p className="settings-feedback" role="alert">
          {text(errorKey)}
        </p>
      )}
      <button
        type="button"
        className="primary-button popup-open-settings"
        onClick={() => void openSettings()}
      >
        {text('openSettings')}
      </button>
      <p className="popup-note">{text('popupOpenSettingsHint')}</p>
      {openFailed && <p role="status">{text('openingSettingsFailed')}</p>}
    </main>
  );
}
