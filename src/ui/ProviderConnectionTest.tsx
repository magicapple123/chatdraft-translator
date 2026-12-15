import { useEffect, useRef, useState } from 'react';

import type { MessageKey } from '../i18n/en';
import type { ProviderTestHandle } from '../runtime/settings-client';
import type { ProviderTestOutcome } from '../runtime/settings-protocol';

const failureMessages = {
  access: 'providerTestAccess',
  authentication: 'providerTestAuthentication',
  'rate-limit': 'providerTestRateLimit',
  timeout: 'providerTestTimeout',
  network: 'providerTestNetwork',
  service: 'providerTestService',
} as const satisfies Record<
  Extract<ProviderTestOutcome, { state: 'failed' }>['reason'],
  MessageKey
>;

interface ProviderConnectionTestProps {
  readonly providerId: string;
  readonly providerRevision: number;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  start(providerId: string, providerRevision: number): ProviderTestHandle;
}

export function ProviderConnectionTest({
  providerId,
  providerRevision,
  disabled,
  text,
  start,
}: ProviderConnectionTestProps) {
  const active = useRef<ProviderTestHandle | undefined>(undefined);
  const [outcome, setOutcome] = useState<ProviderTestOutcome>();
  const [running, setRunning] = useState(false);

  useEffect(
    () => () => {
      const handle = active.current;
      active.current = undefined;
      handle?.cancel();
    },
    [],
  );

  function test(): void {
    const handle = start(providerId, providerRevision);
    active.current = handle;
    setRunning(true);
    setOutcome(undefined);
    void handle.result.then((result) => {
      if (active.current !== handle) return;
      active.current = undefined;
      setRunning(false);
      setOutcome(result);
    });
  }

  const feedback = running
    ? 'providerTestRunning'
    : outcome?.state === 'succeeded'
      ? 'providerTestSuccess'
      : outcome?.state === 'cancelled'
        ? 'providerTestCancelled'
        : outcome?.state === 'failed'
          ? failureMessages[outcome.reason]
          : undefined;

  return (
    <div className="provider-test">
      <div className="provider-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={disabled || running}
          onClick={test}
        >
          {text('providerTestRun')}
        </button>
        {running && (
          <button type="button" onClick={() => active.current?.cancel()}>
            {text('universalCancel')}
          </button>
        )}
      </div>
      {feedback && (
        <p className="setting-note" role="status">
          {text(feedback)}
          {outcome?.state === 'succeeded' && (
            <span className="provider-test-latency">
              {text('providerTestLatency').replace('{ms}', String(outcome.latencyMs))}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
