import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';

import type { MessageKey } from '../i18n/en';
import type { ReadShortcutAssignments, ShortcutAssignments } from '../runtime/shortcut-assignments';
import { detectShortcutBrowser, type ShortcutBrowser } from './shortcut-browser';
import { SettingGroup } from './settings/settings-controls';
import { ShortcutRow } from './ShortcutRow';
import { useShortcutTest } from './use-shortcut-test';

interface ShortcutSettingsProps {
  readonly readAssignments: ReadShortcutAssignments;
  text(key: MessageKey): string;
}

const chromeAddress = 'chrome://extensions/shortcuts';
const edgeAddress = 'edge://extensions/shortcuts';

const browserCopy: Record<ShortcutBrowser, MessageKey> = {
  chrome: 'shortcutsBrowserChrome',
  edge: 'shortcutsBrowserEdge',
  unknown: 'shortcutsBrowserUnknown',
};

async function writeClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      // Keep the failed result from execCommand.
    }
    area.remove();
    return copied;
  }
}

export function ShortcutSettings({ readAssignments, text }: ShortcutSettingsProps) {
  const [assignments, setAssignments] = useState<ShortcutAssignments>();
  const [shortcutBrowser] = useState<ShortcutBrowser>(() => detectShortcutBrowser());
  const [copied, setCopied] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);
  const test = useShortcutTest();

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

  async function copy(address: string): Promise<void> {
    const copiedNow = await writeClipboard(address);
    setCopied(copiedNow ? address : null);
    setCopyFailed(!copiedNow);
  }

  async function openSettings(): Promise<void> {
    const url = shortcutBrowser === 'edge' ? edgeAddress : chromeAddress;
    try {
      await browser.tabs.create({ url });
      setOpenFailed(false);
    } catch {
      setOpenFailed(true);
    }
  }

  const ready = assignments?.state === 'ready' ? assignments : undefined;

  return (
    <div className="shortcut-settings">
      <SettingGroup
        id="shortcuts-browser-heading"
        title={text('shortcutsBrowserHeading')}
        icon="keys"
      >
        <p className="shortcut-browser-description">{text('shortcutsBrowserDescription')}</p>
        {ready ? (
          <div className="shortcut-browser-list">
            <ShortcutRow
              command="translate-draft"
              label={text('shortcutTranslate')}
              shortcut={ready.translate}
              text={text}
              test={test}
            />
            <ShortcutRow
              command="suggest-reply"
              label={text('shortcutReplySuggestion')}
              shortcut={ready.replySuggestion}
              text={text}
              test={test}
            />
            <ShortcutRow
              command="find-emoji"
              label={text('shortcutEmoji')}
              shortcut={ready.emoji}
              text={text}
              test={test}
            />
            <ShortcutRow
              command="undo-translation"
              label={text('shortcutUndo')}
              shortcut={ready.undo}
              text={text}
              test={test}
            />
            <p className="shortcut-note">{text('shortcutTestNote')}</p>
          </div>
        ) : (
          <p className="setting-note" role="status">
            {text(assignments ? 'shortcutUnavailable' : 'shortcutLoading')}
          </p>
        )}
        <div className="shortcut-browser-help">
          <p className="shortcut-note">{text(browserCopy[shortcutBrowser])}</p>
          {shortcutBrowser === 'unknown' ? (
            <div className="shortcut-address-list">
              {[chromeAddress, edgeAddress].map((address) => (
                <div key={address} className="shortcut-address-row">
                  <code>{address}</code>
                  <button type="button" onClick={() => void copy(address)}>
                    {text('shortcutCopyAddress')}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <>
              <button
                id="open-browser-shortcuts"
                type="button"
                className="shortcut-open-button"
                onClick={() => void openSettings()}
              >
                {text(shortcutBrowser === 'edge' ? 'shortcutOpenEdge' : 'shortcutOpenChrome')}
              </button>
              <div className="shortcut-address-row">
                <code>{shortcutBrowser === 'edge' ? edgeAddress : chromeAddress}</code>
                <button
                  type="button"
                  onClick={() =>
                    void copy(shortcutBrowser === 'edge' ? edgeAddress : chromeAddress)
                  }
                >
                  {text('shortcutCopyAddress')}
                </button>
              </div>
            </>
          )}
          {openFailed && (
            <p role="alert" className="shortcut-open-error">
              {text('shortcutOpenFailed')}
            </p>
          )}
          <span role="status" aria-live="polite" className="shortcut-copy-status">
            {copied ? text('shortcutCopied') : ''}
          </span>
          {copyFailed && (
            <p role="alert" className="shortcut-copy-error">
              {text('shortcutCopyFailed')}
            </p>
          )}
        </div>
      </SettingGroup>
    </div>
  );
}
