import { useRef, useState } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import type { ProviderAccessView } from '../runtime/settings-protocol';
import type { ProviderSummary } from '../settings/provider-record';
import type { ProviderDisclosure } from '../settings/settings-record';
import { SettingRow } from './settings/settings-controls';

interface ProviderAccessProps {
  readonly provider: ProviderSummary;
  readonly access: ProviderAccessView;
  readonly disabled: boolean;
  acknowledge(disclosure: ProviderDisclosure): Promise<boolean>;
  text(key: MessageKey): string;
}

export function ProviderAccess({
  provider,
  access,
  disabled,
  acknowledge,
  text,
}: ProviderAccessProps) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<MessageKey>();
  const requesting = useRef(false);

  async function allow(trusted: boolean): Promise<void> {
    if (!trusted || requesting.current || disabled || access.state === 'unavailable') return;
    requesting.current = true;
    setPending(true);
    setFeedback(undefined);
    try {
      // Chromium requires the optional permission request to begin in the trusted Options click.
      const granted = await browser.permissions.request({ origins: [access.origin] });
      if (!granted) {
        setFeedback('providerAccessDenied');
        return;
      }
      const saved = await acknowledge({
        providerId: provider.id,
        providerRevision: provider.revision,
        endpoint: provider.endpoint,
      });
      if (!saved) setFeedback('providerAccessRetry');
    } catch {
      setFeedback('providerAccessRetry');
    } finally {
      requesting.current = false;
      setPending(false);
    }
  }

  const status =
    access.state === 'allowed'
      ? text('providerAccessAllowedShort')
      : access.state === 'unavailable'
        ? text('providerAccessUnavailable')
        : pending
          ? text('providerAccessPending')
          : text('providerAccessNotAuthorized');

  if (access.state === 'allowed' || access.state === 'unavailable') {
    return (
      <SettingRow
        label={text('providerAccessHeading')}
        control={
          <strong
            className={
              access.state === 'allowed' ? 'provider-access-allowed' : 'provider-access-unavailable'
            }
            title={access.state === 'allowed' ? text('providerAccessAllowed') : undefined}
            role="status"
          >
            {status}
          </strong>
        }
      />
    );
  }

  return (
    <div className="provider-access">
      <SettingRow
        label={text('providerAccessHeading')}
        control={<strong className="provider-access-needed">{status}</strong>}
      />
      <div className="provider-confirm">
        <p className="setting-note">{text('providerDisclosure')}</p>
        <p className="setting-note">{text('providerHostPermission')}</p>
        <div className="provider-access-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={disabled || pending}
            onClick={(event) => void allow(event.nativeEvent.isTrusted)}
          >
            {text(access.state === 'needs-grant' ? 'providerAccessRestore' : 'providerAccessAllow')}
          </button>
        </div>
        {(pending || feedback) && (
          <p className="setting-note" role="status">
            {text(feedback ?? 'providerAccessPending')}
          </p>
        )}
      </div>
    </div>
  );
}
