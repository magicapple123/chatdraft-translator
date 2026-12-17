import { editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';
import { isInstagramDirectUrl } from '../../dedicated-sites';

const composerPagelet = '[data-pagelet="IGDComposerForCannes"]';
const messageListPagelet = '[data-pagelet="IGDMessagesList"]';
const composerSelector = '[contenteditable="true"][role="textbox"][data-lexical-editor="true"]';
const threadPath = /^\/direct\/t\/(\d{1,32})\/?$/u;

interface ThreadRoute {
  readonly href: string;
  readonly threadId: string;
}

interface DmLayout {
  readonly editor: HTMLElement;
  readonly composer: HTMLElement;
  readonly messageList: HTMLElement;
  readonly conversation: HTMLElement;
}

export interface InstagramDirectSurface extends DmLayout, ThreadRoute {
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

export function visibleInstagramElement(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  return (
    element.isConnected &&
    element.getClientRects().length > 0 &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
    view?.getComputedStyle(element).visibility === 'visible'
  );
}

function threadRoute(document: Document): ThreadRoute | undefined {
  const view = document.defaultView;
  if (view?.top !== view || !isInstagramDirectUrl(document.URL)) return undefined;
  const pathname = new URL(document.URL).pathname;
  const threadId = threadPath.exec(pathname)?.[1];
  return threadId ? { href: document.URL, threadId } : undefined;
}

function currentLayout(document: Document): DmLayout | undefined {
  const editors = Array.from(document.querySelectorAll<HTMLElement>(composerSelector)).filter(
    visibleInstagramElement,
  );
  const lists = Array.from(document.querySelectorAll<HTMLElement>(messageListPagelet)).filter(
    visibleInstagramElement,
  );
  if (editors.length !== 1 || lists.length !== 1) return undefined;
  const editor = editors[0];
  const messageList = lists[0];
  if (!editor || !messageList) return undefined;
  const composer = editor.closest<HTMLElement>(composerPagelet);
  const conversation = editor.closest<HTMLElement>('main');
  if (
    !composer ||
    !conversation ||
    messageList.closest('main') !== conversation ||
    !editor.isContentEditable ||
    editor.contentEditable !== 'true' ||
    editor.parentElement?.isContentEditable ||
    editor.getRootNode() !== document ||
    !editorAllowsEditing(editor)
  ) {
    return undefined;
  }
  return { editor, composer, messageList, conversation };
}

const visits = new WeakMap<Document, { readonly href: string; readonly visitId: string }>();

/** One visit identity per document and thread route, stable across rebinding. */
function threadVisitId(document: Document, href: string): string {
  const known = visits.get(document);
  if (known?.href === href) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { href, visitId });
  return visitId;
}

/** Bind one focused Lexical DM composer and its thread witness for this visit. */
export function bindInstagramDirect(document: Document): InstagramDirectSurface | undefined {
  const view = document.defaultView;
  const route = threadRoute(document);
  if (!view?.navigation || !route) return undefined;
  const layout = currentLayout(document);
  if (!layout || !editorHasFocus(layout.editor)) return undefined;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const dispose = () => lifetime.abort();
  const isSameRoute = () => threadRoute(document)?.href === route.href;
  view.navigation.addEventListener(
    'currententrychange',
    () => {
      if (!isSameRoute()) dispose();
    },
    { signal },
  );
  view.addEventListener('pagehide', dispose, { signal });

  return Object.freeze({
    ...layout,
    ...route,
    visitId: threadVisitId(document, route.href),
    dispose,
    isCurrent() {
      if (signal.aborted || !isSameRoute()) {
        dispose();
        return false;
      }
      const current = currentLayout(document);
      const same =
        current?.editor === layout.editor &&
        current.composer === layout.composer &&
        current.messageList === layout.messageList &&
        current.conversation === layout.conversation;
      if (!same) dispose();
      return same;
    },
  });
}
