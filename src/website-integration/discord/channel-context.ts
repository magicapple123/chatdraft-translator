import type {
  ConversationMessage,
  ConversationResolver,
  ConversationScope,
} from '../context/conversation-contract';
import {
  type DiscordChannelSurface,
  discordMessageIdentity,
  visibleDiscordElement,
} from './channel-surface';

const quoteSearchLimit = 256;
const replyBar = '[class^="replyBar_"], [class*=" replyBar_"]';

function hasClassPrefix(element: Element, prefix: string): boolean {
  return Array.from(element.classList).some((name) => name.startsWith(prefix));
}

function unwrapReplyRow(entry: Element): Element {
  if (entry.localName !== 'div' || !hasClassPrefix(entry, 'groupStart_')) return entry;
  const [row, overlay, other] = entry.children;
  if (row?.localName !== 'li' || other) return entry;

  // Discord can add an empty decorative sibling when highlighting the reply target.
  if (
    overlay &&
    (overlay.localName !== 'span' ||
      overlay.getAttribute('aria-hidden') !== 'true' ||
      !hasClassPrefix(overlay, 'flashOverlay_') ||
      overlay.hasChildNodes())
  ) {
    return entry;
  }
  return row;
}

function scopedMessage(row: Element, id: string, order: number): ConversationMessage | undefined {
  const [body, duplicate] = row.querySelectorAll('[id="message-content-' + id + '"]');
  if (!body || duplicate || body.closest('li') !== row || !visibleDiscordElement(body)) {
    return undefined;
  }
  return { id, order, body };
}

function mountedMessages(
  surface: DiscordChannelSurface,
  limit: number,
  includeReplyGroups = false,
): Map<string, ConversationMessage | undefined> {
  const rows = surface.transcript.children;
  const messages = new Map<string, ConversationMessage | undefined>();
  const first = Math.max(0, rows.length - limit);
  for (let index = rows.length - 1; index >= first; index -= 1) {
    const entry = rows[index];
    if (!entry) continue;
    const row = includeReplyGroups ? unwrapReplyRow(entry) : entry;
    const identity = discordMessageIdentity(row);
    if (identity?.channelId !== surface.channelId) continue;
    const id = identity.messageId;
    messages.set(id, messages.has(id) ? undefined : scopedMessage(row, id, index));
  }
  return messages;
}

function highlightedReplyId(surface: DiscordChannelSurface): string | undefined {
  const rows = surface.transcript.children;
  let replyId: string | undefined;
  for (let index = Math.max(0, rows.length - quoteSearchLimit); index < rows.length; index += 1) {
    const entry = rows[index];
    if (!entry) continue;
    const row = unwrapReplyRow(entry);
    for (const article of row.children) {
      if (!hasClassPrefix(article, 'replying_') || !visibleDiscordElement(article)) {
        continue;
      }
      const identity = discordMessageIdentity(row);
      if (
        replyId !== undefined ||
        identity?.channelId !== surface.channelId ||
        article.getAttribute('role') !== 'article' ||
        article.getAttribute('data-list-item-id') !== 'chat-messages___' + row.id
      ) {
        return undefined;
      }
      const message = scopedMessage(row, identity.messageId, index);
      if (!message || !article.contains(message.body)) return undefined;
      replyId = identity.messageId;
    }
  }
  return replyId;
}

function activeReplyId(surface: DiscordChannelSurface): string | undefined {
  const bars = Array.from(surface.form.querySelectorAll(replyBar)).filter(visibleDiscordElement);
  const bar = bars.length === 1 ? bars[0] : undefined;
  if (!bar || bar.closest('form') !== surface.form || surface.editor.contains(bar))
    return undefined;

  const identities = new Set<string>();
  const controls = bar.getAttribute('aria-controls');
  const controlled = /^message-content-(\d{1,22})$/u.exec(controls ?? '')?.[1];
  if (controls && !controlled) return undefined;
  if (controlled) identities.add(controlled);
  const links = bar.querySelectorAll<HTMLAnchorElement>('a[href]');
  if (links.length > 4) return undefined;
  for (const link of links) {
    if (!visibleDiscordElement(link)) continue;
    const url = new URL(link.href);
    const slash = url.pathname.lastIndexOf('/');
    const messageId = url.pathname.slice(slash + 1);
    if (
      url.origin !== 'https://discord.com' ||
      url.pathname.slice(0, slash) !== surface.path.replace(/\/$/u, '') ||
      !/^\d{1,22}$/u.test(messageId)
    ) {
      return undefined;
    }
    identities.add(messageId);
  }
  if (identities.size > 1) return undefined;
  return identities.values().next().value ?? highlightedReplyId(surface);
}

/** Resolve only mounted channel messages and explicitly identified replies. */
export function discordChannelContext(surface: DiscordChannelSurface): ConversationResolver {
  const scope: ConversationScope = Object.freeze({
    visitId: surface.visitId,
    conversation: surface.conversation,
    transcript: surface.transcript,
  });
  const owns = (candidate: ConversationScope) =>
    candidate.visitId === scope.visitId &&
    candidate.transcript === scope.transcript &&
    candidate.conversation === scope.conversation &&
    surface.isCurrent();

  return {
    current: (editor) => (editor === surface.editor && surface.isCurrent() ? scope : undefined),
    *recent(candidate, limit) {
      if (!owns(candidate) || !Number.isSafeInteger(limit) || limit <= 0) return;
      for (const message of mountedMessages(surface, Math.min(limit, 64)).values()) {
        if (message) yield message;
      }
    },
    activeQuoteId(candidate, editor) {
      return editor === surface.editor && owns(candidate) ? activeReplyId(surface) : undefined;
    },
    resolveQuote(candidate, id) {
      if (!owns(candidate) || !/^\d{1,22}$/u.test(id)) return undefined;
      return mountedMessages(surface, quoteSearchLimit, true).get(id);
    },
  };
}
