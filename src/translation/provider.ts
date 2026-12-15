export interface ProviderMessage {
  readonly role: 'system' | 'user';
  readonly content: string;
}

/** Trusted configuration and composed messages captured at task start. */
export interface TranslationRequest {
  readonly configurationId: string;
  readonly configurationRevision: number;
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
  readonly messages: readonly ProviderMessage[];
}

export interface TranslationProgress {
  readonly kind: 'translation.progress';
  readonly textDelta: string;
}

export interface CompletedTranslation {
  readonly kind: 'translation.completed';
  readonly text: string;
}

export interface RequestControls {
  readonly signal?: AbortSignal;
  readonly timeoutMs: number;
  readonly onProgress?: (progress: TranslationProgress) => void;
}

export interface ProviderDestination {
  readonly configurationId: string;
  readonly configurationRevision: number;
  readonly endpoint: string;
}

/** The trusted runtime verifies the saved destination, current grant and disclosure. */
export type AuthorizeProviderDestination = (
  destination: ProviderDestination,
  signal: AbortSignal,
) => boolean | Promise<boolean>;

export interface TranslationProvider {
  translate(request: TranslationRequest, controls: RequestControls): Promise<CompletedTranslation>;
}
