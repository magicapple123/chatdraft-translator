import { editorHasFocus } from '../editor/editor-contract';
import { articleSelector, classifyXUrl, dialogSelector, type XMode } from './config';
import { composerCandidates, transcriptRows } from './dom';

interface XRoute {
  readonly mode: XMode;
  readonly href: string;
}

interface XLayout {
  readonly editor: HTMLElement;
  readonly conversation: HTMLElement;
  readonly transcript: HTMLElement;
}

export interface XSurface extends XLayout, XRoute {
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

function route(document: Document): XRoute | undefined {
  const view = document.defaultView;
  if (view?.top !== view) return undefined;
  const url = URL.parse(document.URL);
  const classified = url ? classifyXUrl(url) : undefined;
  if (!classified) return undefined;
  return { mode: classified.mode, href: document.URL };
}

function dmLayout(editor: HTMLElement, document: Document): XLayout | undefined {
  const rows = transcriptRows(document, 'dm');
  if (rows.length === 0) return undefined;
  const first = rows[0];
  if (!first) return undefined;
  const conversation = (first.closest('main') ?? first.parentElement) as HTMLElement;
  const transcript = first.parentElement as HTMLElement;
  if (
    !conversation ||
    !transcript ||
    conversation === document.documentElement ||
    conversation === document.body ||
    !conversation.contains(editor) ||
    !conversation.contains(transcript) ||
    transcript === conversation ||
    transcript.contains(editor)
  ) {
    return undefined;
  }
  return { editor, conversation, transcript };
}

function replyLayout(editor: HTMLElement): XLayout | undefined {
  const dialog = editor.closest(dialogSelector);
  const article = editor.closest(articleSelector);
  const contextRoot = dialog ?? article;
  if (!contextRoot) return undefined;
  const articles = Array.from(contextRoot.querySelectorAll<HTMLElement>(articleSelector));
  if (dialog && articles.length === 0) return undefined;
  if (!contextRoot.contains(editor)) return undefined;
  const transcript = (articles[0] ?? contextRoot) as HTMLElement;
  if (transcript !== contextRoot && transcript.contains(editor)) return undefined;
  const conversation = (contextRoot.closest('main') ?? contextRoot) as HTMLElement;
  if (!conversation.contains(transcript)) return undefined;
  return { editor, conversation, transcript };
}

function currentLayout(document: Document, mode: XMode): XLayout | undefined {
  const editors = composerCandidates(document, mode);
  if (editors.length !== 1) return undefined;
  const editor = editors[0];
  if (!editor) return undefined;
  if (
    !editor.isContentEditable ||
    editor.contentEditable !== 'true' ||
    editor.parentElement?.isContentEditable ||
    editor.getRootNode() !== document
  ) {
    return undefined;
  }
  return mode === 'dm' ? dmLayout(editor, document) : replyLayout(editor);
}

const visits = new WeakMap<Document, { readonly href: string; readonly visitId: string }>();

function xVisitId(document: Document, href: string): string {
  const known = visits.get(document);
  if (known?.href === href) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { href, visitId });
  return visitId;
}

/** Bind one focused X composer and its in-scope transcript. */
export function bindXSurface(document: Document): XSurface | undefined {
  const view = document.defaultView;
  const r = route(document);
  if (!view?.navigation || !r) return undefined;
  const layout = currentLayout(document, r.mode);
  if (!layout || !editorHasFocus(layout.editor)) return undefined;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const dispose = () => lifetime.abort();
  const sameRoute = () => route(document)?.href === r.href;
  view.navigation.addEventListener(
    'currententrychange',
    () => {
      if (!sameRoute()) dispose();
    },
    { signal },
  );
  view.addEventListener('pagehide', dispose, { signal });

  return Object.freeze({
    ...layout,
    ...r,
    visitId: xVisitId(document, r.href),
    dispose,
    isCurrent() {
      if (signal.aborted || !sameRoute()) {
        dispose();
        return false;
      }
      const current = currentLayout(document, r.mode);
      const same =
        current?.editor === layout.editor &&
        current.conversation === layout.conversation &&
        current.transcript === layout.transcript;
      if (!same) dispose();
      return same;
    },
  });
}
