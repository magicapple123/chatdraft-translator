import type { MessageKey } from '../i18n/en';
import type { ProviderTestHandle } from '../runtime/settings-client';
import type { ProviderAccessView } from '../runtime/settings-protocol';
import type { ProviderMutation, ProviderSummary } from '../settings/provider-record';
import type { ProviderDisclosure } from '../settings/settings-record';
import { ProviderAccess } from './ProviderAccess';
import { ProviderConnectionTest } from './ProviderConnectionTest';
import { ProviderIcon } from './provider-icons';

interface ProviderRowProps {
  readonly provider: ProviderSummary;
  readonly access: ProviderAccessView | undefined;
  readonly isDefault: boolean;
  readonly disabled: boolean;
  readonly revision: number;
  text(key: MessageKey): string;
  save(change: ProviderMutation, expectedRevision: number): Promise<boolean>;
  acknowledge(disclosure: ProviderDisclosure, expectedRevision: number): Promise<boolean>;
  startTest(providerId: string, providerRevision: number): ProviderTestHandle;
  edit(): void;
}

export function ProviderRow({
  provider,
  access,
  isDefault,
  disabled,
  revision,
  text,
  save,
  acknowledge,
  startTest,
  edit,
}: ProviderRowProps) {
  return (
    <li
      aria-label={provider.name}
      id={isDefault ? 'default-provider' : undefined}
      tabIndex={isDefault ? -1 : undefined}
      className="provider-item provider-card"
    >
      <div className="provider-head">
        <ProviderIcon baseUrl={provider.baseUrl} />
        <div className="provider-id">
          <div className="provider-name-line">
            <strong className="provider-name">{provider.name}</strong>
            {isDefault && (
              <span className="badge-default provider-default-badge">
                {text('providerDefaultService')}
              </span>
            )}
          </div>
          <p className="provider-model">{provider.model}</p>
        </div>
        <div className="provider-head-actions">
          {!isDefault && (
            <button
              type="button"
              className="text-action"
              disabled={disabled}
              onClick={() => void save({ operation: 'select', id: provider.id }, revision)}
            >
              {text('providerUseDefault')}
            </button>
          )}
          <button type="button" className="secondary-button" disabled={disabled} onClick={edit}>
            {text('providerManage')}
          </button>
        </div>
      </div>
      <div className="provider-meta">
        <div className="meta-row">
          <span className="meta-label">{text('providerDestination')}</span>
          <span className="meta-value">
            <code className="provider-endpoint" dir="ltr">
              {provider.endpoint}
            </code>
          </span>
        </div>
        {access ? (
          <ProviderAccess
            key={provider.revision}
            provider={provider}
            access={access}
            disabled={disabled}
            acknowledge={(disclosure) => acknowledge(disclosure, revision)}
            text={text}
            testSlot={
              access.state === 'allowed' ? (
                <ProviderConnectionTest
                  providerId={provider.id}
                  providerRevision={provider.revision}
                  disabled={disabled}
                  text={text}
                  start={startTest}
                />
              ) : undefined
            }
          />
        ) : (
          <div className="meta-row">
            <span className="meta-label">{text('providerAccessHeading')}</span>
            <span className="meta-value">
              <span role="status" className="provider-access-unavailable">
                {text('providerAccessUnavailable')}
              </span>
            </span>
          </div>
        )}
      </div>
    </li>
  );
}
