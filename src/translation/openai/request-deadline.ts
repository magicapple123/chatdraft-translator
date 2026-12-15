import { ProviderError } from '../provider-errors';

const maxTimeoutMs = 120_000;

export function createRequestDeadline(timeoutMs: number, caller?: AbortSignal) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > maxTimeoutMs) {
    throw new ProviderError('PROVIDER_INVALID_CONFIGURATION');
  }

  const controller = new AbortController();
  const { signal } = controller;
  const expiresAt = performance.now() + timeoutMs;
  const expire = () => controller.abort(new ProviderError('PROVIDER_TIMEOUT'));
  const cancel = () => controller.abort(new ProviderError('PROVIDER_CANCELLED'));
  if (caller?.aborted) cancel();
  caller?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(expire, timeoutMs);

  function check(): void {
    if (!signal.aborted && performance.now() >= expiresAt) expire();
    signal.throwIfAborted();
  }

  async function run<T>(operation: () => T | Promise<T>, stageLimitMs?: number): Promise<T> {
    check();
    const stageExpiresAt =
      stageLimitMs === undefined ? expiresAt : performance.now() + stageLimitMs;
    const stageTimer = stageLimitMs === undefined ? undefined : setTimeout(expire, stageLimitMs);
    const abortSubscription = new AbortController();
    const aborted = new Promise<never>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), {
        once: true,
        signal: abortSubscription.signal,
      });
    });
    try {
      const pending = new Promise<T>((resolve) => resolve(operation()));
      const result = await Promise.race([aborted, pending]);
      if (performance.now() >= stageExpiresAt) expire();
      check();
      return result;
    } finally {
      clearTimeout(stageTimer);
      abortSubscription.abort();
    }
  }

  return {
    signal,
    check,
    run,
    dispose() {
      clearTimeout(timer);
      caller?.removeEventListener('abort', cancel);
    },
  };
}
