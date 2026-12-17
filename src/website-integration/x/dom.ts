import { editorAllowsEditing } from '../editor/editor-contract';
import {
  articleSelector,
  composerSelectors,
  dmAriaLabel,
  messageEntrySelector,
  newPostExcludedLabel,
  replyAriaLabel,
  type XMode,
} from './config';

export function visibleElement(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  return (
    element.isConnected &&
    element.getClientRects().length > 0 &&
    element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
    view?.getComputedStyle(element).visibility === 'visible'
  );
}

function composerLabel(element: HTMLElement): string {
  return (
    element.getAttribute('aria-label') ??
    element.getAttribute('aria-placeholder') ??
    element.getAttribute('placeholder') ??
    ''
  );
}

/** Every visible in-scope composer candidate, deduplicated. Fail closed on count. */
export function composerCandidates(document: Document, mode: XMode): HTMLElement[] {
  const accepted: HTMLElement[] = [];
  for (const css of composerSelectors) {
    for (const element of Array.from(document.querySelectorAll<HTMLElement>(css))) {
      if (accepted.includes(element)) continue;
      if (!visibleElement(element) || !editorAllowsEditing(element)) continue;
      if (
        element.getAttribute('role') !== 'textbox' ||
        !element.isContentEditable ||
        element.contentEditable !== 'true'
      ) {
        continue;
      }
      const label = composerLabel(element);
      if (newPostExcludedLabel.test(label)) continue;
      const testid = element.getAttribute('data-testid') ?? '';
      const labelMatches = replyAriaLabel.test(label) || dmAriaLabel.test(label);
      // data-testid tweetTextarea_0 is the stable Draft.js hook; aria-label confirms intent.
      if (testid !== 'tweetTextarea_0' && !labelMatches) continue;
      if (mode === 'dm' && replyAriaLabel.test(label) && !dmAriaLabel.test(label)) continue;
      accepted.push(element);
    }
  }
  return accepted;
}

/** Mounted transcript rows for the current mode: DM entries or thread articles. */
export function transcriptRows(document: Document, mode: XMode): HTMLElement[] {
  const css = mode === 'dm' ? messageEntrySelector : articleSelector;
  return Array.from(document.querySelectorAll<HTMLElement>(css)).filter(visibleElement);
}
