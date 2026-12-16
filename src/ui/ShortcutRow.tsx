import { Fragment } from 'react';

import type { MessageKey } from '../i18n/en';
import type { ShortcutTestCommand } from '../shortcut-test-protocol';
import type { useShortcutTest } from './use-shortcut-test';

interface ShortcutRowProps {
  readonly command: ShortcutTestCommand;
  readonly label: string;
  readonly shortcut: string | undefined;
  text(key: MessageKey): string;
  readonly test: ReturnType<typeof useShortcutTest>;
}

export function ShortcutRow({ command, label, shortcut, text, test }: ShortcutRowProps) {
  const active = test.state.active === command;
  const waiting = active && test.state.status === 'waiting';
  const result = test.state.command === command ? test.state.status : 'idle';
  const needsAssignment = !shortcut;
  const unavailable = needsAssignment || test.state.active !== null;

  return (
    <div className="shortcut-row" role="group" aria-label={label}>
      <div className="shortcut-row-main">
        <span className="shortcut-label">{label}</span>
        <ShortcutKeys value={shortcut} empty={text('shortcutUnassigned')} />
        <button
          type="button"
          className="shortcut-test-button"
          disabled={unavailable}
          aria-label={waiting ? text('shortcutTesting') : text('shortcutTest')}
          title={needsAssignment ? text('shortcutTestNeedsAssignment') : undefined}
          onClick={() => test.start(command)}
        >
          {waiting ? text('shortcutTesting') : text('shortcutTest')}
        </button>
      </div>
      {needsAssignment && <p className="shortcut-hint">{text('shortcutTestNeedsAssignment')}</p>}
      {waiting && (
        <div className="shortcut-test-waiting">
          <span role="status">{text('shortcutTestWaiting').replace('{keys}', shortcut ?? '')}</span>
          <button type="button" onClick={test.cancel}>
            {text('shortcutTestCancel')}
          </button>
        </div>
      )}
      {result === 'success' && (
        <p className="shortcut-test-result" role="status">
          {text('shortcutTestSuccess')}
        </p>
      )}
      {result === 'timeout' && (
        <p className="shortcut-test-result shortcut-test-error" role="status">
          {text('shortcutTestTimeout')}
        </p>
      )}
    </div>
  );
}

function ShortcutKeys({ value, empty }: { value: string | undefined; empty: string }) {
  if (!value) return <span className="shortcut-unassigned">{empty}</span>;
  const keys = value
    .split('+')
    .map((key) => key.trim())
    .filter(Boolean);
  return (
    <span className="shortcut-chord" aria-label={value}>
      {keys.map((key, index) => (
        <Fragment key={key + index}>
          {index > 0 && <span aria-hidden="true">+</span>}
          <kbd aria-hidden="true" dir="ltr">
            {key}
          </kbd>
        </Fragment>
      ))}
    </span>
  );
}
