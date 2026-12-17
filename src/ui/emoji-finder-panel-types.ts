import type { EmojiCandidate } from '../translation/task-contract';

export type EmojiFinderStatus =
  | 'idle'
  | 'working'
  | 'results'
  | 'empty'
  | 'empty-description'
  | 'too-long'
  | 'failed'
  | 'timed-out'
  | 'stale'
  | 'insert-failed';

export interface EmojiFinderView {
  readonly status: EmojiFinderStatus;
  /** The last submitted description; headers never echo anything else. */
  readonly description: string;
  readonly candidates: readonly EmojiCandidate[];
}

export interface EmojiFinderActions {
  submit(description: string): void;
  cancelMatch(): void;
  pick(candidate: EmojiCandidate): void;
  close(): void;
}

export interface EmojiFinderPanelProps {
  readonly editor: HTMLElement;
  /** Changes whenever a fresh panel session opens so local input state resets. */
  readonly sessionKey: number;
  readonly view: EmojiFinderView;
  readonly locale: import('../settings/preferences').UiLocale;
  /** Incremented to move focus into the description input without clearing it. */
  readonly focusSignal: number;
  readonly actions: EmojiFinderActions;
}
