import { createRoot } from 'react-dom/client';

import type { UiLocale } from '../settings/preferences';
import { EmojiFinderPanel } from './emoji-finder-panel';
import type { EmojiFinderPanelProps } from './emoji-finder-panel-types';
import { Panel, type UniversalPanel } from './universal-panel-view';
import emojiCss from './emoji-finder-panel.css?inline';
import css from './universal-panel.css?inline';

export {
  outcomeMessage,
  suggestionOutcomeMessage,
  universalNoticeLifetimeMs,
  type UniversalPanel,
} from './universal-panel-view';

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

/** The isolated document owns the panel. Its preview text stays inside a closed shadow tree. */
export function createUniversalControls(document: Document) {
  const host = document.createElement('div');
  host.setAttribute('data-chatdraft-universal-host', '');
  host.style.cssText = hostIsolationCss;
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = new CSSStyleSheet();
  style.replaceSync(css + '\n' + emojiCss);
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
    showEmoji(editor: HTMLElement, props: Omit<EmojiFinderPanelProps, 'editor'>) {
      if (host.parentNode !== document.documentElement) {
        document.documentElement.append(host);
      }
      owner = editor;
      root.render(
        <EmojiFinderPanel key={props.sessionKey} editor={editor} {...props} />,
      );
    },
    hideEmoji() {
      owner = undefined;
      root.render(null);
    },
    ownsFocus,
    dispose(): void {
      root.unmount();
      host.remove();
    },
  };
}
