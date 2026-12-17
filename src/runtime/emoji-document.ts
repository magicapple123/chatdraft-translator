import type { MessageKey } from '../i18n/en';
import type { UiLocale } from '../settings/preferences';
import type { UniversalPanel } from '../ui/UniversalControls';
import type { HostEditLeases } from '../website-integration/editor/host-edit';
import {
  createEmojiFinder,
  type EmojiActionResult,
  type EmojiFinderUi,
} from './emoji-finder-controller';
import type { EmojiUndoResult } from './emoji-insertion';
import type { InvocationField as Field } from './universal-field';
import type {
  TranslationPath,
  UniversalMessage,
  UniversalScope,
} from './translation-wire';

type EmojiTicket = Extract<UniversalMessage, { kind: 'universal.emoji' }>;

export interface DocumentEmojiDeps {
  readonly document: Document;
  readonly leases: HostEditLeases;
  readonly ui: EmojiFinderUi;
  live(): boolean;
  scope(): UniversalScope | undefined;
  locale(): UiLocale;
  verify(path: TranslationPath): Promise<boolean>;
  show(field: Field | undefined, state: UniversalPanel): void;
  status(field: Field | undefined, message: MessageKey): void;
  settled(): void;
}

function noticeKey(kind: EmojiUndoResult): MessageKey {
  if (kind === 'applied') return 'universalRestored';
  return kind === 'refused' ? 'universalStale' : 'universalVerifyWrite';
}

/** Owns the emoji panel session, the post-insert Undo notice and its cleanup. */
export function createDocumentEmoji(deps: DocumentEmojiDeps) {
  let activeUndo: { readonly handle: EmojiActionResult; readonly field: Field } | undefined;

  function clearUndo(): void {
    const active = activeUndo;
    activeUndo = undefined;
    active?.handle.dispose();
  }

  function inserted(field: Field, emoji: string, handle: EmojiActionResult): void {
    clearUndo();
    activeUndo = { handle, field };
    field.undo = true;
    deps.show(field, {
      kind: 'emoji-applied',
      emoji,
      undo() {
        if (activeUndo?.handle !== handle) return;
        activeUndo = undefined;
        field.undo = false;
        void handle.undo().then((kind) => deps.status(field, noticeKey(kind)));
      },
    });
  }

  const finder = createEmojiFinder({
    document: deps.document,
    leases: deps.leases,
    ui: deps.ui,
    live: deps.live,
    scope: deps.scope,
    locale: deps.locale,
    verify: deps.verify,
    inserted,
    settled: deps.settled,
  });

  return {
    open(message: EmojiTicket, field: Field): void {
      finder.open(message, field);
    },
    fieldInput(field: Field): void {
      finder.fieldInput(field);
    },
    close(refocus = false): void {
      finder.close(refocus);
    },
    refresh(): void {
      finder.refresh();
    },
    clearUndo,
  };
}