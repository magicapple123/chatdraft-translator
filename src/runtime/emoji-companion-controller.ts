import { browser } from 'wxt/browser';

import { renderMessage } from '../i18n/messages';
import type { UiLocale } from '../settings/preferences';
import { createEmojiCompanion } from '../ui/emoji-companion';
import { focusedInvocationEditor } from './universal-action';
import {
  universalCompanionReplySchema,
  type UniversalScope,
} from './translation-wire';

export interface EmojiCompanionController {
  /** Hide while another panel owns the page chrome. */
  suspend(): void;
  /** Re-evaluate the focused composer, e.g. after a panel closes. */
  probeFocused(): void;
  dispose(): void;
}

const focusableEditable =
  'input, textarea, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';

/**
 * Shows the companion 😊 button only after the background confirms that
 * Emoji finder is enabled and authorized for this site and that the focused
 * element is a supported composer. No draft text ever leaves the page here.
 */
export function installEmojiCompanion(document: Document): EmojiCompanionController {
  let scope: UniversalScope | undefined;
  let anchor: HTMLElement | undefined;
  let locale: UiLocale = 'en';
  let suspended = false;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const companion = createEmojiCompanion(document, () => {
    if (!scope || suspended) return;
    void browser.runtime
      .sendMessage({ kind: 'universal.open-emoji', scope })
      .catch(() => undefined);
    anchor = undefined;
    companion.hide();
  });

  function hide(): void {
    anchor = undefined;
    scope = undefined;
    companion.hide();
  }

  async function probeFor(url: string, element: HTMLElement, mine: number): Promise<void> {
    const response: unknown = await browser.runtime
      .sendMessage({ kind: 'universal.companion', url })
      .catch(() => null);
    if (mine !== generation || suspended) return;
    const parsed = universalCompanionReplySchema.safeParse(response);
    if (!parsed.success || document.URL !== url || document.activeElement !== element) {
      hide();
      return;
    }
    const found = focusedInvocationEditor(document, parsed.data.paths);
    if (!found || found.element !== element) {
      hide();
      return;
    }
    scope = parsed.data.scope;
    locale = parsed.data.locale;
    anchor = element;
    const label = renderMessage(locale, 'emojiFindButtonAria');
    companion.show(element, label, label);
  }

  function probeFocused(): void {
    if (suspended) return;
    const element = document.activeElement;
    if (!(element instanceof HTMLElement) || anchor === element) return;
    if (!element.matches(focusableEditable) && !element.isContentEditable) return;
    const mine = ++generation;
    const url = document.URL;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void probeFor(url, element, mine);
    }, 120);
  }

  function onFocusIn(event: FocusEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (!target.matches(focusableEditable) && !target.isContentEditable) return;
    probeFocused();
  }

  function onFocusOut(event: FocusEvent): void {
    if (companion.isHostTarget(event.relatedTarget)) return;
    const next = event.relatedTarget;
    if (next instanceof HTMLElement && next === anchor) return;
    generation += 1;
    hide();
  }

  document.addEventListener('focusin', onFocusIn, true);
  document.addEventListener('focusout', onFocusOut, true);

  return {
    suspend() {
      suspended = true;
      generation += 1;
      hide();
    },
    probeFocused() {
      suspended = false;
      probeFocused();
    },
    dispose() {
      suspended = true;
      generation += 1;
      if (timer !== undefined) clearTimeout(timer);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
      hide();
      companion.dispose();
    },
  };
}