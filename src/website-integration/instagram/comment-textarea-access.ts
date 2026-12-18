import type { ComposerScope } from '../../translation/task-contract';
import { type EditorBinding, editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';
import { selectedTextAccess, type TextSelection } from '../editor/text-selection';
import { textInputAccess } from '../editor/text-input';
import { textareaAccess } from '../editor/textarea';
import type { InstagramCommentSurface } from './comment-surface';

/** Bind the focused Instagram comment field (post textarea or Reels input) for a verified edit. */
export function instagramNativeCommentDraft(
  surface: InstagramCommentSurface,
  scope: ComposerScope,
  selection?: TextSelection,
): EditorBinding | undefined {
  const { editor } = surface;
  const textarea = editor instanceof HTMLTextAreaElement;
  const control = editor as HTMLInputElement | HTMLTextAreaElement;
  const base = textarea
    ? textareaAccess(editor as HTMLTextAreaElement)
    : textInputAccess(editor as HTMLInputElement);
  const selected = selection
    ? selectedTextAccess(editor, textarea ? 'textarea' : 'input', selection)
    : undefined;
  if (selection && !selected) return undefined;

  function isEligible(): boolean {
    return (
      scope.frameId === 0 &&
      surface.isCurrent() &&
      editorHasFocus(editor) &&
      editorAllowsEditing(editor) &&
      !control.disabled &&
      !control.readOnly
    );
  }

  return {
    scope,
    conversationId: surface.visitId,
    access: selected ? selected.access : base,
    currentConversation: () => (surface.isCurrent() ? surface.visitId : undefined),
    isEligible,
    verifyHostText(text: string): boolean {
      if (!isEligible()) return false;
      return selected ? selected.verify(text) : control.value === text;
    },
  };
}
