import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';

import type { MessageKey } from '../i18n/en';
import { renderMessage } from '../i18n/messages';
import type { UiLocale } from '../settings/preferences';
import type { EmojiCandidate } from '../translation/task-contract';
import { installEmojiPanelKeyGuard } from './emoji-panel-key-guard';
import type { EmojiFinderPanelProps } from './emoji-finder-panel-types';
import { usePreviewPlacement } from './universal-panel-view';

function fill(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/gu, (whole, name: string) => values[name] ?? whole);
}

interface CandidateGridProps {
  readonly candidates: readonly EmojiCandidate[];
  readonly locale: UiLocale;
  pick(candidate: EmojiCandidate): void;
}

function CandidateGrid({ candidates, locale, pick }: CandidateGridProps) {
  return (
    <div className="emoji-candidates" role="group">
      {candidates.map((candidate) => {
        const insertLabel = fill(renderMessage(locale, 'emojiFindInsertAria'), {
          emoji: candidate.emoji,
          label: candidate.label,
        });
        return (
          <button
            key={candidate.emoji}
            type="button"
            className="emoji-candidate"
            aria-label={insertLabel}
            title={insertLabel}
            onPointerDown={(event) => {
              if (event.isPrimary && event.button === 0) event.preventDefault();
            }}
            onClick={(event) => {
              if (event.nativeEvent.isTrusted) pick(candidate);
            }}
          >
            <span className="emoji-glyph" aria-hidden="true">
              {candidate.emoji}
            </span>
            <span className="emoji-label" aria-hidden="true">
              {candidate.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function EmojiFinderPanel({
  editor,
  sessionKey,
  view,
  locale,
  focusSignal,
  actions,
}: EmojiFinderPanelProps & { readonly editor: HTMLElement }) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const composingRef = useRef(false);
  const placement = usePreviewPlacement(editor);
  const text = (key: MessageKey) => renderMessage(locale, key);

  const focusInput = (input: HTMLInputElement) => {
    input.focus({ preventScroll: true });
    const end = input.value.length;
    input.setSelectionRange(end, end);
  };
  // The input mounts only once a placement exists, so attach focus when the node appears.
  const attachInput = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (!node) return;
    node.focus({ preventScroll: true });
    node.setSelectionRange(node.value.length, node.value.length);
  }, []);
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    focusInput(input);
  }, [sessionKey, focusSignal]);

  const ready = placement !== undefined;
  useEffect(() => {
    const input = inputRef.current;
    if (!input || !ready) return;
    return installEmojiPanelKeyGuard({
      input,
      composing: () => composingRef.current,
      submit: (description) => actions.submit(description),
      close: () => actions.close(),
    });
  }, [actions, ready]);

  const submit = (description: string) => {
    actions.submit(description.trim());
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      submit(value);
    }
  };

  if (!placement) return null;
  const style = {
    left: placement.left,
    top: placement.anchorY,
    width: placement.width,
    maxHeight: placement.maxHeight,
    translate: placement.above ? '0 -100%' : undefined,
  };
  const description = view.description;
  const working = view.status === 'working';

  return (
    <section
      className="panel emoji-finder"
      role="dialog"
      aria-modal="false"
      aria-labelledby="emoji-finder-title"
      lang={locale}
      style={style}
      onKeyDown={(event) => event.stopPropagation()}
      onKeyUp={(event) => event.stopPropagation()}
    >
      <div className="emoji-head">
        <h2 id="emoji-finder-title">{text('emojiFindTitle')}</h2>
        <button
          type="button"
          className="emoji-close"
          aria-label={text('emojiFindClose')}
          title={text('emojiFindClose')}
          onPointerDown={(event) => {
            if (event.isPrimary && event.button === 0) event.preventDefault();
          }}
          onClick={(event) => {
            if (event.nativeEvent.isTrusted) actions.close();
          }}
        >
          ×
        </button>
      </div>
      <div className="emoji-search">
        <input
          ref={attachInput}
          type="text"
          dir="auto"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          aria-label={text('emojiFindInputLabel')}
          placeholder={text('emojiFindPlaceholder')}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
          }}
          onKeyDown={onInputKeyDown}
        />
        <button
          type="button"
          className="primary"
          onPointerDown={(event) => {
            if (event.isPrimary && event.button === 0) event.preventDefault();
          }}
          onClick={(event) => {
            if (event.nativeEvent.isTrusted) submit(value);
          }}
        >
          {text('emojiFindSubmit')}
        </button>
      </div>
      <div className="emoji-examples">
        <span>{text('emojiFindExamplesLabel')}</span>
        {(['emojiFindExample1', 'emojiFindExample2', 'emojiFindExample3'] as const).map((key) => {
          const example = text(key);
          return (
            <button
              key={key}
              type="button"
              onPointerDown={(event) => {
                if (event.isPrimary && event.button === 0) event.preventDefault();
              }}
              onClick={(event) => {
                if (!event.nativeEvent.isTrusted) return;
                setValue(example);
                submit(example);
              }}
            >
              {example}
            </button>
          );
        })}
      </div>
      <div className="emoji-body">
        {view.status === 'working' && (
          <div className="emoji-working" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>{text('emojiFindSearching')}</span>
          </div>
        )}
        {view.status === 'results' && (
          <>
            <div className="emoji-meta">
              <span role="status">{fill(text('emojiFindMatches'), { description })}</span>
            </div>
            <CandidateGrid candidates={view.candidates} locale={locale} pick={actions.pick} />
          </>
        )}
        {view.status === 'empty' && (
          <p className="emoji-status" role="status">
            {fill(text('emojiFindEmpty'), { description })}
          </p>
        )}
        {view.status === 'empty-description' && (
          <p className="emoji-status" role="status">
            {text('emojiFindEmptyDescription')}
          </p>
        )}
        {view.status === 'too-long' && (
          <p className="emoji-status" role="status">
            {text('emojiFindTooLong')}
          </p>
        )}
        {view.status === 'failed' && (
          <p className="emoji-status" role="status">
            {text('emojiFindFailed')}
          </p>
        )}
        {view.status === 'timed-out' && (
          <p className="emoji-status" role="status">
            {text('emojiFindTimedOut')}
          </p>
        )}
        {view.status === 'stale' && (
          <p className="emoji-status" role="status">
            {text('emojiFindStale')}
          </p>
        )}
        {view.status === 'insert-failed' && (
          <p className="emoji-status" role="status">
            {text('emojiFindInsertFailed')}
          </p>
        )}
        {!working && view.status === 'idle' && <p className="emoji-tip">{text('emojiFindIdle')}</p>}
        {working && (
          <div className="emoji-retry">
            <button
              type="button"
              onPointerDown={(event) => {
                if (event.isPrimary && event.button === 0) event.preventDefault();
              }}
              onClick={(event) => {
                if (event.nativeEvent.isTrusted) actions.cancelMatch();
              }}
            >
              {text('emojiFindCancel')}
            </button>
          </div>
        )}
        {(view.status === 'failed' || view.status === 'timed-out') && (
          <div className="emoji-retry">
            <button
              type="button"
              className="primary"
              onPointerDown={(event) => {
                if (event.isPrimary && event.button === 0) event.preventDefault();
              }}
              onClick={(event) => {
                if (event.nativeEvent.isTrusted) submit(value);
              }}
            >
              {text('emojiFindRetry')}
            </button>
          </div>
        )}
      </div>
      <p className="emoji-foot">{text('emojiFindFooter')}</p>
    </section>
  );
}
