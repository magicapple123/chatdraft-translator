import type { ContextCapture, EffectiveContext } from '../../translation/context-types';
import type {
  TaskOutcome,
  TaskProgress,
  TranslationTaskIdentity,
} from '../../translation/task-contract';
import type { DraftSnapshot } from './editor-contract';
import type { DraftTransaction, DraftWriteResult } from './draft-transaction';
import type { DraftUndo } from './undo';

export interface LastSuggestion {
  readonly request: string;
  readonly previous: string;
  readonly conversationId: string;
}

export interface SuggestionContext {
  readonly last?: LastSuggestion;
}

export interface EditorTaskBinding {
  readonly signal: AbortSignal;
  readonly transaction: DraftTransaction;
  readonly undo: DraftUndo;
  canAccess(): boolean;
  capture(): { readonly snapshot: DraftSnapshot; readonly context: ContextCapture } | undefined;
  dispose(): void;
}

export interface EditorTaskRequest {
  readonly identity: TranslationTaskIdentity;
  readonly draft: string;
  readonly context: ContextCapture;
  readonly operation: 'translate' | 'suggest-reply' | 'find-emoji';
  readonly request?: string;
  readonly previousSuggestion?: string;
}

export interface EditorTaskChannel {
  readonly signal: AbortSignal;
  readonly taskId: string;
  request(
    request: EditorTaskRequest,
    cancel: AbortSignal,
    progress: (update: TaskProgress) => void,
  ): Promise<TaskOutcome | undefined>;
  dispose(): void;
}

export type PreviewResult = Extract<
  TaskOutcome,
  { kind: 'complete'; mode: 'preview-before-replace' }
>;
export type InstantResult = Extract<TaskOutcome, { kind: 'complete'; mode: 'instant-replace' }>;
export type SuggestionOutcome = Extract<
  TaskOutcome,
  { kind: 'complete'; mode: 'suggestion-direct' | 'suggestion-candidates' }
>;
export type TaskResult =
  | { readonly kind: 'applied'; readonly contextCount: number }
  | { readonly kind: 'refused' | 'unconfirmed' | 'disconnected' }
  | {
      readonly kind: 'preview';
      readonly original: string;
      readonly translation: string;
      readonly context: EffectiveContext;
    }
  | {
      readonly kind: 'suggestion-choices';
      readonly original: string;
      readonly request: string;
      readonly suggestions: readonly [string, string, string];
    }
  | {
      readonly kind: 'suggestion-applied';
      readonly request: string;
      readonly text: string;
      readonly conversationId: string;
      readonly rephraseable: boolean;
    }
  | Extract<TaskOutcome, { kind: 'failed' | 'cancelled' }>;

export interface PendingSuggestion {
  readonly request: string;
  readonly suggestions: readonly [string, string, string];
  readonly conversationId: string;
}

export type { DraftWriteResult };
