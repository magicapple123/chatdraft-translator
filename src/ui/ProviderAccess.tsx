import { useRef, useState, type ReactNode } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import type { ProviderAccessView } from '../runtime/settings-protocol';
import type { ProviderSummary } from '../settings/provider-record';
import type { ProviderDisclosure } from '../settings/settings-record';

interface ProviderAccessProps {
  readonly provider: ProviderSummary;
  readonly access: ProviderAccessView;
  readonly disabled: boolean;
  acknowledge(disclosure: ProviderDisclosure): Promise<boolean>;
  text(key: MessageKey): string;
  testSlot?: ReactNode;
}

export function ProviderAccess({
  provider,
  access,
  disabled,
  acknowledge,
  text,
  testSlot,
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

  if (access.state === 'allowed' || access.state === 'unavailable') {
    const allowed = access.state === 'allowed';
    return (
      <div className="meta-row">
        <span className="meta-label">{text('providerAccessHeading')}</span>
        <span className="meta-value">
          <strong
            className={
              allowed
                ? 'access-status allowed provider-access-allowed'
                : 'provider-access-unavailable'
            }
            title={allowed ? text('providerAccessAllowed') : undefined}
            role="status"
          >
            {text(allowed ? 'providerAccessAllowedShort' : 'providerAccessUnavailable')}
          </strong>
          {testSlot}
        </span>
      </div>
    );
  }

  const status = pending ? text('providerAccessPending') : text('providerAccessNotAuthorized');

  return (
    <>
      <div className="meta-row">
        <span className="meta-label">{text('providerAccessHeading')}</span>
        <span className="meta-value">
          <strong className="access-status needed provider-access-needed">{status}</strong>
        </span>
      </div>
      <div className="provider-confirm">
        <p>{text('providerDisclosure')}</p>
        <p>{text('providerHostPermission')}</p>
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
    </>
  );
}
