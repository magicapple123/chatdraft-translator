import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import type { MessageKey } from '../i18n/en';
import { renderMessage } from '../i18n/messages';
import type { UiLocale } from '../settings/preferences';
import type { EffectiveContext } from '../translation/context-types';
import type { TaskTerminalState } from '../translation/task-contract';
import { placePreview, type PreviewPlacement } from './universal-panel-placement';
import css from './universal-panel.css?inline';

export type UniversalPanel =
  | { readonly kind: 'status'; readonly message: MessageKey }
  | { readonly kind: 'working'; readonly streaming: boolean; cancel(): void }
  | {
      readonly kind: 'preview';
      readonly original: string;
      readonly translation: string;
      readonly context?: EffectiveContext;
      confirm(): void;
      cancel(): void;
    }
  | { readonly kind: 'applied'; readonly contextCount: number; undo(): void };

/** Finished notices close themselves; Preview and in-flight work still wait for the user. */
export const universalNoticeLifetimeMs = 6_000;

const hostIsolationCss = [
  'all: initial !important',
  'position: fixed !important',
  'inset: 0 auto auto 0 !important',
  'width: 0 !important',
  'height: 0 !important',
  'z-index: 2147483647 !important',
  'pointer-events: none !important',
  'opacity: 1 !important',
  'transform: none !important',
  'filter: none !important',
  'contain: none !important',
].join('; ');

export function outcomeMessage(
  result:
    | Extract<TaskTerminalState, { kind: 'failed' | 'cancelled' }>
    | { readonly kind: 'applied' | 'preview' | 'refused' | 'unconfirmed' | 'disconnected' },
): MessageKey {
  if (result.kind === 'cancelled') return 'universalCancelled';
  if (result.kind === 'refused') return 'universalStale';
  if (result.kind === 'unconfirmed') return 'universalVerifyWrite';
  if (result.kind !== 'failed') return 'universalFailed';
  switch (result.code) {
    case 'NO_DRAFT':
      return 'universalEmpty';
    case 'DRAFT_TOO_LONG':
      return 'universalTooLong';
    case 'PROVIDER_TIMEOUT':
      return 'universalTimedOut';
    case 'PROVIDER_AUTHENTICATION_FAILED':
      return 'universalAuthFailed';
    case 'PROVIDER_DESTINATION_NOT_AUTHORIZED':
      return 'universalAllowProvider';
    default:
      return 'universalFailed';
  }
}

function Control({
  children,
  action,
  primary = false,
}: {
  children: ReactNode;
  action(): void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      className={primary ? 'primary' : undefined}
      onPointerDown={(event) => {
        if (event.isPrimary && event.button === 0) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.nativeEvent.isTrusted) action();
      }}
    >
      {children}
    </button>
  );
}

function usePreviewPlacement(editor: HTMLElement | undefined) {
  const [placement, setPlacement] = useState<PreviewPlacement>();
  useLayoutEffect(() => {
    const view = editor?.ownerDocument.defaultView;
    if (!editor || !view) return;
    const viewport = view.visualViewport;
    const events = new AbortController();
    const options = { passive: true, signal: events.signal };
    let frame: number | undefined;
    let noRoom = false;
    const measure = () => {
      frame = undefined;
      const left = viewport?.offsetLeft ?? 0;
      const top = viewport?.offsetTop ?? 0;
      const right = left + (viewport?.width ?? view.innerWidth);
      const bottom = top + (viewport?.height ?? view.innerHeight);
      const next = placePreview({ left, top, right, bottom }, editor.getBoundingClientRect());
      noRoom = next === undefined;
      setPlacement(next);
    };
    const schedule = () => {
      if (!noRoom) frame ??= view.requestAnimationFrame(measure);
    };
    view.addEventListener('scroll', schedule, { ...options, capture: true });
    view.addEventListener('resize', schedule, options);
    viewport?.addEventListener('scroll', schedule, options);
    viewport?.addEventListener('resize', schedule, options);
    const observer = new ResizeObserver(schedule);
    observer.observe(editor);
    const position = new MutationObserver(schedule);
    position.observe(editor, { attributeFilter: ['class', 'style', 'hidden'] });
    measure();
    return () => {
      events.abort();
      observer.disconnect();
      position.disconnect();
      if (frame !== undefined) view.cancelAnimationFrame(frame);
    };
  }, [editor]);
  return placement;
}

function Panel({
  editor,
  state,
  locale,
  close,
}: {
  editor: HTMLElement | undefined;
  state: UniversalPanel;
  locale: UiLocale;
  close(): void;
}) {
  const placement = usePreviewPlacement(state.kind === 'preview' ? editor : undefined);
  const text = (key: MessageKey) => renderMessage(locale, key);
  const previewSurface = state.kind === 'preview' && placement !== undefined;
  useEffect(() => {
    if (state.kind === 'working' || previewSurface) return;
    const timer = window.setTimeout(close, universalNoticeLifetimeMs);
    return () => window.clearTimeout(timer);
  }, [close, previewSurface, state]);
  if (state.kind === 'preview' && placement) {
    return (
      <section
        className="panel preview"
        aria-labelledby="preview-title"
        lang={locale}
        style={{
          left: placement.left,
          top: placement.anchorY,
          width: placement.width,
          maxHeight: placement.maxHeight,
          translate: placement.above ? '0 -100%' : undefined,
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && event.nativeEvent.isTrusted) {
            event.stopPropagation();
            state.cancel();
          }
        }}
      >
        <h2 id="preview-title" role="status">
          {text('universalPreview')}
        </h2>
        <div className="blocks">
          <label id="original-label">{text('universalOriginal')}</label>
          <p className="text" aria-labelledby="original-label" dir="auto">
            {state.original}
          </p>
          <label id="translation-label">{text('universalTranslation')}</label>
          <p className="text" aria-labelledby="translation-label" dir="auto">
            {state.translation}
          </p>
          {state.context && (
            <details>
              <summary>{text('discordPreviewContext')}</summary>
              {state.context.length === 0 && <p>{text('discordPreviewNoContext')}</p>}
              {state.context.map((message, index) => (
                <p className="text" key={index} dir="auto">
                  {message.quoted && (
                    <strong>
                      {text('discordPreviewQuote')}
                      <br />
                    </strong>
                  )}
                  {message.text}
                </p>
              ))}
            </details>
          )}
        </div>
        <div className="actions">
          <Control action={state.confirm} primary>
            {text('universalReplace')}
          </Control>
          <Control action={state.cancel}>{text('universalCancel')}</Control>
        </div>
      </section>
    );
  }
  const status =
    state.kind === 'status'
      ? state.message
      : state.kind === 'applied'
        ? 'universalApplied'
        : state.kind === 'preview'
          ? 'universalPreviewNoSpace'
          : state.streaming
            ? 'universalReceiving'
            : 'universalTranslating';
  const contextNote =
    state.kind === 'applied' && state.contextCount > 0
      ? text('universalContextReferenced').replace('{count}', String(state.contextCount))
      : undefined;
  return (
    <div className="panel body" lang={locale}>
      <div className="message">
        <p className="status" role="status">
          {text(status)}
        </p>
        {contextNote && <p className="status-detail">{contextNote}</p>}
      </div>
      {state.kind === 'working' ? (
        <Control action={state.cancel}>{text('universalCancel')}</Control>
      ) : (
        <>
          {state.kind === 'applied' && (
            <Control action={state.undo}>{text('universalUndo')}</Control>
          )}
          <Control action={close}>{text('universalClose')}</Control>
        </>
      )}
    </div>
  );
}

/** The isolated document owns the panel. Its preview text stays inside a closed shadow tree. */
export function createUniversalControls(document: Document) {
  const host = document.createElement('div');
  host.setAttribute('data-chatdraft-universal-host', '');
  host.style.cssText = hostIsolationCss;
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = new CSSStyleSheet();
  style.replaceSync(css);
  shadow.adoptedStyleSheets = [style];
  const mount = document.createElement('div');
  shadow.append(mount);
  const root = createRoot(mount);
  let owner: HTMLElement | undefined;
  const ownsFocus = (editor: HTMLElement) => owner === editor && document.activeElement === host;
  return {
    show(
      editor: HTMLElement | undefined,
      state: UniversalPanel,
      locale: UiLocale,
      close: () => void,
    ) {
      if (host.parentNode !== document.documentElement) {
        document.documentElement.append(host);
      }
      if (owner !== editor) owner = editor;
      if (
        state.kind === 'status' &&
        editor?.isConnected &&
        document.hasFocus() &&
        ownsFocus(editor)
      ) {
        editor.focus({ preventScroll: true });
      }
      root.render(<Panel editor={editor} state={state} locale={locale} close={close} />);
    },
    ownsFocus,
    dispose(): void {
      root.unmount();
      host.remove();
    },
  };
}
