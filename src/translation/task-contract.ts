import type { ContextLimits } from './context-budget';
import type { ContextCapture, EffectiveContext } from './context-types';
import type { PromptErrorCode, TranslationPromptInput } from './prompt-composer';
import type { TranslationRequest } from './provider';
import type { ProviderErrorCode } from './provider-errors';
import type { ReplySuggestionTaskMode } from './reply-suggestion-prompt';
import type { SuggestionCandidates } from './reply-suggestion-parse';
import type { EmojiLabelLocale } from './emoji-finder-prompt';
import type { TranslationStyle } from './styles';

/** Route and document values are established by the trusted runtime. */
export interface ComposerScope {
  readonly tabId: number;
  readonly frameId: number;
  readonly documentId: string;
  readonly composerId: string;
}

export interface TranslationTaskIdentity {
  readonly scope: ComposerScope;
  /** Fresh within this scope. The runtime rejects malformed or replayed starts. */
  readonly taskId: string;
}

export type TranslationMode = 'instant-replace' | 'preview-before-replace';
export type TaskAdmissionMode = TranslationMode | ReplySuggestionTaskMode | 'emoji-candidates';

export interface StartTranslationTask extends TranslationTaskIdentity, TranslationPromptInput {
  readonly mode: TranslationMode;
  readonly provider: Omit<TranslationRequest, 'messages'>;
  readonly timeoutMs: number;
}

export interface StartReplySuggestionTask extends TranslationTaskIdentity {
  readonly operation: 'suggest-reply';
  readonly mode: ReplySuggestionTaskMode;
  readonly request: string;
  readonly previousSuggestion?: string;
  readonly targetLanguage: string;
  readonly style?: TranslationStyle;
  readonly context: ContextCapture;
  readonly contextLimits?: Partial<ContextLimits>;
  readonly trustedContextWindowTokens?: number;
  readonly provider: Omit<TranslationRequest, 'messages'>;
  readonly timeoutMs: number;
}

export interface EmojiCandidate {
  readonly emoji: string;
  readonly label: string;
}

export interface StartFindEmojiTask extends TranslationTaskIdentity {
  readonly operation: 'find-emoji';
  readonly mode: 'emoji-candidates';
  /** User-typed description of the desired emoji. Never the draft or context. */
  readonly request: string;
  readonly locale: EmojiLabelLocale;
  readonly provider: Omit<TranslationRequest, 'messages'>;
  readonly timeoutMs: number;
}

export type CancelTranslationReason = 'user' | 'scope-invalidated';
type CancellationReason = CancelTranslationReason | 'superseded';

export interface TaskProgress {
  readonly kind: 'progress';
  readonly identity: TranslationTaskIdentity;
  readonly textDelta: string;
}

export type ObserveTaskProgress = (progress: TaskProgress) => void;

type TaskCompletion =
  | ({ readonly kind: 'complete'; readonly text: string } & (
      | { readonly mode: 'instant-replace'; readonly contextCount: number }
      | { readonly mode: 'preview-before-replace'; readonly context: EffectiveContext }
    ))
  | { readonly kind: 'complete'; readonly mode: 'suggestion-direct'; readonly text: string }
  | {
      readonly kind: 'complete';
      readonly mode: 'suggestion-candidates';
      readonly suggestions: SuggestionCandidates;
    }
  | {
      readonly kind: 'complete';
      readonly mode: 'emoji-candidates';
      readonly candidates: readonly EmojiCandidate[];
    };

export type TaskTerminalState =
  | TaskCompletion
  | { readonly kind: 'failed'; readonly code: PromptErrorCode | ProviderErrorCode }
  | { readonly kind: 'cancelled'; readonly reason: CancellationReason };

export type TaskOutcome = TaskTerminalState & { readonly identity: TranslationTaskIdentity };
export type { TranslationStyle };
