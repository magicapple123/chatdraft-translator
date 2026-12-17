import type { MessageKey } from '../i18n/en';
import type { HostEditLeases } from '../website-integration/editor/host-edit';
import { suggestionOutcomeMessage, type UniversalPanel } from '../ui/UniversalControls';
import {
  focusedFieldSelection,
  focusedInvocationEditor,
  runUniversalTask,
  type InvocationSelection,
  type UniversalResult,
} from './universal-action';
import type { InvocationField as Field } from './universal-field';
import type { TranslationPath, UniversalMessage, UniversalScope } from './translation-wire';

type Translate = Extract<UniversalMessage, { kind: 'universal.translate' }>;
type Suggest = Extract<UniversalMessage, { kind: 'universal.suggest' }>;

export interface RunnerVisit {
  readonly scope: UniversalScope;
  readonly contextMessageLimit: number;
  readonly selectionTranslation: boolean;
  claim?: { readonly id: string; readonly field: Field; readonly revision: number } | undefined;
}

export interface RunnerDeps<Current extends RunnerVisit> {
  readonly document: Document;
  readonly leases: HostEditLeases;
  live(current: Current): boolean;
  shownField(): Field | undefined;
  show(field: Field | undefined, state: UniversalPanel): void;
  status(field: Field | undefined, message: MessageKey): void;
  render(current: Current, field: Field, run: number, result: UniversalResult): void;
  verify(current: Current, path: TranslationPath): Promise<boolean>;
}

/** Runs the single claimed task for a translation or reply-suggestion invocation. */
export function createTaskRunner<Current extends RunnerVisit>(deps: RunnerDeps<Current>) {
  function claimField(current: Current, message: Translate | Suggest) {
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
      focusedInvocationEditor(deps.document, [field.path])?.element !== field.element
    ) {
      return undefined;
    }
    return { field, claim };
  }

  async function translate(current: Current, message: Translate): Promise<void> {
    const claimed = claimField(current, message);
    if (!claimed) return;
    const { field, claim } = claimed;
    const { element, readiness } = field;
    const selectionResult: InvocationSelection = current.selectionTranslation
      ? focusedFieldSelection(deps.document, field.path, element)
      : { kind: 'none' };
    if (selectionResult.kind === 'unavailable') {
      field.run += 1;
      field.undo = false;
      field.task.cancel();
      deps.status(field, 'universalSelectionUnavailable');
      return;
    }
    const selection = selectionResult.kind === 'range' ? selectionResult.range : undefined;
    field.selectionUsed = !!selection;
    const run = ++field.run;
    const owned = () => deps.live(current) && run === field.run;
    const ready = () => owned() && readiness.idle && readiness.revision === claim.revision;
    field.undo = false;
    field.task.cancel();
    const cancel = () => {
      field.run += 1;
      field.task.cancel();
      deps.status(field, 'universalCancelled');
    };
    deps.show(field, { kind: 'working', streaming: false, cancel });
    let streaming = false;
    const result = await runUniversalTask({
      document: deps.document,
      element,
      message,
      scope: current.scope,
      task: field.task,
      leases: deps.leases,
      contextMessageLimit: current.contextMessageLimit,
      ...(selection && { selection }),
      owned,
      ready,
      idle: () => readiness.idle,
      verify: () => deps.verify(current, field.path),
      progress() {
        if (!streaming && owned() && deps.shownField() === field) {
          streaming = true;
          deps.show(field, { kind: 'working', streaming, cancel });
        }
      },
      disconnected() {
        if (owned() && !field.finishing) {
          field.undo = false;
          if (deps.shownField() === field) deps.status(field, 'universalFailed');
        }
      },
    });
    deps.render(current, field, run, result);
  }

  async function suggest(current: Current, message: Suggest): Promise<void> {
    const claimed = claimField(current, message);
    if (!claimed) return;
    const { field, claim } = claimed;
    const { element, readiness } = field;
    // Surfaces that declare no reply-suggestion support (for example comment boxes) refuse locally.
    if (
      field.path === 'dedicated' &&
      focusedInvocationEditor(deps.document, [field.path])?.features?.supportsReplySuggestion ===
        false
    ) {
      deps.status(field, 'universalUnsupported');
      return;
    }
    const run = ++field.run;
    const owned = () => deps.live(current) && run === field.run;
    const ready = () => owned() && readiness.idle && readiness.revision === claim.revision;
    field.undo = false;
    field.task.cancel();
    const cancel = () => {
      field.run += 1;
      field.task.cancel();
      deps.status(field, 'universalSuggestionCancelled');
    };
    const working: UniversalPanel = {
      kind: 'working',
      streaming: false,
      operation: 'suggest-reply',
      cancel,
    };
    deps.show(field, working);
    let streaming = false;
    const result = await runUniversalTask({
      document: deps.document,
      element,
      message,
      scope: current.scope,
      task: field.task,
      leases: deps.leases,
      contextMessageLimit: current.contextMessageLimit,
      lastSuggestion: field.lastSuggestion,
      owned,
      ready,
      idle: () => readiness.idle,
      verify: () => deps.verify(current, field.path),
      progress() {
        if (!streaming && owned() && deps.shownField() === field) {
          streaming = true;
          deps.show(field, { kind: 'working', streaming, operation: 'suggest-reply', cancel });
        }
      },
      disconnected() {
        if (owned() && !field.finishing) {
          field.undo = false;
          if (deps.shownField() === field) deps.status(field, 'universalSuggestionStale');
        }
      },
    });
    if (
      result.kind === 'failed' ||
      result.kind === 'cancelled' ||
      result.kind === 'refused' ||
      result.kind === 'unconfirmed' ||
      result.kind === 'disconnected'
    ) {
      if (owned() && deps.shownField() === field) {
        deps.status(field, suggestionOutcomeMessage(result));
      }
      return;
    }
    deps.render(current, field, run, result);
  }

  return { translate, suggest };
}
