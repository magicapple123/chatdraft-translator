import type { MessageKey } from '../i18n/en';
import type { ProviderTestHandle } from '../runtime/settings-client';
import type { ProviderAccessView } from '../runtime/settings-protocol';
import type { ProviderMutation, ProviderSummary } from '../settings/provider-record';
import type { ProviderDisclosure } from '../settings/settings-record';
import { ProviderAccess } from './ProviderAccess';
import { ProviderConnectionTest } from './ProviderConnectionTest';
import { SettingRow } from './settings/settings-controls';
import { SettingsIcon } from './settings/settings-icons';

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
      className="provider-item"
    >
      <SettingRow
        leading={
          <span className="tile">
            <SettingsIcon name="box" />
          </span>
        }
        label={provider.name}
        description={provider.model}
        control={
          isDefault ? (
            <strong className="provider-default-badge">{text('providerDefaultService')}</strong>
          ) : (
            <button
              type="button"
              className="inline-action"
              disabled={disabled}
              onClick={() => void save({ operation: 'select', id: provider.id }, revision)}
            >
              {text('providerUseDefault')}
            </button>
          )
        }
      />
      <SettingRow
        label={text('providerDestination')}
        control={
          <code className="provider-endpoint" dir="ltr">
            {provider.endpoint}
          </code>
        }
      />
      {access ? (
        <ProviderAccess
          key={provider.revision}
          provider={provider}
          access={access}
          disabled={disabled}
          acknowledge={(disclosure) => acknowledge(disclosure, revision)}
          text={text}
        />
      ) : (
        <SettingRow
          label={text('providerAccessHeading')}
          control={
            <span role="status" className="provider-access-unavailable">
              {text('providerAccessUnavailable')}
            </span>
          }
        />
      )}
      <div className="row provider-action-row">
        <div className="provider-test-slot">
          {access?.state === 'allowed' && (
            <ProviderConnectionTest
              providerId={provider.id}
              providerRevision={provider.revision}
              disabled={disabled}
              text={text}
              start={startTest}
            />
          )}
        </div>
        <div className="provider-manage">
          <button type="button" disabled={disabled} onClick={edit}>
            {text('providerManage')}
          </button>
        </div>
      </div>
      <p className="setting-note provider-test-note">{text('providerTestNotice')}</p>
    </li>
  );
}
