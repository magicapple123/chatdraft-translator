import { ProviderError } from '../provider-errors';

const basePattern = /^https?:\/\/(?<authority>[^/]+)(?<prefix>\/[a-z0-9._~/-]*)?$/i;
const authorityPattern = /^(?<host>\[[0-9a-f:.]+\]|[a-z0-9.-]+)(?::[1-9][0-9]{0,4})?$/i;
const dnsPattern = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u;
const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);

export function resolveChatCompletionsEndpoint(baseUrl: string): URL {
  if (baseUrl.length > 2048 || /[\s\\?#]/u.test(baseUrl)) {
    throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
  }

  const { authority, prefix = '/' } = basePattern.exec(baseUrl)?.groups ?? {};
  const host = authority && authorityPattern.exec(authority)?.groups?.host;
  if (!host) {
    throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
  }

  let endpoint: URL;
  try {
    endpoint = new URL(baseUrl);
  } catch {
    throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
  }
  // Compare before trusting the host because URL parsing normalizes alternate IP spellings.
  if (
    host.toLowerCase() !== endpoint.hostname ||
    (!host.startsWith('[') &&
      !endpoint.hostname.split('.').every((label) => dnsPattern.test(label))) ||
    (endpoint.protocol === 'http:' && !loopback.has(host)) ||
    prefix !== endpoint.pathname ||
    prefix.includes('//') ||
    /(?:^|\/)chat\/completions(?:\/|$)/u.test(prefix)
  ) {
    throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
  }

  const apiPrefix = prefix.replace(/\/$/u, '') || '/v1';
  endpoint.pathname = apiPrefix + '/chat/completions';
  return endpoint;
}
