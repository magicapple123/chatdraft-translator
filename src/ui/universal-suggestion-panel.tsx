import { useEffect } from 'react';

import type { MessageKey } from '../i18n/en';
import { renderMessage } from '../i18n/messages';
import type { UiLocale } from '../settings/preferences';
import type { PreviewPlacement } from './universal-panel-placement';
import type { UniversalPanel } from './universal-panel-types';

export function SuggestionChoices({
  state,
  locale,
  placement,
}: {
  state: Extract<UniversalPanel, { kind: 'suggestion-choices' }>;
  locale: UiLocale;
  placement: PreviewPlacement;
}) {
  const text = (key: MessageKey) => renderMessage(locale, key);
  useEffect(() => {
    const view = globalThis.document?.defaultView;
    if (!view) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !event.isTrusted || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      state.cancel();
    };
    view.addEventListener('keydown', onKeyDown, true);
    return () => view.removeEventListener('keydown', onKeyDown, true);
  }, [state]);
  return (
    <section
      className="panel preview choices"
      aria-labelledby="suggestion-title"
      lang={locale}
      style={{
        left: placement.left,
        top: placement.anchorY,
        width: placement.width,
        maxHeight: placement.maxHeight,
        translate: placement.above ? '0 -100%' : undefined,
      }}
    >
      <h2 id="suggestion-title" role="status">
        {text('universalSuggestionChooseTitle')}
      </h2>
      <div className="blocks suggestions">
        {state.suggestions.map((suggestion, index) => (
          <button
            key={index}
            type="button"
            className="suggestion"
            dir="auto"
            onPointerDown={(event) => {
              if (event.isPrimary && event.button === 0) event.preventDefault();
            }}
            onClick={(event) => {
              if (event.nativeEvent.isTrusted) state.choose(index);
            }}
          >
            {suggestion}
          </button>
        ))}
      </div>
      <div className="actions">
        <button
          type="button"
          onPointerDown={(event) => {
            if (event.isPrimary && event.button === 0) event.preventDefault();
          }}
          onClick={(event) => {
            if (event.nativeEvent.isTrusted) state.cancel();
          }}
        >
          {text('universalCancel')}
        </button>
      </div>
    </section>
  );
}
