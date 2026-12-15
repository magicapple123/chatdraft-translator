import { useState } from 'react';

import type { DedicatedSiteId } from '../dedicated-sites';
import { requestSiteGrant } from '../runtime/site-access';
import { SettingRow, SettingsSwitch } from './settings/settings-controls';
import { SettingsIcon } from './settings/settings-icons';

interface SiteAccessProps {
  readonly site: DedicatedSiteId;
  readonly heading: string;
  readonly description: string;
  readonly enabled: boolean;
  readonly granted: boolean;
  readonly disabled: boolean;
  readonly deniedText: string;
  readonly restoreText: string;
  save(enabled: boolean): Promise<boolean>;
}

export function SiteAccess({
  site,
  heading,
  description,
  enabled,
  granted,
  disabled,
  deniedText,
  restoreText,
  save,
}: SiteAccessProps) {
  const [asking, setAsking] = useState(false);
  const [denied, setDenied] = useState(false);
  const busy = disabled || asking;

  async function toggle(next: boolean): Promise<void> {
    if (busy) return;
    setDenied(false);
    setAsking(true);
    try {
      if (!next) {
        await save(false);
        return;
      }
      if (granted || (await requestSiteGrant(site))) await save(true);
      else setDenied(true);
    } finally {
      setAsking(false);
    }
  }

  async function restore(): Promise<void> {
    if (busy) return;
    setDenied(false);
    setAsking(true);
    try {
      if (await requestSiteGrant(site)) await save(true);
      else setDenied(true);
    } finally {
      setAsking(false);
    }
  }

  return (
    <SettingRow
      htmlFor={`${site}-access`}
      leading={
        <span className="tile">
          <SettingsIcon name={site} />
        </span>
      }
      label={heading}
      description={<span id={`${site}-description`}>{description}</span>}
      control={
        <SettingsSwitch
          id={`${site}-access`}
          checked={enabled}
          aria-describedby={`${site}-description`}
          disabled={busy}
          onChange={(event) => void toggle(event.currentTarget.checked)}
        />
      }
    >
      {enabled && !granted && (
        <button
          id={`${site}-restore`}
          type="button"
          className="inline-action"
          disabled={busy}
          onClick={() => void restore()}
        >
          {restoreText}
        </button>
      )}
      {denied && (
        <p id={`${site}-access-feedback`} role="alert" className="form-error">
          {deniedText}
        </p>
      )}
    </SettingRow>
  );
}
