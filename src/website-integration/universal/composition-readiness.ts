export interface CompositionReadiness {
  readonly idle: boolean;
  readonly revision: number;
}

const modifierKeys = new Set([
  'Alt',
  'AltGraph',
  'CapsLock',
  'Control',
  'Fn',
  'FnLock',
  'Meta',
  'OS',
  'Shift',
  'Super',
]);

/**
 * Observe only trusted interaction metadata for the selected field.
 *
 * A newly injected observer has no earlier composition history. Treat that first
 * invocation as ready so typing followed directly by Translate works without a
 * focus round trip. Once attached, any observed composition blocks translation
 * until it ends; the page shortcut listener also ignores composing key chords.
 */
export function observeComposition(
  element: HTMLElement,
  signal: AbortSignal,
): CompositionReadiness {
  let composing = false;
  let revision = 0;
  const options = { capture: true, signal };

  const apply = (event: Event, next: boolean) => {
    if (event.target !== element) return;
    revision += 1;
    if (event.isTrusted) composing = next;
  };
  element.addEventListener('compositionstart', (event) => apply(event, true), options);
  element.addEventListener('compositionupdate', (event) => apply(event, true), options);
  element.addEventListener(
    'compositionend',
    (event) => {
      if (event.target !== element) return;
      // Chromium can report the browser's real compositionend as untrusted
      // (observed with Windows Microsoft Pinyin). A trusted start/update puts
      // this observer into composing; that end event is still the authoritative
      // signal that the user's composition has finished.
      revision += 1;
      composing = false;
    },
    options,
  );
  for (const kind of ['beforeinput', 'input'] as const) {
    element.addEventListener(
      kind,
      (event) => {
        if (!(event instanceof InputEvent) || event.target !== element) return;
        // The next non-composing input confirms a committed edit. A cancellable
        // beforeinput only marks a change, even when it is insertCompositionText.
        if (kind === 'input' && !event.isComposing) {
          apply(event, false);
        } else if (event.isComposing || event.inputType === 'insertCompositionText') {
          apply(event, true);
        } else {
          revision += 1;
        }
      },
      options,
    );
  }
  element.addEventListener(
    'focusout',
    (event) => {
      if (!event.isTrusted || event.target !== element) return;
      revision += 1;
      composing = false;
    },
    options,
  );
  element.addEventListener(
    'focusin',
    (event) => {
      if (!event.isTrusted || event.target !== element) return;
      revision += 1;
      composing = false;
    },
    options,
  );
  // Windows Microsoft Pinyin also produces a trusted non-composing key release
  // after the candidate choice. Keep that as a fallback when the browser omits
  // compositionend. The window capture runs before the page-shortcut listener
  // can stop it.
  const confirmKey = (event: KeyboardEvent): void => {
    if (!event.isTrusted || event.isComposing || modifierKeys.has(event.key)) return;
    if (event.type === 'keydown' && event.keyCode === 229) return;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (!path.includes(element)) return;
    if (!composing) return;
    composing = false;
    revision += 1;
  };
  const view = element.ownerDocument.defaultView;
  view?.addEventListener('keydown', confirmKey, options);
  view?.addEventListener('keyup', confirmKey, options);
  return {
    get idle() {
      return !signal.aborted && !composing;
    },
    get revision() {
      return revision;
    },
  };
}
