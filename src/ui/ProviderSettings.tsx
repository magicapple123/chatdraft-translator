import { useState } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import type { ProviderTestHandle } from '../runtime/settings-client';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import {
  maxProviders,
  type ProviderMutation,
  type ProviderSummary,
} from '../settings/provider-record';
import type { ProviderDisclosure } from '../settings/settings-record';
import { ProviderForm } from './ProviderForm';
import { ProviderRow } from './ProviderRow';
import { SettingsDialog } from './settings/SettingsDialog';

interface ProviderSettingsProps {
  readonly settings: TranslationSettingsView;
  readonly revision: number;
  readonly disabled: boolean;
  readonly error?: string | undefined;
  text(key: MessageKey): string;
  save(change: ProviderMutation, expectedRevision: number): Promise<boolean>;
  acknowledge(disclosure: ProviderDisclosure, expectedRevision: number): Promise<boolean>;
  startTest(providerId: string, providerRevision: number): ProviderTestHandle;
}

type Editor = { readonly provider: ProviderSummary | null; readonly revision: number };

export function ProviderSettings({
  settings,
  revision,
  disabled,
  error,
  text,
  save,
  acknowledge,
  startTest,
}: ProviderSettingsProps) {
  const [editor, setEditor] = useState<Editor>();
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const [temporaryOrigins, setTemporaryOrigins] = useState<string[]>([]);
  const { providers, defaultProviderId } = settings;
  const savedProvider = editor?.provider;

  function openEditor(provider: ProviderSummary | null): void {
    setConfirmingRemoval(false);
    setEditor({ provider, revision });
  }

  async function releaseOrigins(origins: string[]): Promise<void> {
    const savedOrigins = new Set(
      providers.flatMap(({ endpoint }) => {
        try {
          const url = new URL(endpoint);
          return [`${url.protocol}//${url.hostname}/*`];
        } catch {
          return [];
        }
      }),
    );
    for (const origin of origins) {
      if (savedOrigins.has(origin)) continue;
      try {
        await browser.permissions.remove({ origins: [origin] });
      } catch {
        // Permission removal is best-effort after cancelling the form.
      }
    }
  }

  function closeEditor(saved = false): void {
    const origins = temporaryOrigins;
    setTemporaryOrigins([]);
    setConfirmingRemoval(false);
    setEditor(undefined);
    if (!saved && origins.length > 0) void releaseOrigins(origins);
  }

  async function removeProvider(): Promise<void> {
    if (!editor?.provider) return;
    const ok = await save({ operation: 'delete', id: editor.provider.id }, editor.revision);
    if (ok) closeEditor(true);
  }

  return (
    <section aria-labelledby="providers-title" className="providers-page">
      <h2 id="providers-title" tabIndex={-1} className="visually-hidden">
        {text('providerHeading')}
      </h2>
      <div className="provider-page-toolbar">
        <button
          id="add-provider"
          type="button"
          className="secondary-button"
          disabled={disabled || !!editor || providers.length >= maxProviders}
          onClick={() => openEditor(null)}
        >
          {text('providerAdd')}
        </button>
      </div>
      {providers.length === 0 && (
        <p className="setting-note provider-empty">{text('providerEmpty')}</p>
      )}
      {providers.length > 0 && !defaultProviderId && (
        <p className="setting-note provider-empty">{text('providerChooseDefault')}</p>
      )}
      {providers.length >= maxProviders && (
        <p className="setting-note provider-empty">{text('providerLimit')}</p>
      )}
      <ul className="provider-list">
        {providers.map((provider) => (
          <ProviderRow
            key={`${provider.id}:${provider.revision}`}
            provider={provider}
            access={settings.providerAccesses?.[provider.id]}
            isDefault={defaultProviderId === provider.id}
            disabled={disabled || !!editor}
            revision={revision}
            text={text}
            save={save}
            acknowledge={acknowledge}
            startTest={startTest}
            edit={() => openEditor(provider)}
          />
        ))}
      </ul>
      {providers.length > 0 && (
        <p className="provider-list-note setting-note">{text('providerTestNotice')}</p>
      )}
      <SettingsDialog
        open={editor !== undefined}
        title={text(savedProvider ? 'providerManage' : 'providerAdd')}
        closeLabel={text('universalClose')}
        wide
        error={error}
        onClose={closeEditor}
      >
        {editor && (
          <>
            <ProviderForm
              key={savedProvider?.id ?? 'new'}
              provider={savedProvider ?? null}
              text={text}
              disabled={disabled}
              cancel={() => closeEditor()}
              onGrantedOrigin={(origin) =>
                setTemporaryOrigins((current) =>
                  current.includes(origin) ? current : [...current, origin],
                )
              }
              save={async (change) => {
                const ok = await save(change, editor.revision);
                if (ok) closeEditor(true);
                return ok;
              }}
            />
            {savedProvider && (
              <div className="provider-removal">
                {confirmingRemoval ? (
                  <div
                    className="provider-confirm"
                    role="group"
                    aria-label={text('providerDelete')}
                  >
                    <p>{text('providerConfirmDelete')}</p>
                    <div className="actions">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setConfirmingRemoval(false)}
                      >
                        {text('cancelEdit')}
                      </button>
                      <button
                        type="button"
                        className="danger-button"
                        disabled={disabled}
                        onClick={() => void removeProvider()}
                      >
                        {text('providerConfirmRemove')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="danger-link"
                    disabled={disabled}
                    onClick={() => setConfirmingRemoval(true)}
                  >
                    {text('providerDelete')}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </SettingsDialog>
    </section>
  );
}
