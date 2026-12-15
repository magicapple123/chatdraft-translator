export type ProviderErrorCode =
  | 'PROVIDER_INVALID_CONFIGURATION'
  | 'PROVIDER_DESTINATION_NOT_AUTHORIZED'
  | 'PROVIDER_CANCELLED'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_NETWORK_ERROR'
  | 'PROVIDER_AUTHENTICATION_FAILED'
  | 'PROVIDER_RATE_LIMITED'
  | 'PROVIDER_HTTP_ERROR'
  | 'PROVIDER_UNSUPPORTED_TRANSPORT'
  | 'PROVIDER_STREAM_INTERRUPTED'
  | 'PROVIDER_INVALID_RESPONSE'
  | 'PROVIDER_RESPONSE_TOO_LARGE'
  | 'PROVIDER_OUTPUT_INCOMPLETE'
  | 'PROVIDER_EMPTY_OUTPUT';

export class ProviderError extends Error {
  constructor(readonly code: ProviderErrorCode) {
    super(code);
    this.name = 'ProviderError';
  }
}

export function providerHttpError(status: number): ProviderError {
  switch (status) {
    case 401:
    case 403:
      return new ProviderError('PROVIDER_AUTHENTICATION_FAILED');
    case 408:
    case 504:
      return new ProviderError('PROVIDER_TIMEOUT');
    case 429:
      return new ProviderError('PROVIDER_RATE_LIMITED');
    default:
      return new ProviderError('PROVIDER_HTTP_ERROR');
  }
}
