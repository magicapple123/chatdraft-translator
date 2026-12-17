import type { MessageKey } from '../i18n/en';
import type { EffectiveContext } from '../translation/context-types';

export type UniversalPanel =
  | { readonly kind: 'status'; readonly message: MessageKey }
  | {
      readonly kind: 'working';
      readonly streaming: boolean;
      readonly operation?: 'suggest-reply';
      cancel(): void;
    }
  | {
      readonly kind: 'preview';
      readonly original: string;
      readonly translation: string;
      readonly context?: EffectiveContext;
      confirm(): void;
      cancel(): void;
    }
  | { readonly kind: 'applied'; readonly contextCount: number; undo(): void }
  | {
      readonly kind: 'suggestion-choices';
      readonly suggestions: readonly [string, string, string];
      choose(index: number): void;
      cancel(): void;
    }
  | { readonly kind: 'suggestion-applied'; undo(): void }
  | { readonly kind: 'emoji-applied'; readonly emoji: string; undo(): void };

/** Finished notices close themselves; Preview and in-flight work still wait for the user. */
export const universalNoticeLifetimeMs = 6_000;
