import { editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';
import { composers, siteOrigin, type ComposerSelector } from './selectors';

/**
 * Bound WhatsApp Web composer surface for one visit.
 * FIXTURE-ONLY: see selectors.ts — unverified against the real site.
 */
export interface WhatsappSurface {
  readonly editor: HTMLElement;
  readonly composer: HTMLElement;
  readonly conversation: HTMLElement;
  readonly transcript: HTMLElement;
  readonly selector: ComposerSelector;
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

export function visibleWhatsappElement(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  return (
    element.isConnected &&
    element.getClientRects().length > 0 &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
    view?.getComputedStyle(element).visibility === 'visible'
  );
}

function currentRoute(document: Document): string | undefined {
  const view = document.defaultView;
  if (view?.top !== view) return undefined;
  const url = URL.parse(document.URL);
  if (!url || url.origin !== siteOrigin || url.username !== '' || url.password !== '')
    return undefined;
  return document.URL;
}

function candidateEditors(document: Document): HTMLElement[] {
  const editors = new Set<HTMLElement>();
  for (const selector of composers) {
    for (const element of document.querySelectorAll<HTMLElement>(selector.editor)) {
      editors.add(element);
    }
  }
  return [...editors];
}

interface Layout {
  editor: HTMLElement;
  composer: HTMLElement;
  conversation: HTMLElement;
  transcript: HTMLElement;
  selector: ComposerSelector;
}

function currentLayout(document: Document): Layout | undefined {
  const composersSnapshot = composers;
  const composer = composersSnapshot[0];
  if (!composer) return undefined;
  const editors = candidateEditors(document).filter(visibleWhatsappElement);
  // Fail closed: zero candidates or more than one visible composer is ambiguous.
  if (editors.length !== 1) return undefined;
  const editor = editors[0];
  if (
    !editor ||
    !editor.isContentEditable ||
    editor.contentEditable !== 'true' ||
    editor.parentElement?.isContentEditable ||
    editor.getRootNode() !== document ||
    !editorAllowsEditing(editor)
  ) {
    return undefined;
  }
  const conversation = editor.closest<HTMLElement>(composer.conversation);
  if (!conversation) return undefined;
  const transcript = conversation.querySelector<HTMLElement>(composer.transcript ?? '');
  if (!transcript || !visibleWhatsappElement(transcript) || transcript.contains(editor))
    return undefined;
  const composerElement = editor.closest<HTMLElement>('footer, form') ?? editor;
  return { editor, composer: composerElement, conversation, transcript, selector: composer };
}

const visits = new WeakMap<Document, { readonly href: string; readonly visitId: string }>();

/** One visit identity per document and route, stable across rebinding. */
function visitIdentity(document: Document, href: string): string {
  const known = visits.get(document);
  if (known?.href === href) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { href, visitId });
  return visitId;
}

/** Bind one focused WhatsApp composer and its transcript for this visit. */
export function bindWhatsappSurface(document: Document): WhatsappSurface | undefined {
  const view = document.defaultView;
  const route = currentRoute(document);
  if (!view?.navigation || !route) return undefined;
  const layout = currentLayout(document);
  if (!layout || !editorHasFocus(layout.editor)) return undefined;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const dispose = () => lifetime.abort();
  const isSameRoute = () => currentRoute(document) === route;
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
    visitId: visitIdentity(document, route),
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
        current.conversation === layout.conversation &&
        current.transcript === layout.transcript;
      if (!same) dispose();
      return same;
    },
  });
}
