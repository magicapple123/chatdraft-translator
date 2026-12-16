import type { ChangeEvent } from 'react';

import type { MessageKey } from '../i18n/en';
import { localeLabelKeys } from '../i18n/messages';
import { uiLocales } from '../settings/preferences';
import { SettingGroup, SettingRow } from './settings/settings-controls';

export function DisplayLanguageSetting({
  locale,
  text,
  disabled,
  busy = false,
  onChange,
}: {
  locale: string;
  text(key: MessageKey): string;
  disabled: boolean;
  busy?: boolean;
  onChange(event: ChangeEvent<HTMLSelectElement>): void;
}) {
  return (
    <SettingGroup id="interface-heading" title={text('interfaceHeading')} icon="grid">
      <SettingRow
        htmlFor="display-language"
        label={text('languageLabel')}
        control={
          <select
            id="display-language"
            value={locale}
            disabled={disabled}
            aria-disabled={busy || undefined}
            onChange={onChange}
          >
            {uiLocales.map((value) => (
              <option key={value} value={value} lang={value}>
                {text(localeLabelKeys[value])}
              </option>
            ))}
          </select>
        }
      />
    </SettingGroup>
  );
}
