import { ProviderError, providerHttpError } from '../provider-errors';
import type {
  AuthorizeProviderDestination,
  CompletedTranslation,
  RequestControls,
  TranslationProvider,
  TranslationRequest,
} from '../provider';
import { readCompletedTranslation } from './completion';
import { resolveChatCompletionsEndpoint } from './endpoint';
import { createRequestDeadline } from './request-deadline';
import { readSse } from './sse';

// Leave time to report an error before the extension worker's fetch deadline.
const headerTimeoutMs = 25_000;

function requestBody(request: TranslationRequest): string {
  if (
    !request.configurationId.trim() ||
    !Number.isSafeInteger(request.configurationRevision) ||
    request.configurationRevision < 0 ||
    request.apiKey.length === 0 ||
    request.apiKey.length > 4096 ||
    /[^!-~]/u.test(request.apiKey) ||
    !request.model.trim() ||
    request.messages.length === 0
  ) {
    throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
  }

  const messages = request.messages.map(({ role, content }) => {
    if ((role !== 'system' && role !== 'user') || typeof content !== 'string') {
      throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
    }
    return { role, content };
  });
  return JSON.stringify({ model: request.model, messages, stream: true });
}

function cancelBody(response: Response | undefined): void {
  if (response?.body && !response.body.locked) {
    void response.body.cancel().catch(() => undefined);
  }
}

export class OpenAICompatibleProvider implements TranslationProvider {
  constructor(
    private readonly authorizeDestination: AuthorizeProviderDestination,
    private readonly fetchRequest: typeof fetch = globalThis.fetch,
  ) {}

  async translate(
    request: TranslationRequest,
    controls: RequestControls,
  ): Promise<CompletedTranslation> {
    const deadline = createRequestDeadline(controls.timeoutMs, controls.signal);
    let response: Response | undefined;
    try {
      deadline.check();
      const endpoint = resolveChatCompletionsEndpoint(request.baseUrl).href;
      const { apiKey, configurationId, configurationRevision } = request;
      const body = requestBody(request);

      let authorized: boolean;
      try {
        authorized = await deadline.run(() =>
          this.authorizeDestination(
            { endpoint, configurationId, configurationRevision },
            deadline.signal,
          ),
        );
      } catch {
        deadline.check();
        throw new ProviderError('PROVIDER_DESTINATION_NOT_AUTHORIZED');
      }
      if (authorized !== true) throw new ProviderError('PROVIDER_DESTINATION_NOT_AUTHORIZED');

      const fetchRequest = this.fetchRequest;
      let incoming: Response;
      try {
        incoming = await deadline.run(async () => {
          response = await fetchRequest(endpoint, {
            method: 'POST',
            headers: {
              Accept: 'text/event-stream',
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + apiKey,
            },
            body,
            signal: deadline.signal,
            credentials: 'omit',
            redirect: 'error',
            cache: 'no-store',
            referrerPolicy: 'no-referrer',
          });
          if (deadline.signal.aborted) cancelBody(response);
          return response;
        }, headerTimeoutMs);
      } catch {
        deadline.check();
        throw new ProviderError('PROVIDER_NETWORK_ERROR');
      }

      if (
        incoming.redirected ||
        (incoming.url !== '' && incoming.url !== endpoint) ||
        (incoming.status >= 300 && incoming.status < 400)
      ) {
        throw new ProviderError('PROVIDER_UNSUPPORTED_TRANSPORT');
      }
      if (!incoming.ok) throw providerHttpError(incoming.status);
      const mediaType = incoming.headers
        .get('content-type')
        ?.split(';', 1)[0]
        ?.trim()
        .toLowerCase();
      if (mediaType !== 'text/event-stream' || !incoming.body) {
        throw new ProviderError('PROVIDER_UNSUPPORTED_TRANSPORT');
      }

      const stream = readSse(incoming.body, deadline.signal);
      try {
        return await deadline.run(() =>
          readCompletedTranslation(stream, (progress) => {
            deadline.check();
            controls.onProgress?.(progress);
          }),
        );
      } catch (error) {
        deadline.check();
        if (error instanceof ProviderError) throw error;
        throw new ProviderError('PROVIDER_INVALID_RESPONSE');
      }
    } finally {
      deadline.dispose();
      cancelBody(response);
    }
  }
}
