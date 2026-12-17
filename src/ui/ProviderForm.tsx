import { useEffect, useRef, useState, type FormEvent } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import {
  describeProviderEndpoint,
  providerMutationSchema,
  type ProviderMutation,
  type ProviderSummary,
} from '../settings/provider-record';
import {
  requestModelList,
  settingsPortName,
  type ModelListHandle,
  type ModelListOutcome,
  type SettingsPort,
} from '../runtime/settings-protocol';

interface ProviderFormProps {
  readonly provider: ProviderSummary | null;
  text(key: MessageKey): string;
  readonly disabled: boolean;
  save(change: ProviderMutation): Promise<boolean>;
  cancel(): void;
  onGrantedOrigin(origin: string): void;
}

function failureKey(reason: Extract<ModelListOutcome, { state: 'failed' }>['reason']): MessageKey {
  switch (reason) {
    case 'access':
      return 'providerModelFetchAccess';
    case 'authentication':
      return 'providerModelFetchAuthentication';
    case 'rate-limit':
      return 'providerModelFetchRateLimit';
    case 'timeout':
      return 'providerModelFetchTimeout';
    case 'network':
      return 'providerModelFetchNetwork';
    case 'unsupported':
      return 'providerModelFetchUnsupported';
    default:
      return 'providerModelFetchService';
  }
}

export function ProviderForm({
  provider,
  text,
  disabled,
  save,
  cancel,
  onGrantedOrigin,
}: ProviderFormProps) {
  const [name, setName] = useState(provider?.name ?? '');
  const [baseUrl, setBaseUrl] = useState(provider?.baseUrl ?? '');
  const [model, setModel] = useState(provider?.model ?? '');
  const [apiKey, setApiKey] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [modelMode, setModelMode] = useState<'input' | 'select'>('input');
  const [fetchMessage, setFetchMessage] = useState<{ key: MessageKey; error: boolean }>();
  const handleRef = useRef<ModelListHandle | null>(null);
  const endpoint = describeProviderEndpoint(baseUrl.trim());

  useEffect(
    () => () => {
      const handle = handleRef.current;
      handleRef.current = null;
      handle?.cancel();
    },
    [],
  );

  async function fetchModels(): Promise<void> {
    if (fetching || disabled) return;
    setFetchMessage(undefined);
    const trimmedBase = baseUrl.trim();
    const resolved = describeProviderEndpoint(trimmedBase);
    if (!resolved) {
      setFetchMessage({ key: 'providerModelFetchInvalidUrl', error: true });
      return;
    }
    if (!apiKey) {
      setFetchMessage({ key: 'providerModelFetchMissingKey', error: true });
      return;
    }
    const url = new URL(resolved);
    const origin = `${url.protocol}//${url.hostname}/*`;
    try {
      const granted = await browser.permissions.contains({ origins: [origin] });
      if (!granted) {
        const requested = await browser.permissions.request({ origins: [origin] });
        if (!requested) {
          setFetchMessage({ key: 'providerModelFetchPermissionDenied', error: true });
          return;
        }
        onGrantedOrigin(origin);
      }
    } catch {
      setFetchMessage({ key: 'providerModelFetchPermissionFailed', error: true });
      return;
    }
    setFetching(true);
    let handle: ModelListHandle;
    try {
      handle = requestModelList(
        () => browser.runtime.connect({ name: settingsPortName }) as unknown as SettingsPort,
        trimmedBase,
        apiKey,
      );
    } catch {
      setFetching(false);
      setFetchMessage({ key: 'providerModelFetchService', error: true });
      return;
    }
    handleRef.current = handle;
    const outcome = await handle.result;
    handleRef.current = null;
    setFetching(false);
    if (outcome.state === 'succeeded') {
      setModels(outcome.models);
      setModelMode(outcome.models.length > 0 ? 'select' : 'input');
      setFetchMessage({ key: 'providerModelFetchSuccess', error: false });
      return;
    }
    if (outcome.state === 'cancelled') {
      setFetchMessage({ key: 'providerModelFetchCancelled', error: true });
      return;
    }
    setFetchMessage({ key: failureKey(outcome.reason), error: true });
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (disabled) return;
    const data = { name, baseUrl, model };
    const change = providerMutationSchema.safeParse(
      provider
        ? {
            operation: 'edit',
            id: provider.id,
            fields: { ...data, ...(apiKey && { apiKey }) },
          }
        : { operation: 'add', fields: { ...data, apiKey } },
    );
    setInvalid(!change.success);
    if (!change.success) return;
    void save(change.data).then((ok) => {
      if (ok) setApiKey('');
    });
  }

  const successText =
    fetchMessage && !fetchMessage.error
      ? text(fetchMessage.key).replace('{count}', String(models.length))
      : fetchMessage
        ? text(fetchMessage.key)
        : '';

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
            value={name}
            placeholder={text('providerNamePlaceholder')}
            onChange={(event) => setName(event.currentTarget.value)}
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
            placeholder={text('providerBaseUrlPlaceholder')}
            onChange={(event) => setBaseUrl(event.currentTarget.value)}
          />
        </label>
        <div className="model-field">
          <label>
            {text('providerModel')}
            {modelMode === 'select' ? (
              <select
                name="model"
                aria-label={text('providerModelSelectAria')}
                value={models.includes(model) ? model : ''}
                onChange={(event) => setModel(event.currentTarget.value)}
              >
                <option value="" disabled>
                  {text('providerModel')}
                </option>
                {models.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name="model"
                required
                maxLength={200}
                value={model}
                placeholder={text('providerModelPlaceholder')}
                onChange={(event) => setModel(event.currentTarget.value)}
              />
            )}
          </label>
          <div className="model-field-actions">
            <button
              type="button"
              className="fetch-models-button"
              disabled={fetching}
              onClick={() => void fetchModels()}
            >
              {text(fetching ? 'providerFetchingModels' : 'providerFetchModels')}
            </button>
            {modelMode === 'select' && (
              <button type="button" className="link-button" onClick={() => setModelMode('input')}>
                {text('providerManualModel')}
              </button>
            )}
          </div>
          {fetchMessage && (
            <p
              className={
                fetchMessage.error
                  ? 'form-error model-fetch-feedback'
                  : 'setting-note model-fetch-feedback'
              }
              role={fetchMessage.error ? 'alert' : 'status'}
            >
              {successText}
            </p>
          )}
        </div>
        <label>
          {text('providerKey')}
          <input
            name="apiKey"
            type="password"
            required={!provider}
            maxLength={4096}
            autoComplete="new-password"
            value={apiKey}
            aria-describedby={provider ? 'provider-keep-key' : undefined}
            placeholder={text(provider ? 'providerKeyKeepPlaceholder' : 'providerKeyPlaceholder')}
            onChange={(event) => setApiKey(event.currentTarget.value)}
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
