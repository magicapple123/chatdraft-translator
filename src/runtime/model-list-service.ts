import { describeProviderEndpoint } from '../settings/provider-record';
import type { ModelListOutcome } from './settings-protocol';

interface ModelListPermissions {
  contains(permissions: { origins: string[] }): Promise<boolean>;
}

interface ModelListDependencies {
  readonly permissions?: ModelListPermissions | undefined;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly maxBytes?: number;
  readonly maxModels?: number;
}

const defaultMaxBytes = 512 * 1024;
const defaultMaxModels = 500;
const defaultTimeoutMs = 10_000;

export interface ModelsEndpoint {
  readonly url: URL;
  readonly origin: string;
}

export function deriveModelsEndpoint(baseUrl: string): ModelsEndpoint | undefined {
  const endpoint = describeProviderEndpoint(baseUrl);
  if (!endpoint) return undefined;
  const url = new URL(endpoint);
  if (!url.pathname.endsWith('/chat/completions')) return undefined;
  url.pathname = url.pathname.slice(0, -'/chat/completions'.length) + '/models';
  const origin = `${url.protocol}//${url.hostname}/*`;
  return { url, origin };
}

async function readLimited(response: Response, maxBytes: number): Promise<string | undefined> {
  if (!response.body) {
    const text = await response.text();
    return new TextEncoder().encode(text).length > maxBytes ? undefined : text;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return undefined;
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(joined);
  } catch {
    return undefined;
  }
}

function parseModels(text: string, maxModels: number): string[] | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!parsed || typeof parsed !== 'object') return undefined;
  const data = (parsed as { data?: unknown }).data;
  if (!Array.isArray(data) || data.length > maxModels) return undefined;
  const ids = new Set<string>();
  for (const item of data) {
    const id = item && typeof item === 'object' ? (item as { id?: unknown }).id : undefined;
    if (typeof id !== 'string' || id.length === 0 || id.length > 200) return undefined;
    ids.add(id);
  }
  return [...ids].sort((first, second) => first.localeCompare(second, 'en'));
}

export async function fetchModelList(
  request: { readonly baseUrl: string; readonly apiKey: string },
  dependencies: ModelListDependencies = {},
  signal?: AbortSignal,
): Promise<ModelListOutcome> {
  const endpoint = deriveModelsEndpoint(request.baseUrl);
  if (!endpoint) return { state: 'failed', reason: 'unsupported' };
  const permissions = dependencies.permissions;
  if (!permissions) return { state: 'failed', reason: 'access' };
  try {
    if (!(await permissions.contains({ origins: [endpoint.origin] }))) {
      return { state: 'failed', reason: 'access' };
    }
  } catch {
    return { state: 'failed', reason: 'access' };
  }
  if (signal?.aborted) return { state: 'cancelled' };

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, dependencies.timeoutMs ?? defaultTimeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(endpoint.url.href, {
      method: 'GET',
      headers: { Authorization: `Bearer ${request.apiKey}`, Accept: 'application/json' },
      redirect: 'error',
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 401) return { state: 'failed', reason: 'authentication' };
      if (response.status === 403) return { state: 'failed', reason: 'access' };
      if (response.status === 429) return { state: 'failed', reason: 'rate-limit' };
      if (response.status >= 500) return { state: 'failed', reason: 'service' };
      return { state: 'failed', reason: 'service' };
    }
    const text = await readLimited(response, dependencies.maxBytes ?? defaultMaxBytes);
    if (text === undefined) return { state: 'failed', reason: 'unsupported' };
    const models = parseModels(text, dependencies.maxModels ?? defaultMaxModels);
    if (!models) return { state: 'failed', reason: 'unsupported' };
    return { state: 'succeeded', models };
  } catch {
    if (signal?.aborted) return { state: 'cancelled' };
    if (timedOut) return { state: 'failed', reason: 'timeout' };
    return { state: 'failed', reason: 'network' };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', onAbort);
  }
}
