import type { ComposerScope } from '../../translation/task-contract';

export interface PreparedHostEdit {
  readonly kind: 'host-beforeinput';
  readonly event: InputEvent;
  isPrepared(): boolean;
  hasRendered(): boolean;
  /** Restore a still-owned selection on refusal before dispatch. */
  releaseSelection(): void;
  /** Release after verified settlement or when dispatch never began. */
  releaseLease(): void;
}

export interface NativeEditorCommand {
  /** Release the claim and restore an untouched selection after settlement. */
  done(accepted: boolean): void;
}

export interface EditorAccess {
  readonly element: HTMLElement;
  readonly draftLivesInChildNodes: boolean;
  read(): string | undefined;
  canReplace(text: string): boolean;
  /** Apply a local edit or prepare a host-owned edit after checking the expected text. */
  replace(text: string, expectedText: string): InputEvent | PreparedHostEdit | undefined;
  /**
   * Host-observable native command (for example document.execCommand) for editors
   * that ignore a synthetic beforeinput. Only tried after such an edit was not
   * accepted; the session verifies the rendered text before accepting it.
   */
  replaceNative?(text: string, expectedText: string): NativeEditorCommand | undefined;
}

export interface EditorBinding {
  readonly scope: ComposerScope;
  readonly access: EditorAccess;
  /** Identifies the current visit to a conversation, including when a composer node is reused. */
  readonly conversationId: string;
  currentConversation(): string | undefined;
  isEligible(): boolean;
  verifyHostText(text: string): boolean | Promise<boolean>;
  /** Optional live proof that the host still owns the original value and can safely restore it. */
  canRestoreUnconfirmed?(originalText: string): boolean;
}

export interface DraftSnapshot {
  readonly bindingId: symbol;
  readonly scope: ComposerScope;
  readonly conversationId: string;
  readonly revision: number;
  readonly text: string;
}

export type EditorReplaceStart =
  | { readonly kind: 'refused' }
  | { readonly kind: 'immediate'; readonly snapshot: DraftSnapshot }
  | { readonly kind: 'host-pending'; readonly settled: Promise<DraftSnapshot | undefined> }
  | { readonly kind: 'native-pending'; readonly settled: Promise<DraftSnapshot | undefined> };

export function editorHasFocus(element: HTMLElement): boolean {
  const document = element.ownerDocument;
  return element.isConnected && document.activeElement === element && document.hasFocus();
}

export function editorAllowsEditing(element: HTMLElement): boolean {
  return (
    element.isConnected &&
    element.closest('[hidden], [inert], [aria-disabled="true"], [aria-readonly="true"]') === null
  );
}
