export interface ContextMessage {
  /** Opaque ID used only within this capture. */
  readonly id: string;
  readonly order: number;
  readonly role: 'self' | 'other' | 'unknown';
  readonly text: string;
}

export type ContextCapture =
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'omitted' }
  | {
      readonly kind: 'available';
      readonly messages: readonly ContextMessage[];
      readonly quoted?: ContextMessage;
    };

export interface EffectiveContextMessage {
  readonly role: ContextMessage['role'];
  readonly text: string;
  readonly quoted: boolean;
}

/** Safe projection for the prompt and ephemeral Preview. */
export type EffectiveContext = readonly EffectiveContextMessage[];
