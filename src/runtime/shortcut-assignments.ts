import { findEmojiCommand, suggestReplyCommand, translateDraftCommand } from './translation-wire';

interface BrowserCommand {
  readonly name?: string;
  readonly shortcut?: string;
}

export type ShortcutAssignments =
  | {
      readonly state: 'ready';
      readonly translate: string | undefined;
      readonly replySuggestion: string | undefined;
      readonly emoji: string | undefined;
      readonly undo: string | undefined;
    }
  | { readonly state: 'unavailable' };

export type ReadShortcutAssignments = () => Promise<ShortcutAssignments>;

function shortcutOf(commands: readonly BrowserCommand[], name: string): string | undefined {
  return commands.find((command) => command.name === name)?.shortcut?.trim() || undefined;
}

export async function readShortcutAssignments(
  getAll: () => Promise<readonly BrowserCommand[]>,
): Promise<ShortcutAssignments> {
  try {
    const commands = await getAll();
    return {
      state: 'ready',
      translate: shortcutOf(commands, translateDraftCommand),
      replySuggestion: shortcutOf(commands, suggestReplyCommand),
      emoji: shortcutOf(commands, findEmojiCommand),
      undo: shortcutOf(commands, 'undo-translation'),
    };
  } catch {
    return { state: 'unavailable' };
  }
}
