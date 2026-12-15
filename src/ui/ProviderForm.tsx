import { useState, type FormEvent } from 'react';

import type { MessageKey } from '../i18n/en';
import {
  describeProviderEndpoint,
  providerMutationSchema,
  type ProviderMutation,
  type ProviderSummary,
} from '../settings/provider-record';

interface ProviderFormProps {
  readonly provider: ProviderSummary | null;
  readonly text: (key: MessageKey) => string;
  readonly disabled: boolean;
  save(change: ProviderMutation): Promise<boolean>;
  cancel(): void;
}

export function ProviderForm({ provider, text, disabled, save, cancel }: ProviderFormProps) {
  const [baseUrl, setBaseUrl] = useState(provider?.baseUrl ?? '');
  const [invalid, setInvalid] = useState(false);
  const endpoint = describeProviderEndpoint(baseUrl.trim());

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (disabled) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const key = String(fields.get('apiKey') ?? '');
    const data = { name: fields.get('name'), baseUrl, model: fields.get('model') };
    const change = providerMutationSchema.safeParse(
      provider
        ? {
            operation: 'edit',
            id: provider.id,
            fields: { ...data, ...(key && { apiKey: key }) },
          }
        : { operation: 'add', fields: { ...data, apiKey: key } },
    );
    setInvalid(!change.success);
    if (!change.success) return;
    void save(change.data);
    const keyField = form.elements.namedItem('apiKey');
    if (keyField instanceof HTMLInputElement) keyField.value = '';
  }

  return (
    <form
      className="provider-form"
      aria-label={text(provider ? 'providerManage' : 'providerAdd')}
      autoComplete="off"
      onSubmit={submit}
    >
      <fieldset disabled={disabled}>
        <legend className="visually-hidden">
          {text(provider ? 'providerManage' : 'providerAdd')}
        </legend>
        <label>
          {text('providerName')}
          <input
            name="name"
            required
            maxLength={100}
            autoFocus
            data-autofocus
            defaultValue={provider?.name}
          />
        </label>
        <label>
          {text('providerBaseUrl')}
          <input
            name="baseUrl"
            required
            maxLength={2048}
            inputMode="url"
            spellCheck={false}
            dir="ltr"
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.currentTarget.value)}
          />
        </label>
        <label>
          {text('providerModel')}
          <input name="model" required maxLength={200} defaultValue={provider?.model} />
        </label>
        <label>
          {text('providerKey')}
          <input
            name="apiKey"
            type="password"
            required={!provider}
            maxLength={4096}
            autoComplete="new-password"
            aria-describedby={provider ? 'provider-keep-key' : undefined}
          />
        </label>
        {provider && (
          <p id="provider-keep-key" className="setting-note">
            {text('providerKeepKey')}
          </p>
        )}
        {endpoint && (
          <p className="provider-endpoint-preview">
            <span>{text('providerDestination')}</span>
            <code dir="ltr">{endpoint}</code>
          </p>
        )}
        <p className="setting-note">{text('providerDisclosure')}</p>
        {invalid && (
          <p className="form-error" role="alert">
            {text('providerInvalid')}
          </p>
        )}
        <div className="actions dialog-actions">
          <button type="button" onClick={cancel}>
            {text('cancelEdit')}
          </button>
          <button type="submit" className="primary">
            {text('saveProvider')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
