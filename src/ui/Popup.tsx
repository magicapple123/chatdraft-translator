import { useState } from 'react';

import { localeLabelKeys } from '../i18n/messages';
import type { SettingsClient } from '../runtime/settings-client';
import { settingsErrorKeys, useSettings } from './use-settings';

interface PopupProps {
  client: SettingsClient;
  openOptions(): Promise<void>;
}

export function Popup({ client, openOptions }: PopupProps) {
  const { view, text } = useSettings(client, 'productName');
  const [openFailed, setOpenFailed] = useState(false);

  async function openSettings(): Promise<void> {
    try {
      setOpenFailed(false);
      await openOptions();
    } catch {
      setOpenFailed(true);
    }
  }

  return (
    <main className="popup-panel">
      <h1>{text('productName')}</h1>
      {view?.state === 'ready' ? (
        <dl className="preference-row">
          <dt>{text('languageLabel')}</dt>
          <dd lang={view.uiLocale}>{text(localeLabelKeys[view.uiLocale])}</dd>
        </dl>
      ) : (
        <p className="settings-feedback" role="status">
          {text(view ? settingsErrorKeys[view.code] : 'loadingSettings')}
        </p>
      )}
      <button type="button" className="primary-button" onClick={() => void openSettings()}>
        {text('openSettings')}
      </button>
      {openFailed && <p role="status">{text('openingSettingsFailed')}</p>}
    </main>
  );
}
