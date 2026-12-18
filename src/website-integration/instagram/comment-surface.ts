import { isInstagramCommentsUrl } from '../../dedicated-sites';
import { editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';
import { visibleInstagramElement } from './dm-surface';

const composerSelector = '[contenteditable="true"][role="textbox"][data-lexical-editor="true"]';
const directComposerPagelet = '[data-pagelet="IGDComposerForCannes"]';
// The live post/reel comment composer is a plain textarea labelled in the UI locale.
const commentTextareaPattern =
  /添加评论|add a comment|コメント|댓글|comentar|commentaire|kommentar/iu;

/**
 * Feature flags carried by a comment composer surface. The trusted runtime
 * consults these to gate reply suggestions and context; comments never read a
 * transcript, never offer reply suggestions, but do support selection translation.
 */
export interface InstagramCommentFeatures {
  readonly supportsSelection: true;
  readonly supportsContext: false;
  readonly supportsReplySuggestion: false;
}

export interface InstagramCommentSurface {
  readonly editor: HTMLElement;
  readonly conversation: HTMLElement;
  readonly visitId: string;
  readonly features: InstagramCommentFeatures;
  isCurrent(): boolean;
  dispose(): void;
}

const features: InstagramCommentFeatures = {
  supportsSelection: true,
  supportsContext: false,
  supportsReplySuggestion: false,
};

const visits = new WeakMap<Document, { readonly url: string; readonly visitId: string }>();

function commentVisitId(document: Document, url: string): string {
  const known = visits.get(document);
  if (known?.url === url) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { url, visitId });
  return visitId;
}

function isCommentField(editor: HTMLElement): boolean {
  if (!(editor instanceof HTMLTextAreaElement) && !(editor instanceof HTMLInputElement))
    return false;
  if (editor instanceof HTMLInputElement) {
    const type = (editor.getAttribute('type') ?? '').toLowerCase();
    if (type !== '' && type !== 'text' && type !== 'search') return false;
  }
  const label =
    (editor.getAttribute('aria-label') ?? '') + ' ' + (editor.getAttribute('placeholder') ?? '');
  return commentTextareaPattern.test(label);
}

function commentComposers(document: Document): HTMLElement[] {
  const lexical = Array.from(document.querySelectorAll<HTMLElement>(composerSelector)).filter(
    (editor) => visibleInstagramElement(editor) && !editor.closest(directComposerPagelet),
  );
  // Post pages render a textarea; Reels dialogs render a plain text input.
  const fields = Array.from(document.querySelectorAll<HTMLElement>('textarea, input')).filter(
    (editor) => visibleInstagramElement(editor) && isCommentField(editor),
  );
  return [...lexical, ...fields];
}

function currentLayout(
  document: Document,
): { editor: HTMLElement; conversation: HTMLElement } | undefined {
  const [editor, otherEditor] = commentComposers(document);
  if (!editor || otherEditor) return undefined;
  if (editor.getRootNode() !== document || !editorAllowsEditing(editor)) return undefined;
  if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
    if (editor.disabled || editor.readOnly) return undefined;
  } else if (
    !editor.isContentEditable ||
    editor.contentEditable !== 'true' ||
    editor.parentElement?.isContentEditable
  ) {
    return undefined;
  }
  const anchor = editor.closest('[role="dialog"], section, main');
  const conversation = anchor instanceof HTMLElement ? anchor : editor;
  return { editor, conversation };
}

/** Bind the single focused comment composer for a post or reel; fail closed on ambiguity. */
export function bindInstagramComment(document: Document): InstagramCommentSurface | undefined {
  const view = document.defaultView;
  if (!view?.navigation || !isInstagramCommentsUrl(document.URL)) return undefined;
  const layout = currentLayout(document);
  if (!layout || !editorHasFocus(layout.editor)) return undefined;

  const lifetime = new AbortController();
  const { signal } = lifetime;
  const dispose = () => lifetime.abort();
  const isSameRoute = () => isInstagramCommentsUrl(document.URL);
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
    visitId: commentVisitId(document, document.URL),
    features,
    dispose,
    isCurrent() {
      if (signal.aborted || !isSameRoute()) {
        dispose();
        return false;
      }
      const current = currentLayout(document);
      const same =
        current?.editor === layout.editor && current.conversation === layout.conversation;
      if (!same) dispose();
      return same;
    },
  });
}
