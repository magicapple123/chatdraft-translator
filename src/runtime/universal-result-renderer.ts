import type { MessageKey } from '../i18n/en';
import { outcomeMessage, type UniversalPanel } from '../ui/UniversalControls';
import type { InvocationField as Field, UniversalResult } from './universal-action';

interface ResultRendererContext<Current> {
  live(current: Current): boolean;
  shownField(): Field | undefined;
  show(field: Field | undefined, state: UniversalPanel): void;
  status(field: Field | undefined, message: MessageKey): void;
  finish(current: Current, field: Field, run: number, action: 'confirm' | 'undo'): Promise<void>;
}

export function createResultRenderer<Current>(context: ResultRendererContext<Current>) {
  return (current: Current, field: Field, run: number, result: UniversalResult): void => {
    if (!context.live(current) || field.run !== run) return;
    if (result.kind === 'applied') field.undo = true;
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
    } else {
      context.status(field, outcomeMessage(result));
    }
  };
}
