import { useState } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import type { SettingsClient } from '../runtime/settings-client';
import type { PopupSettingsView } from '../runtime/settings-protocol';
import { isBuiltInStyleId } from '../settings/custom-styles';
import type { PreferencesPatch } from '../settings/translation-preferences';
import type { BuiltInStyleId } from '../translation/styles';
import { SettingRow } from './settings/settings-controls';
import { settingsDestinationUrl, type SettingsDestination } from './settings/settings-destination';
import { styleChoices, styleLabels, type StyleChoice } from './settings/style-choices';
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
    chosenCustomId ??
    (preferences
      ? savedIsCustom
        ? preferences.styleId
        : (preferences.customStyles[0]?.id ?? '')
      : '');

  async function apply(patch: PreferencesPatch): Promise<void> {
    if (saving || view?.state !== 'ready') return;
    setSaving(true);
    setError(undefined);
    const result = await client.updatePreferences(patch, view.revision);
    setSaving(false);
    if (result.state === 'error') setError(settingsErrorKeys[result.code]);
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
    setChosenChoice(next);
    if (next !== 'custom') {
      void apply({ styleId: next });
      return;
    }
    if (selectedCustomId) void apply({ styleId: selectedCustomId });
  }

  function chooseCustomStyle(id: string): void {
    setChosenCustomId(id);
    void apply({ styleId: id });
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
          <section className="popup-section">
            <h2>{text('translationStyle')}</h2>
            <div className="styles popup-styles" role="group" aria-label={text('translationStyle')}>
              {styleChoices.map((label) => (
                <button
                  key={label}
                  id={'popup-style-option-' + label}
                  type="button"
                  aria-pressed={choice === label}
                  disabled={saving}
                  onClick={() => chooseStyle(label)}
                >
                  {text(styleLabels[label])}
                </button>
              ))}
            </div>
            {choice === 'custom' && (
              <div className="popup-custom-style">
                {customStyles.length === 0 ? (
                  <p className="custom-style-empty">{text('popupNoCustomStyles')}</p>
                ) : (
                  <select
                    id="popup-custom-style"
                    aria-label={text('popupChooseCustomStyle')}
                    value={selectedCustomId}
                    disabled={saving}
                    onChange={(event) => chooseCustomStyle(event.currentTarget.value)}
                  >
                    {customStyles.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.name ?? text('customStyleUntitled')}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => void openDestination('custom-style')}
                >
                  {text('customStyleCreate')}
                </button>
              </div>
            )}
            <div className="preview popup-preview" hidden={builtInChoice === undefined}>
              <div className="bubble" lang={resolvedSample.language} dir="auto">
                {resolvedSample.text}
              </div>
              <span aria-hidden="true">→</span>
              <div className="bubble preview-output" lang={targetLanguage ?? undefined} dir="auto">
                {builtInChoice ?? ''}
              </div>
            </div>
            <small id="popup-style-note" className="popup-note">
              {builtInChoice !== undefined && resolvedSample.sameLanguage
                ? text('styleNoteSameLanguage')
                : builtInChoice !== undefined
                  ? text('styleNoteSample')
                  : choice === 'custom'
                    ? text('styleNoteCustom')
                    : text('styleNoteUnavailable')}
            </small>
          </section>
          <section className="popup-section">
            <h2>{text('popupProviderHeading')}</h2>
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
            <button
              type="button"
              className="link-button"
              id="popup-add-provider"
              onClick={() => void openDestination('providers')}
            >
              {text('popupAddProvider')}
            </button>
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
