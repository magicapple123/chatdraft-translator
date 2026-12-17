import type { LastSuggestion } from '../website-integration/editor/editor-task';
import { EditorTask } from '../website-integration/editor/editor-task';
import { observeComposition } from '../website-integration/universal/composition-readiness';
import { focusedInvocationEditor } from './universal-action';
import type { TranslationPath } from './translation-wire';

export function createInvocationField(
  element: HTMLElement,
  path: TranslationPath,
  signal: AbortSignal,
) {
  return {
    id: crypto.randomUUID(),
    element,
    path,
    readiness: observeComposition(element, signal),
    task: new EditorTask(),
    run: 0,
    undo: false,
    finishing: false,
    selectionUsed: false,
    lastSuggestion: undefined as LastSuggestion | undefined,
  };
}

export type InvocationField = ReturnType<typeof createInvocationField>;

export interface ClaimableVisit {
  claim?:
    { readonly id: string; readonly field: InvocationField; readonly revision: number } | undefined;
}

/** Consume the single claim created by prepare if the field is still unchanged and available. */
export function claimInvocationField(
  document: Document,
  current: ClaimableVisit,
  message: {
    readonly claimId: string;
    readonly composerId: string;
    readonly path: TranslationPath;
  },
): InvocationField | undefined {
  const claim = current.claim;
  if (
    !claim ||
    claim.id !== message.claimId ||
    claim.field.id !== message.composerId ||
    claim.field.path !== message.path
  ) {
    return undefined;
  }
  current.claim = undefined;
  const { field } = claim;
  if (
    !field.readiness.idle ||
    field.readiness.revision !== claim.revision ||
    focusedInvocationEditor(document, [field.path])?.element !== field.element
  ) {
    return undefined;
  }
  return field;
}
