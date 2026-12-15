import { Fragment, useEffect, useState } from 'react';

import type { MessageKey } from '../i18n/en';
import type { TranslationSettingsView } from '../runtime/settings-protocol';
import type { ReadShortcutAssignments, ShortcutAssignments } from '../runtime/shortcut-assignments';
import type { PreferencesPatch } from '../settings/translation-preferences';
import { PageShortcutCapture } from './PageShortcutCapture';
import { SettingRow } from './settings/settings-controls';
import { SettingsDialog } from './settings/SettingsDialog';

interface ShortcutSettingsProps {
  readonly readAssignments: ReadShortcutAssignments;
  readonly preferences: TranslationSettingsView['preferences'] | undefined;
  readonly disabled: boolean;
  readonly error?: string | undefined;
  text(key: MessageKey): string;
  save(patch: PreferencesPatch): Promise<boolean>;
}

export function ShortcutSettings({
  readAssignments,
  preferences,
  disabled,
  error,
  text,
  save,
}: ShortcutSettingsProps) {
  const [assignments, setAssignments] = useState<ShortcutAssignments>();
  const [manageOpen, setManageOpen] = useState(false);

  useEffect(() => {
    let refreshId = 0;
    function refresh(): void {
      const id = ++refreshId;
      void readAssignments().then((result) => {
        if (id === refreshId) setAssignments(result);
      });
    }
    function refreshWhenVisible(): void {
      if (document.visibilityState === 'visible') refresh();
    }

    refresh();
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      refreshId += 1;
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [readAssignments]);

  return (
    <div className="shortcut-settings">
      {assignments?.state === 'ready' ? (
        <div className="shortcut-browser-list">
          <SettingRow
            label={text('shortcutTranslate')}
            control={
              <ShortcutKeys value={assignments.translate} empty={text('shortcutUnassigned')} />
            }
          />
          <SettingRow
            label={text('shortcutUndo')}
            control={<ShortcutKeys value={assignments.undo} empty={text('shortcutUnassigned')} />}
          />
        </div>
      ) : (
        <p className="setting-note" role="status">
          {text(assignments ? 'shortcutUnavailable' : 'shortcutLoading')}
        </p>
      )}
      <div className="shortcut-help">
        <p className="shortcut-note">{text('shortcutManagement')}</p>
        <p className="shortcut-addresses">
          <code>chrome://extensions/shortcuts</code>
          <span aria-hidden="true">·</span>
          <code>edge://extensions/shortcuts</code>
        </p>
      </div>
      <SettingRow
        label={text('pageShortcutHeading')}
        description={<span id="page-shortcut-description">{text('pageShortcutDescription')}</span>}
        control={
          <button
            id="manage-page-shortcuts"
            type="button"
            aria-describedby="page-shortcut-description"
            disabled={disabled || !preferences}
            onClick={() => setManageOpen(true)}
          >
            {text('pageShortcutManage')}
          </button>
        }
      />
      <SettingsDialog
        open={manageOpen}
        title={text('pageShortcutHeading')}
        closeLabel={text('universalClose')}
        error={error}
        onClose={() => setManageOpen(false)}
      >
        <p className="setting-note dialog-lead">{text('pageShortcutManagement')}</p>
        <p className="setting-note">{text('pageShortcutConflict')}</p>
        {preferences && (
          <>
            <PageShortcutCapture
              id="page-shortcut-translate"
              label="pageShortcutTranslate"
              value={preferences.translatePageShortcut}
              otherShortcut={preferences.undoPageShortcut}
              disabled={disabled}
              text={text}
              save={(value) => save({ translatePageShortcut: value })}
            />
            <PageShortcutCapture
              id="page-shortcut-undo"
              label="pageShortcutUndo"
              value={preferences.undoPageShortcut}
              otherShortcut={preferences.translatePageShortcut}
              disabled={disabled}
              text={text}
              save={(value) => save({ undoPageShortcut: value })}
            />
          </>
        )}
      </SettingsDialog>
    </div>
  );
}

function ShortcutKeys({ value, empty }: { value: string | undefined; empty: string }) {
  if (!value) return <span>{empty}</span>;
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
