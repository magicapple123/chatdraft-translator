import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import type { MessageKey } from '../i18n/en';
import {
  capturePageShortcut,
  displayPageShortcut,
  matchesPageShortcut,
  type PageShortcut,
} from '../settings/page-shortcuts';

interface PageShortcutCaptureProps {
  readonly id: string;
  readonly label: MessageKey;
  readonly value: PageShortcut | null;
  readonly otherShortcut: PageShortcut | null;
  readonly disabled: boolean;
  text(key: MessageKey): string;
  save(value: PageShortcut | null): Promise<boolean>;
}

export function PageShortcutCapture({
  id,
  label,
  value,
  otherShortcut,
  disabled,
  text,
  save,
}: PageShortcutCaptureProps) {
  const [mode, setMode] = useState<'idle' | 'capture' | 'test'>('idle');
  const [feedback, setFeedback] = useState<MessageKey>();
  const captureButton = useRef<HTMLButtonElement>(null);
  const chord = displayPageShortcut(value);

  useEffect(() => {
    if (mode !== 'test') return;
    const timer = window.setTimeout(() => {
      setMode('idle');
      setFeedback('pageShortcutTestTimeout');
      requestAnimationFrame(() => captureButton.current?.focus());
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [mode]);

  function focusCaptureButton(): void {
    requestAnimationFrame(() => {
      const button = captureButton.current;
      const active = document.activeElement;
      if (
        button &&
        (!active || active === document.body || button.parentElement?.contains(active))
      ) {
        button.focus();
      }
    });
  }

  function finish(message?: MessageKey): void {
    setMode('idle');
    setFeedback(message);
    focusCaptureButton();
  }

  async function saveShortcut(shortcut: PageShortcut | null): Promise<void> {
    if (shortcut && shortcut === otherShortcut) {
      finish('pageShortcutDuplicate');
      return;
    }
    finish((await save(shortcut)) ? 'pageShortcutSaved' : 'settingsConflict');
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (mode === 'idle') return;
    const keyboardEvent = event.nativeEvent;
    if (!keyboardEvent.isTrusted) return;
    if (keyboardEvent.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish();
      return;
    }
    if (keyboardEvent.isComposing || keyboardEvent.keyCode === 229) return;

    if (mode === 'test') {
      if (matchesPageShortcut(value, keyboardEvent)) {
        event.preventDefault();
        event.stopPropagation();
        finish('pageShortcutTestSuccess');
      }
      return;
    }

    const shortcut = capturePageShortcut(keyboardEvent);
    if (!shortcut) {
      setFeedback('pageShortcutCaptureInvalid');
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    void saveShortcut(shortcut);
  }

  return (
    <div className="page-shortcut-control" role="group" aria-labelledby={`${id}-label`}>
      <h3 id={`${id}-label`}>{text(label)}</h3>
      <p className="page-shortcut-value">
        {chord ? <kbd dir="ltr">{chord}</kbd> : text('shortcutUnassigned')}
      </p>
      <div
        className="provider-actions"
        tabIndex={-1}
        onKeyDownCapture={handleKeyDown}
        aria-describedby={`${id}-status`}
      >
        <button
          ref={captureButton}
          type="button"
          className="secondary-button"
          disabled={disabled || mode !== 'idle'}
          onClick={(event) => {
            if (!event.nativeEvent.isTrusted) return;
            setMode('capture');
            setFeedback('pageShortcutCapturePrompt');
            event.currentTarget.parentElement?.focus();
          }}
        >
          {text('pageShortcutSet')}
        </button>
        <button
          type="button"
          disabled={disabled || mode !== 'idle' || value === null}
          onClick={(event) => {
            if (!event.nativeEvent.isTrusted) return;
            setMode('test');
            setFeedback('pageShortcutTestPrompt');
            event.currentTarget.parentElement?.focus();
          }}
        >
          {text('pageShortcutTest')}
        </button>
        {value !== null && (
          <button
            type="button"
            disabled={disabled || mode !== 'idle'}
            onClick={() => void saveShortcut(null)}
          >
            {text('pageShortcutClear')}
          </button>
        )}
      </div>
      <p
        id={`${id}-status`}
        className="setting-note"
        role={feedback ? 'status' : undefined}
        aria-live={feedback ? 'polite' : undefined}
      >
        {feedback && text(feedback)}
      </p>
    </div>
  );
}
