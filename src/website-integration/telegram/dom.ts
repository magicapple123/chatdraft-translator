import { editorAllowsEditing } from '../editor/editor-contract';
import {
  composerRules,
  excludedComposerSelectors,
  editingIndicatorSelectors,
  transcriptSelectors,
  type ComposerSignal,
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

function matchesSignal(element: HTMLElement, signal: ComposerSignal): boolean {
  if (signal.role && element.getAttribute('role') !== signal.role) return false;
  if (signal.contentEditable && element.contentEditable !== signal.contentEditable) return false;
  if (!element.isContentEditable) return false;
  const label = element.getAttribute('aria-label') ?? '';
  const placeholder =
    element.getAttribute('aria-placeholder') ?? element.getAttribute('placeholder') ?? '';
  const testid = element.getAttribute('data-testid') ?? '';
  const labelOk = !signal.ariaLabel || label === '' || signal.ariaLabel.test(label);
  const placeholderOk =
    !signal.ariaPlaceholder || placeholder === '' || signal.ariaPlaceholder.test(placeholder);
  const testidOk = signal.dataTestid === undefined || signal.dataTestid.includes(testid) || labelOk;
  return labelOk && placeholderOk && testidOk;
}

function excluded(element: HTMLElement): boolean {
  return excludedComposerSelectors.some((css) => element.matches(css));
}

function isEditingComposer(element: HTMLElement): boolean {
  return editingIndicatorSelectors.some((css) => element.closest(css) !== null);
}

/** Every visible message composer candidate, deduplicated. Fail closed on count. */
export function composerCandidates(document: Document): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const rule of composerRules) {
    for (const element of Array.from(document.querySelectorAll<HTMLElement>(rule.css))) {
      if (
        !found.includes(element) &&
        visibleElement(element) &&
        !excluded(element) &&
        !isEditingComposer(element) &&
        editorAllowsEditing(element) &&
        matchesSignal(element, rule.signal)
      ) {
        found.push(element);
      }
    }
  }
  return found;
}

/** Visible transcript containers mounted in the current chat view. */
export function transcriptContainers(document: Document): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const css of transcriptSelectors) {
    for (const element of Array.from(document.querySelectorAll<HTMLElement>(css))) {
      if (visibleElement(element) && !found.includes(element)) found.push(element);
    }
  }
  return found;
}
