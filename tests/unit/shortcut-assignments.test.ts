import { describe, expect, it } from 'vitest';

import { readShortcutAssignments } from '../../src/runtime/shortcut-assignments';

describe('browser shortcut assignments', () => {
  it('displays the assignments the browser reports for this extension', async () => {
    const result = await readShortcutAssignments(async () => [
      { name: '_execute_action', shortcut: 'Alt+8' },
      { name: 'undo-translation', shortcut: 'Ctrl+Shift+8' },
      { name: 'suggest-reply', shortcut: 'Ctrl+Shift+7' },
      { name: 'find-emoji', shortcut: 'Ctrl+Shift+6' },
      { name: 'translate-draft', shortcut: 'Ctrl+Shift+9' },
    ]);

    expect(result).toEqual({
      state: 'ready',
      translate: 'Ctrl+Shift+9',
      replySuggestion: 'Ctrl+Shift+7',
      emoji: 'Ctrl+Shift+6',
      undo: 'Ctrl+Shift+8',
    });
  });

  it('represents missing and blank assignments without inferring keys from the manifest', async () => {
    const result = await readShortcutAssignments(async () => [
      { name: 'translate-draft', shortcut: ' ' },
      { name: 'suggest-reply', shortcut: '' },
      { name: 'find-emoji', shortcut: '' },
      { shortcut: 'Ctrl+Alt+1' },
      { name: 'different-command', shortcut: 'Ctrl+Alt+2' },
    ]);

    expect(result).toEqual({
      state: 'ready',
      translate: undefined,
      replySuggestion: undefined,
      emoji: undefined,
      undo: undefined,
    });
  });

  it('reports an unassigned suggest-reply command as undefined', async () => {
    const result = await readShortcutAssignments(async () => [
      { name: 'translate-draft', shortcut: 'Ctrl+Shift+9' },
      { name: 'undo-translation', shortcut: 'Ctrl+Shift+8' },
    ]);

    expect(result).toEqual({
      state: 'ready',
      translate: 'Ctrl+Shift+9',
      replySuggestion: undefined,
      emoji: undefined,
      undo: 'Ctrl+Shift+8',
    });
  });

  it('returns a safe unavailable state if the browser lookup fails', async () => {
    const result = await readShortcutAssignments(async () => {
      throw new Error('Browser command lookup failed');
    });

    expect(result).toEqual({ state: 'unavailable' });
  });
});
