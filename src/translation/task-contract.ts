import type { EffectiveContext } from './context-types';
import type { PromptErrorCode, TranslationPromptInput } from './prompt-composer';
import type { TranslationRequest } from './provider';
import type { ProviderErrorCode } from './provider-errors';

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

export interface StartTranslationTask extends TranslationTaskIdentity, TranslationPromptInput {
  readonly mode: TranslationMode;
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

type TaskCompletion = { readonly kind: 'complete'; readonly text: string } & (
  | { readonly mode: 'instant-replace'; readonly contextCount: number }
  | { readonly mode: 'preview-before-replace'; readonly context: EffectiveContext }
);

export type TaskTerminalState =
  | TaskCompletion
  | { readonly kind: 'failed'; readonly code: PromptErrorCode | ProviderErrorCode }
  | { readonly kind: 'cancelled'; readonly reason: CancellationReason };

export type TaskOutcome = TaskTerminalState & { readonly identity: TranslationTaskIdentity };
