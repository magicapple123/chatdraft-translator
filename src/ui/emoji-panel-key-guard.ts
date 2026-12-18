export interface EmojiPanelKeyGuardOptions {
  readonly input: HTMLInputElement;
  readonly composing: () => boolean;
  submit(description: string): void;
  close(): void;
}

/**
 * The site's own document-level key handlers run before listeners inside the shadow tree.
 * Chat sites (Telegram Web A among them) treat an Enter whose retargeted target is a
 * plain host div as "send the draft". This window capture guard owns every key aimed at
 * the panel before any document handler can see it, so Enter/Escape never leave the panel.
 */
export function installEmojiPanelKeyGuard(options: EmojiPanelKeyGuardOptions): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (!event.isTrusted) return;
    const root = options.input.getRootNode();
    if (!(root instanceof ShadowRoot) || event.target !== root.host) return;
    event.stopImmediatePropagation();
    if (event.type !== 'keydown') return;
    if (event.key === 'Escape') {
      event.preventDefault();
      options.close();
      return;
    }
    if (
      event.key === 'Enter' &&
      root.activeElement === options.input &&
      !options.composing() &&
      !event.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault();
      options.submit(options.input.value.trim());
    }
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keypress', onKey, true);
  window.addEventListener('keyup', onKey, true);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keypress', onKey, true);
    window.removeEventListener('keyup', onKey, true);
  };
}
