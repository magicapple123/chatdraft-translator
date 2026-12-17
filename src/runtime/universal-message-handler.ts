import type { Browser } from 'wxt/browser';

import type { UiLocale } from '../settings/preferences';
import type { Lease } from './universal-command';
import {
  isCompanionSender,
  isInvocationSender,
  universalCompanionSchema,
  universalEmojiTicketSchema,
  universalOpenEmojiSchema,
  universalVerifySchema,
  type TranslationPath,
  type UniversalScope,
} from './translation-wire';

interface CompanionGrant {
  readonly scope: UniversalScope;
  readonly paths: readonly TranslationPath[];
  readonly locale: UiLocale;
}

interface TicketGrant {
  readonly invocationId: string;
  readonly taskId: string;
}

interface InvocationMessageDeps {
  readonly extensionId: string;
  readonly leases: ReadonlyMap<number, Lease>;
  readonly authorize: (lease: Lease, path: TranslationPath) => Promise<unknown>;
  readonly openEmoji: (tabId: number) => void;
  readonly issueEmojiTicket: (
    scope: UniversalScope,
    composerId: string,
    path: TranslationPath,
  ) => TicketGrant | undefined;
  readonly companion: (
    sender: Browser.runtime.MessageSender,
    url: string,
  ) => Promise<CompanionGrant | undefined>;
}

/**
 * Handles runtime messages from injected content scripts: the companion emoji
 * button, its one-use query tickets and the per-write authorization probe.
 */
export function handleInvocationMessage(
  payload: unknown,
  sender: Browser.runtime.MessageSender,
  reply: (allowed: unknown) => void,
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
  const companion = universalCompanionSchema.safeParse(payload);
  if (companion.success) {
    if (!isCompanionSender(sender, companion.data.url, extensionId)) return undefined;
    void deps.companion(sender, companion.data.url).then(
      (grant) => reply(grant ?? null),
      () => reply(null),
    );
    return true;
  }
  const ticket = universalEmojiTicketSchema.safeParse(payload);
  if (ticket.success) {
    const { scope, composerId, path } = ticket.data;
    const lease = leases.get(scope.tabId);
    const sameDoc =
      lease !== undefined &&
      lease.scope.leaseId === scope.leaseId &&
      lease.scope.documentId === scope.documentId &&
      lease.scope.url === scope.url &&
      lease.paths.includes(path);
    reply(
      sameDoc && isInvocationSender(sender, lease.scope, extensionId)
        ? (deps.issueEmojiTicket(scope, composerId, path) ?? null)
        : null,
    );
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
