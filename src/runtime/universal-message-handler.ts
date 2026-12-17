import type { Browser } from 'wxt/browser';

import type { Lease } from './universal-command';
import {
  isInvocationSender,
  universalOpenEmojiSchema,
  universalVerifySchema,
  type TranslationPath,
} from './translation-wire';

interface InvocationMessageDeps {
  readonly extensionId: string;
  readonly leases: ReadonlyMap<number, Lease>;
  readonly authorize: (lease: Lease, path: TranslationPath) => Promise<unknown>;
  readonly openEmoji: (tabId: number) => void;
}

/**
 * Handles runtime messages from injected content scripts: the companion emoji
 * button request and the per-write authorization probe.
 */
export function handleInvocationMessage(
  payload: unknown,
  sender: Browser.runtime.MessageSender,
  reply: (allowed: boolean) => void,
  deps: InvocationMessageDeps,
): boolean | undefined {
  const { extensionId, leases } = deps;
  const openEmoji = universalOpenEmojiSchema.safeParse(payload);
  if (openEmoji.success) {
    const { scope } = openEmoji.data;
    const lease = leases.get(scope.tabId);
    const sameDoc =
      lease !== undefined &&
      lease.scope.leaseId === scope.leaseId &&
      lease.scope.documentId === scope.documentId &&
      lease.scope.url === scope.url;
    if (sameDoc && isInvocationSender(sender, lease.scope, extensionId)) {
      deps.openEmoji(scope.tabId);
    }
    return undefined;
  }
  const parsed = universalVerifySchema.safeParse(payload);
  if (!parsed.success) return undefined;
  const { scope, path } = parsed.data;
  const lease = leases.get(scope.tabId);
  if (
    !lease ||
    lease.scope.leaseId !== scope.leaseId ||
    !isInvocationSender(sender, lease.scope, extensionId)
  ) {
    reply(false);
    return undefined;
  }
  void deps.authorize(lease, path).then(
    (allowed) => reply(!!allowed),
    () => reply(false),
  );
  return true;
}
