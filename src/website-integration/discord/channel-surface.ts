import { editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';

const serverChannelPath = /^\/channels\/(\d{1,22})\/(\d{1,22})\/?$/u;
const directChannelPath = /^\/channels\/@me\/(\d{1,22})\/?$/u;
const slateComposer =
  '[data-slate-editor="true"][data-slate-node="value"][role="textbox"][aria-multiline="true"]';
const messageList = 'ol[role="list"][data-list-id="chat-messages"]';
const messageRow = /^chat-messages-(\d{1,22})-(\d{1,22})$/u;

/**
 * The composer surface kind. Threads and forum posts share the guild-channel
 * URL shape with server channels, so they bind through the same transcript model.
 */
export type DiscordChannelKind = 'server' | 'direct' | 'thread';

interface ChannelRoute {
  readonly path: string;
  readonly channelId: string;
  readonly kind: DiscordChannelKind;
}

interface ChannelLayout {
  readonly editor: HTMLElement;
  readonly form: HTMLFormElement;
  readonly conversation: HTMLElement;
  readonly transcript: HTMLOListElement;
}

export interface DiscordChannelSurface extends ChannelLayout, ChannelRoute {
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

const visits = new WeakMap<Document, { readonly path: string; readonly visitId: string }>();

/** One visit identity per document and channel route, stable across rebinding. */
function channelVisitId(document: Document, path: string): string {
  const known = visits.get(document);
  if (known?.path === path) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { path, visitId });
  return visitId;
}

export function discordMessageIdentity(
  row: Element,
): { channelId: string; messageId: string } | undefined {
  const match = row.localName === 'li' ? messageRow.exec(row.id) : undefined;
  return match?.[1] && match[2] ? { channelId: match[1], messageId: match[2] } : undefined;
}

function resolveChannelRoute(document: Document): ChannelRoute | undefined {
  const view = document.defaultView;
  if (view?.top !== view || document.location.origin !== 'https://discord.com') return undefined;
  const path = document.location.pathname;
  const direct = directChannelPath.exec(path);
  if (direct?.[1]) return { path, channelId: direct[1], kind: 'direct' };
  const server = serverChannelPath.exec(path);
  if (server?.[2]) return { path, channelId: server[2], kind: 'server' };
  return undefined;
}

export function visibleDiscordElement(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  return (
    element.isConnected &&
    element.getClientRects().length > 0 &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
    view?.getComputedStyle(element).visibility === 'visible'
  );
}

function scopedRows(transcript: Element, channelId: string): boolean {
  const rows = transcript.children;
  let belongsToChannel = false;
  for (let index = rows.length - 1; index >= Math.max(0, rows.length - 32); index -= 1) {
    const row = rows[index];
    const identity = row && discordMessageIdentity(row);
    if (!identity) continue;
    if (identity.channelId !== channelId) return false;
    belongsToChannel = true;
  }
  return belongsToChannel;
}

function currentLayout(document: Document, channelId: string): ChannelLayout | undefined {
  const [editor, otherEditor] = Array.from(document.querySelectorAll<HTMLElement>(slateComposer))
    .filter(visibleDiscordElement)
    .slice(0, 2);
  const [transcript, otherList] = Array.from(
    document.querySelectorAll<HTMLOListElement>(messageList),
  )
    .filter(visibleDiscordElement)
    .slice(0, 2);
  if (
    !editor ||
    otherEditor ||
    !transcript ||
    otherList ||
    !editor.isContentEditable ||
    editor.contentEditable !== 'true' ||
    editor.parentElement?.isContentEditable ||
    !editorAllowsEditing(editor)
  ) {
    return undefined;
  }
  const form = editor.closest('form');
  const conversation = form?.closest('main');
  if (
    !form ||
    !conversation ||
    transcript.closest('main') !== conversation ||
    form.contains(transcript) ||
    transcript.contains(form) ||
    !scopedRows(transcript, channelId)
  ) {
    return undefined;
  }
  return { editor, form, conversation, transcript };
}

/** Bind one focused channel composer and transcript for this visit. */
export function bindDiscordChannel(document: Document): DiscordChannelSurface | undefined {
  const view = document.defaultView;
  const route = resolveChannelRoute(document);
  if (!view?.navigation || !route) return undefined;
  const layout = currentLayout(document, route.channelId);
  if (!layout || !editorHasFocus(layout.editor)) return undefined;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const dispose = () => lifetime.abort();
  const isSamePath = () => resolveChannelRoute(document)?.path === route.path;
  view.navigation.addEventListener(
    'currententrychange',
    () => {
      if (!isSamePath()) dispose();
    },
    { signal },
  );
  view.addEventListener('pagehide', dispose, { signal });

  return Object.freeze({
    ...layout,
    ...route,
    visitId: channelVisitId(document, route.path),
    dispose,
    isCurrent() {
      if (signal.aborted || !isSamePath()) {
        dispose();
        return false;
      }
      const current = currentLayout(document, route.channelId);
      const same =
        current?.editor === layout.editor &&
        current.form === layout.form &&
        current.conversation === layout.conversation &&
        current.transcript === layout.transcript;
      if (!same) dispose();
      return same;
    },
  });
}
