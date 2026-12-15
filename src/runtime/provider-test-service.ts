import { describeProviderEndpoint } from '../settings/provider-record';
import type { SettingsStore } from '../settings/settings-store';
import { ProviderError } from '../translation/provider-errors';
import { OpenAICompatibleProvider } from '../translation/openai/openai-compatible';
import type { ProviderDestination } from '../translation/provider';
import type { ProviderTestOutcome } from './settings-protocol';
import type { ProviderAccess } from './provider-access';

const testMessages = [
  {
    role: 'system',
    content:
      'This is a connection check. Reply with a short confirmation that the model is responding.',
  },
  { role: 'user', content: 'Confirm that this test request was received.' },
] as const;

const timeoutMs = 20_000;

export class ProviderTestService {
  private readonly provider: OpenAICompatibleProvider;

  constructor(
    private readonly store: SettingsStore,
    access: ProviderAccess,
    fetchRequest: typeof fetch = globalThis.fetch,
  ) {
    this.provider = new OpenAICompatibleProvider(
      (destination, signal) => access.authorizeSavedProvider(destination, signal),
      fetchRequest,
    );
  }

  async test(
    providerId: string,
    providerRevision: number,
    signal: AbortSignal,
  ): Promise<ProviderTestOutcome> {
    if (signal.aborted) return { state: 'cancelled' };
    const settings = await this.store.read();
    if (settings.state !== 'ready') return { state: 'failed', reason: 'service' };

    const saved = settings.record.providers.find(
      ({ id, revision }) => id === providerId && revision === providerRevision,
    );
    if (!saved) return { state: 'failed', reason: 'service' };
    const endpoint = describeProviderEndpoint(saved.baseUrl);
    if (!endpoint) return { state: 'failed', reason: 'service' };

    const destination: ProviderDestination = {
      configurationId: saved.id,
      configurationRevision: saved.revision,
      endpoint,
    };

    try {
      const startedAt = performance.now();
      const result = await this.provider.translate(
        {
          ...destination,
          baseUrl: saved.baseUrl,
          apiKey: saved.apiKey,
          model: saved.model,
          messages: testMessages,
        },
        { signal, timeoutMs },
      );
      return result.text.trim()
        ? {
            state: 'succeeded',
            latencyMs: Math.max(0, Math.round(performance.now() - startedAt)),
          }
        : { state: 'failed', reason: 'service' };
    } catch (error) {
      if (
        signal.aborted ||
        (error instanceof ProviderError && error.code === 'PROVIDER_CANCELLED')
      ) {
        return { state: 'cancelled' };
      }
      return { state: 'failed', reason: failureReason(error) };
    }
  }
}

function failureReason(
  error: unknown,
): Extract<ProviderTestOutcome, { state: 'failed' }>['reason'] {
  if (!(error instanceof ProviderError)) return 'service';
  switch (error.code) {
    case 'PROVIDER_DESTINATION_NOT_AUTHORIZED':
      return 'access';
    case 'PROVIDER_AUTHENTICATION_FAILED':
      return 'authentication';
    case 'PROVIDER_RATE_LIMITED':
      return 'rate-limit';
    case 'PROVIDER_TIMEOUT':
      return 'timeout';
    case 'PROVIDER_NETWORK_ERROR':
    case 'PROVIDER_STREAM_INTERRUPTED':
      return 'network';
    default:
      return 'service';
  }
}
