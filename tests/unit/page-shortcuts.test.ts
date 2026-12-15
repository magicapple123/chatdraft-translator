import { describe, expect, it } from 'vitest';

import {
  capturePageShortcut,
  displayPageShortcut,
  matchesPageShortcut,
  pageShortcutSchema,
} from '../../src/settings/page-shortcuts';

function keyboardEvent(overrides: Partial<KeyboardEvent> = {}): KeyboardEvent {
  return {
    code: 'KeyT',
    keyCode: 0,
    isComposing: false,
    ctrlKey: true,
    altKey: true,
    shiftKey: true,
    metaKey: false,
    getModifierState: () => false,
    ...overrides,
  } as KeyboardEvent;
}

describe('in-page shortcuts', () => {
  it('captures and formats only the supported chord', () => {
    const chord = capturePageShortcut(keyboardEvent());
    expect(chord).toBe('Ctrl+Alt+Shift+KeyT');
    expect(pageShortcutSchema.safeParse(chord).success).toBe(true);
    expect(displayPageShortcut(chord ?? null)).toBe('Ctrl + Alt + Shift + T');
  });

  it.each([
    { ctrlKey: false },
    { altKey: false },
    { shiftKey: false },
    { metaKey: true },
    { code: 'ArrowLeft' },
    { code: 'Digit1' },
    { getModifierState: () => true },
    { isComposing: true },
    { keyCode: 229 },
  ])('rejects unsupported or browser and input-method key events', (overrides) => {
    expect(capturePageShortcut(keyboardEvent(overrides))).toBeUndefined();
  });

  it('matches only the exact configured chord', () => {
    expect(matchesPageShortcut('Ctrl+Alt+Shift+KeyT', keyboardEvent())).toBe(true);
    expect(matchesPageShortcut('Ctrl+Alt+Shift+KeyT', keyboardEvent({ code: 'KeyU' }))).toBe(false);
    expect(matchesPageShortcut(null, keyboardEvent())).toBe(false);
  });

  it('rejects browser-level shortcuts outside its deliberately narrow format', () => {
    for (const shortcut of [
      'Ctrl+L',
      'Alt+ArrowLeft',
      'Ctrl+Shift+KeyT',
      'Meta+KeyT',
      'Ctrl+Alt+Shift+F5',
    ]) {
      expect(pageShortcutSchema.safeParse(shortcut).success).toBe(false);
    }
  });
});
