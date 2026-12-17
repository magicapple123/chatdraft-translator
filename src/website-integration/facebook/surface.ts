import { editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';
import {
  composers,
  siteOrigins,
  type ComposerKind,
  type ComposerSelector,
  type FacebookSurface,
} from './selectors';

/**
 * Bound Facebook/Messenger composer surface for one visit.
 * FIXTURE-ONLY: see selectors.ts — unverified against the real site.
 */
export interface FacebookComposerSurface {
  readonly editor: HTMLElement;
  readonly composer: HTMLElement;
  readonly conversation: HTMLElement;
  readonly transcript: HTMLElement | undefined;
  readonly surface: FacebookSurface;
  readonly kind: ComposerKind;
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

export function visibleFacebookElement(element: Element): boolean {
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
  if (!url || url.username !== '' || url.password !== '') return undefined;
  if (!siteOrigins.includes(url.origin as (typeof siteOrigins)[number])) return undefined;
  return document.URL;
}

function selectorsFor(editor: HTMLElement): ComposerSelector[] {
  return composers.filter(
    (selector) =>
      editor.matches(selector.editor) || selector.semantic.some((part) => editor.matches(part)),
  );
}

function candidateEditors(document: Document): HTMLElement[] {
  const pool = new Set<HTMLElement>();
  for (const selector of composers) {
    for (const element of document.querySelectorAll<HTMLElement>(selector.editor)) {
      pool.add(element);
    }
  }
  return [...pool];
}

/**
 * Pick the most specific selector: a semantic hint match wins; if the editor
 * matches multiple selectors without a semantic hint, fail closed as ambiguous.
 */
function resolveSelector(editor: HTMLElement): ComposerSelector | undefined {
  const matched = selectorsFor(editor);
  const semanticHits = matched.filter((selector) =>
    selector.semantic.some((part) => editor.matches(part)),
  );
  if (semanticHits.length === 1) return semanticHits[0];
  if (matched.length === 1) return matched[0];
  return undefined;
}

function editorConditionsOk(editor: HTMLElement, kind: ComposerKind): boolean {
  if (editor.getRootNode() !== editor.ownerDocument || !editorAllowsEditing(editor)) return false;
  if (kind === 'contenteditable') {
    return (
      editor.isContentEditable &&
      editor.contentEditable === 'true' &&
      !editor.parentElement?.isContentEditable
    );
  }
  return editor.localName === kind;
}

interface Layout {
  editor: HTMLElement;
  composer: HTMLElement;
  conversation: HTMLElement;
  transcript: HTMLElement | undefined;
  selector: ComposerSelector;
}

function currentLayout(document: Document): Layout | undefined {
  const candidates = candidateEditors(document).filter(visibleFacebookElement);
  // Fail closed: zero or more than one visible composer is ambiguous.
  if (candidates.length !== 1) return undefined;
  const editor = candidates[0];
  if (!editor) return undefined;
  const selector = resolveSelector(editor);
  if (!selector || !editorConditionsOk(editor, selector.kind)) return undefined;
  const conversation = editor.closest<HTMLElement>(selector.conversation);
  if (!conversation) return undefined;
  const transcript = selector.transcript
    ? (conversation.querySelector<HTMLElement>(selector.transcript) ?? undefined)
    : undefined;
  // Chat surfaces require a visible, non-composer transcript; compose-only
  // surfaces omit it. A missing transcript for a chat surface fails closed.
  if (
    selector.transcript &&
    (!transcript || !visibleFacebookElement(transcript) || transcript.contains(editor))
  ) {
    return undefined;
  }
  const composerElement = editor.closest<HTMLElement>('footer, form') ?? editor;
  return { editor, composer: composerElement, conversation, transcript, selector };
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

/** Bind one focused Facebook/Messenger composer and its transcript (if any). */
export function bindFacebookSurface(document: Document): FacebookComposerSurface | undefined {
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
    editor: layout.editor,
    composer: layout.composer,
    conversation: layout.conversation,
    transcript: layout.transcript,
    surface: layout.selector.surface,
    kind: layout.selector.kind,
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
