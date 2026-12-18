import { editorHasFocus } from '../editor/editor-contract';
import { classifyTelegramPeer, type TelegramSessionKind } from './config';
import { composerCandidates, transcriptContainers } from './dom';

interface TelegramRoute {
  readonly href: string;
  readonly peerId: string;
  readonly kind: TelegramSessionKind;
}

interface TelegramLayout {
  readonly editor: HTMLElement;
  readonly conversation: HTMLElement;
  readonly transcript: HTMLElement;
}

export interface TelegramSurface extends TelegramLayout, TelegramRoute {
  readonly visitId: string;
  isCurrent(): boolean;
  dispose(): void;
}

const origin = 'https://web.telegram.org';
const frontendPath = /^\/(?:a|k)(?:\/|$)/u;

function route(document: Document): TelegramRoute | undefined {
  const view = document.defaultView;
  if (view?.top !== view) return undefined;
  const url = URL.parse(document.URL);
  if (!url || url.origin !== origin || url.username || url.password) return undefined;
  if (!frontendPath.test(url.pathname)) return undefined;
  const classified = classifyTelegramPeer(url.hash);
  if (!classified) return undefined;
  return { href: document.URL, peerId: classified.peerId, kind: classified.kind };
}

function sharedConversation(editor: HTMLElement, transcript: HTMLElement): HTMLElement | undefined {
  let candidate: HTMLElement | null = transcript.parentElement;
  while (candidate && !candidate.contains(editor)) candidate = candidate.parentElement;
  return candidate ?? undefined;
}

function currentLayout(document: Document): TelegramLayout | undefined {
  const editors = composerCandidates(document);
  const transcripts = transcriptContainers(document);
  if (editors.length !== 1 || transcripts.length !== 1) return undefined;
  const editor = editors[0];
  const transcript = transcripts[0];
  if (!editor || !transcript) return undefined;
  if (
    !editor.isContentEditable ||
    editor.contentEditable !== 'true' ||
    editor.parentElement?.isContentEditable ||
    editor.getRootNode() !== document ||
    transcript.getRootNode() !== document
  ) {
    return undefined;
  }
  // Telegram Web A mounts the transcript and composer as siblings without a <main> landmark.
  const conversation = transcript.closest('main') ?? sharedConversation(editor, transcript);
  if (
    !conversation ||
    conversation === document.documentElement ||
    conversation === document.body ||
    !conversation.contains(editor) ||
    !conversation.contains(transcript) ||
    transcript.contains(editor) ||
    editor.contains(transcript)
  ) {
    return undefined;
  }
  return { editor, conversation, transcript };
}

const visits = new WeakMap<Document, { readonly href: string; readonly visitId: string }>();

/** One visit identity per document and chat route, stable across rebinding. */
function telegramVisitId(document: Document, href: string): string {
  const known = visits.get(document);
  if (known?.href === href) return known.visitId;
  const visitId = document.defaultView?.crypto.randomUUID() ?? crypto.randomUUID();
  visits.set(document, { href, visitId });
  return visitId;
}

/** Bind one focused Telegram Web composer and its current-chat transcript. */
export function bindTelegramSurface(document: Document): TelegramSurface | undefined {
  const view = document.defaultView;
  const r = route(document);
  if (!view?.navigation || !r) return undefined;
  const layout = currentLayout(document);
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
    visitId: telegramVisitId(document, r.href),
    dispose,
    isCurrent() {
      if (signal.aborted || !sameRoute()) {
        dispose();
        return false;
      }
      const current = currentLayout(document);
      const same =
        current?.editor === layout.editor &&
        current.conversation === layout.conversation &&
        current.transcript === layout.transcript;
      if (!same) dispose();
      return same;
    },
  });
}
