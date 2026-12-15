import { z } from 'zod';

const shortcutPattern = /^Ctrl\+Alt\+Shift\+Key[A-Z]$/u;

export const pageShortcutSchema = z.string().regex(shortcutPattern);
export type PageShortcut = z.infer<typeof pageShortcutSchema>;
export type PageShortcutAction = 'translate' | 'undo';

export function capturePageShortcut(event: KeyboardEvent): PageShortcut | undefined {
  if (
    event.isComposing ||
    event.keyCode === 229 ||
    !event.ctrlKey ||
    !event.altKey ||
    !event.shiftKey ||
    event.metaKey ||
    event.getModifierState('AltGraph') ||
    !/^Key[A-Z]$/u.test(event.code)
  ) {
    return undefined;
  }

  const shortcut = `Ctrl+Alt+Shift+${event.code}`;
  return pageShortcutSchema.safeParse(shortcut).success ? shortcut : undefined;
}

export function matchesPageShortcut(shortcut: PageShortcut | null, event: KeyboardEvent): boolean {
  return shortcut !== null && capturePageShortcut(event) === shortcut;
}

export function displayPageShortcut(shortcut: PageShortcut | null): string | undefined {
  return shortcut?.replaceAll('+', ' + ').replace('Key', '');
}
