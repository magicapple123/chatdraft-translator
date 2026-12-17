import type { MessageKey } from '../i18n/en';
import { outcomeMessage, type UniversalPanel } from '../ui/UniversalControls';
import type { UniversalResult } from './universal-action';
import type { InvocationField as Field } from './universal-field';

interface ResultRendererContext<Current> {
  live(current: Current): boolean;
  shownField(): Field | undefined;
  show(field: Field | undefined, state: UniversalPanel): void;
  status(field: Field | undefined, message: MessageKey): void;
  finish(current: Current, field: Field, run: number, action: 'confirm' | 'undo'): Promise<void>;
  choose(current: Current, field: Field, run: number, index: number): Promise<void>;
}

export function createResultRenderer<Current>(context: ResultRendererContext<Current>) {
  return (current: Current, field: Field, run: number, result: UniversalResult): void => {
    if (!context.live(current) || field.run !== run) return;
    if (result.kind === 'applied' || result.kind === 'suggestion-applied') field.undo = true;
    if (context.shownField() !== field) return;
    const cancel = () => {
      field.run += 1;
      field.task.cancel();
      context.status(field, 'universalCancelled');
    };
    if (result.kind === 'preview') {
      context.show(field, {
        kind: 'preview',
        original: result.original,
        translation: result.translation,
        ...(field.path === 'dedicated' && !field.selectionUsed && { context: result.context }),
        cancel,
        confirm: () => void context.finish(current, field, run, 'confirm'),
      });
    } else if (result.kind === 'applied') {
      context.show(field, {
        kind: 'applied',
        contextCount: result.contextCount,
        undo: () => void context.finish(current, field, run, 'undo'),
      });
    } else if (result.kind === 'suggestion-choices') {
      context.show(field, {
        kind: 'suggestion-choices',
        suggestions: result.suggestions,
        choose: (index) => void context.choose(current, field, run, index),
        cancel: () => {
          field.run += 1;
          field.task.cancel();
          context.status(field, 'universalSuggestionCancelled');
        },
      });
    } else if (result.kind === 'suggestion-applied') {
      field.lastSuggestion = result.rephraseable
        ? {
            request: result.request,
            previous: result.text,
            conversationId: result.conversationId,
          }
        : undefined;
      context.show(field, {
        kind: 'suggestion-applied',
        undo: () => void context.finish(current, field, run, 'undo'),
      });
    } else {
      context.status(field, outcomeMessage(result));
    }
  };
}
