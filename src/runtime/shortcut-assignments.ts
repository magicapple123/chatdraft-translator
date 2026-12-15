interface BrowserCommand {
  readonly name?: string;
  readonly shortcut?: string;
}

export type ShortcutAssignments =
  | {
      readonly state: 'ready';
      readonly translate: string | undefined;
      readonly undo: string | undefined;
    }
  | { readonly state: 'unavailable' };

export type ReadShortcutAssignments = () => Promise<ShortcutAssignments>;

export async function readShortcutAssignments(
  getAll: () => Promise<readonly BrowserCommand[]>,
): Promise<ShortcutAssignments> {
  try {
    const commands = await getAll();
    return {
      state: 'ready',
      translate:
        commands.find(({ name }) => name === 'translate-draft')?.shortcut?.trim() || undefined,
      undo: commands.find(({ name }) => name === 'undo-translation')?.shortcut?.trim() || undefined,
    };
  } catch {
    return { state: 'unavailable' };
  }
}
