import { editorHasFocus } from '../editor/editor-contract';
import { type ComposerDetected, detectComposer, visibleAllowed } from './composer-access';

/** Site-level route/origin rules and unique composer surface discovery. */

export interface SiteConfig {
  readonly origins: readonly string[];
  readonly composerSelectors: readonly string[];
  readonly excludeKeywords: readonly string[];
  readonly transcriptSelectors: readonly string[];
  readonly messageSelectors: readonly string[];
}

export interface SiteSurface {
  readonly editor: HTMLElement;
  readonly scope: HTMLElement;
  readonly transcript: HTMLElement | undefined;
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

function excluded(element: HTMLElement, keywords: readonly string[]): boolean {
  const haystack = [
    element.getAttribute('aria-label'),
    element.getAttribute('placeholder'),
    element.getAttribute('title'),
    element.id,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return keywords.some((keyword) => haystack.includes(keyword.toLowerCase()));
}

function matchesOrigin(document: Document, origins: readonly string[]): boolean {
  const view = document.defaultView;
  if (!view || view.top !== view) return false;
  let url: URL;
  try {
    url = new URL(document.URL);
  } catch {
    return false;
  }
  return origins.some((origin) => url.origin === origin && !url.username && !url.password);
}

function scopeOf(editor: HTMLElement): HTMLElement {
  return editor.closest('main') ?? editor.closest('article') ?? editor.parentElement ?? editor;
}

function transcriptOf(
  scope: HTMLElement,
  editor: HTMLElement,
  config: SiteConfig,
): HTMLElement | undefined {
  for (const selector of config.transcriptSelectors) {
    const list = scope.querySelector<HTMLElement>(selector);
    if (list && list !== editor && !list.contains(editor)) return list;
  }
  return undefined;
}

const visits = new WeakMap<Document, { readonly origin: string; readonly visitId: string }>();

function visitIdFor(document: Document, origins: readonly string[]): string {
  const known = visits.get(document);
  const origin = origins[0] ?? '';
  if (known?.origin === origin) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { origin, visitId });
  return visitId;
}

function findComposer(document: Document, config: SiteConfig): ComposerDetected | undefined {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(config.composerSelectors.join(',')),
  );
  const editable = candidates.filter(
    (element) =>
      detectComposer(element) &&
      visibleAllowed(element) &&
      !excluded(element, config.excludeKeywords),
  );
  // Multi-field forms (for example a new-post title plus body) expose more than
  // one composer: bind only the uniquely focused field and fail closed otherwise.
  const focused = editable.filter((element) => editorHasFocus(element));
  if (focused.length !== 1) return undefined;
  const only = focused[0];
  return only ? detectComposer(only) : undefined;
}

interface Layout {
  readonly editor: HTMLElement;
  readonly scope: HTMLElement;
  readonly transcript: HTMLElement | undefined;
}

function currentLayout(document: Document, config: SiteConfig): Layout | undefined {
  const detected = findComposer(document, config);
  if (!detected) return undefined;
  const scope = scopeOf(detected.element);
  const transcript = transcriptOf(scope, detected.element, config);
  return { editor: detected.element, scope, transcript };
}

export function bindSiteSurface(document: Document, config: SiteConfig): SiteSurface | undefined {
  if (!matchesOrigin(document, config.origins)) return undefined;
  const layout = currentLayout(document, config);
  if (!layout) return undefined;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const dispose = () => lifetime.abort();
  const view = document.defaultView;
  view?.navigation?.addEventListener(
    'currententrychange',
    () => {
      if (!matchesOrigin(document, config.origins)) dispose();
    },
    { signal },
  );
  view?.addEventListener('pagehide', dispose, { signal });

  return Object.freeze({
    editor: layout.editor,
    scope: layout.scope,
    transcript: layout.transcript,
    visitId: visitIdFor(document, config.origins),
    dispose,
    isCurrent() {
      if (signal.aborted || !matchesOrigin(document, config.origins)) {
        dispose();
        return false;
      }
      const current = currentLayout(document, config);
      const same =
        current !== undefined &&
        current.editor === layout.editor &&
        current.scope === layout.scope &&
        current.transcript === layout.transcript;
      if (!same) dispose();
      return same;
    },
  });
}
