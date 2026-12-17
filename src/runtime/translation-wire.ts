import { z } from 'zod';

import { uiLocaleSchema } from '../settings/translation-preferences';
import type { TaskTerminalState } from '../translation/task-contract';

export const translationPortName = 'chatdraft.translation';
export const translationProtocolVersion = 3;
export const translationAdmissionTimeoutMs = 10_000;
export const translateDraftCommand = 'translate-draft';
export const suggestReplyCommand = 'suggest-reply';
export const undoTranslationCommand = 'undo-translation';
export const universalScriptFile = '/universal-content.js';
export const preparationLifetimeMs = 120_000;

const version = z.literal(translationProtocolVersion);
const id = z.uuid();
const admissionMode = z.enum([
  'instant-replace',
  'preview-before-replace',
  'suggestion-direct',
  'suggestion-candidates',
]);
const suggestionMode = z.enum(['choose-candidates', 'direct-replace']);
const role = z.enum(['self', 'other', 'unknown']);
const path = z.enum(['dedicated', 'universal']);
const contextText = z.string().min(1).max(2048);
const maxContextMessages = 50;

function boundedMessages<T extends z.ZodType>(message: T) {
  return z
    .custom<unknown[]>((value) => Array.isArray(value) && value.length <= maxContextMessages)
    .pipe(z.array(message))
    .readonly();
}

const contextMessage = z
  .strictObject({
    id: z.string().min(1).max(256),
    order: z.number().int(),
    role,
    text: contextText,
  })
  .readonly();

const availableContext = z
  .strictObject({
    kind: z.literal('available'),
    messages: boundedMessages(contextMessage),
    quoted: contextMessage.optional(),
  })
  .refine(
    ({ messages, quoted }) => messages.length + Number(quoted !== undefined) <= maxContextMessages,
  )
  .transform(({ quoted, ...capture }) => ({ ...capture, ...(quoted && { quoted }) }));

const context = z.union([
  z.strictObject({ kind: z.literal('omitted') }),
  z.strictObject({ kind: z.literal('unavailable') }),
  availableContext,
]);

const start = z
  .strictObject({
    version,
    kind: z.literal('translation.start'),
    taskId: id,
    path,
    draft: z.string().min(1).max(16_384),
    context,
    operation: z.enum(['translate', 'suggest-reply']),
    request: z.string().min(1).max(16_384).optional(),
    previousSuggestion: z.string().min(1).max(16_384).optional(),
  })
  .refine((message) =>
    message.operation === 'suggest-reply'
      ? message.request !== undefined &&
        message.path === 'dedicated' &&
        message.context.kind === 'available' &&
        (message.previousSuggestion === undefined || message.previousSuggestion === message.draft)
      : message.request === undefined &&
        message.previousSuggestion === undefined &&
        (message.path === 'dedicated' || message.context.kind === 'omitted'),
  );

export const translationRequestSchema = z.union([
  z.strictObject({ version, kind: z.literal('translation.attach'), invocationId: id }),
  start,
  z.strictObject({ version, kind: z.literal('translation.cancel'), taskId: id }),
]);

type TaskFailureCode = Extract<TaskTerminalState, { kind: 'failed' }>['code'];
const failureCodes = {
  NO_DRAFT: true,
  INVALID_TARGET_LANGUAGE: true,
  INVALID_STYLE: true,
  DRAFT_TOO_LONG: true,
  NO_CONTEXT: true,
  PROVIDER_INVALID_CONFIGURATION: true,
  PROVIDER_DESTINATION_NOT_AUTHORIZED: true,
  PROVIDER_CANCELLED: true,
  PROVIDER_TIMEOUT: true,
  PROVIDER_NETWORK_ERROR: true,
  PROVIDER_AUTHENTICATION_FAILED: true,
  PROVIDER_RATE_LIMITED: true,
  PROVIDER_HTTP_ERROR: true,
  PROVIDER_UNSUPPORTED_TRANSPORT: true,
  PROVIDER_STREAM_INTERRUPTED: true,
  PROVIDER_INVALID_RESPONSE: true,
  PROVIDER_RESPONSE_TOO_LARGE: true,
  PROVIDER_OUTPUT_INCOMPLETE: true,
  PROVIDER_EMPTY_OUTPUT: true,
} satisfies Record<TaskFailureCode, true>;
const taskFailureCode = z.custom<TaskFailureCode>(
  (value) => typeof value === 'string' && Object.hasOwn(failureCodes, value),
);
const complete = { kind: z.literal('complete'), text: z.string().min(1).max(1_048_576) };
const terminal = z.union([
  z.strictObject({
    ...complete,
    mode: z.literal('instant-replace'),
    contextCount: z.number().int().min(0).max(maxContextMessages),
  }),
  z.strictObject({
    ...complete,
    mode: z.literal('preview-before-replace'),
    context: boundedMessages(
      z.strictObject({ role, text: contextText, quoted: z.boolean() }).readonly(),
    ),
  }),
  z.strictObject({
    kind: z.literal('complete'),
    mode: z.literal('suggestion-direct'),
    text: z.string().min(1).max(1_048_576),
  }),
  z.strictObject({
    kind: z.literal('complete'),
    mode: z.literal('suggestion-candidates'),
    suggestions: z
      .tuple([
        z.string().min(1).max(4096),
        z.string().min(1).max(4096),
        z.string().min(1).max(4096),
      ])
      .readonly(),
  }),
  z.strictObject({ kind: z.literal('failed'), code: taskFailureCode }),
  z.strictObject({
    kind: z.literal('cancelled'),
    reason: z.enum(['user', 'scope-invalidated', 'superseded']),
  }),
]);

const refusal = z.enum([
  'TRANSLATION_UNAUTHORIZED',
  'TRANSLATION_INVALID_MESSAGE',
  'TRANSLATION_UNAVAILABLE',
]);

export const translationReplySchema = z.discriminatedUnion('kind', [
  z.strictObject({
    version,
    kind: z.literal('translation.ready'),
    invocationId: id,
    mode: admissionMode,
  }),
  z.strictObject({ version, kind: z.literal('translation.refused'), code: refusal }),
  z.strictObject({
    version,
    kind: z.literal('translation.progress'),
    taskId: id,
    textDelta: z.string().min(1).max(1_048_576),
  }),
  z.strictObject({ version, kind: z.literal('translation.result'), taskId: id, outcome: terminal }),
]);

export type TranslationPath = z.infer<typeof path>;
export type TranslationRequestMessage = z.infer<typeof translationRequestSchema>;
export type TranslationReply = z.infer<typeof translationReplySchema>;
export type TranslationRefusal = z.infer<typeof refusal>;

export const universalScopeSchema = z.strictObject({
  leaseId: id,
  tabId: z.number().int().nonnegative(),
  documentId: z.string().min(1).max(128),
  url: z.string().min(1).max(8192),
});
const setup = z.enum(['ready', 'target', 'provider', 'permission', 'reply-off', 'reply-context']);
const candidate = {
  composerId: id,
  claimId: id,
  path,
};
export const universalMessageSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('universal.prepare'),
    scope: universalScopeSchema,
    locale: uiLocaleSchema,
    setup,
    paths: z.array(path).min(1).max(2),
    selectionTranslation: z.boolean().default(false),
    contextMessageLimit: z.number().int().min(0).max(maxContextMessages),
    replySuggestionsEnabled: z.boolean().default(false),
    replySuggestionMode: suggestionMode.default('choose-candidates'),
  }),
  z.strictObject({
    kind: z.literal('universal.translate'),
    leaseId: id,
    invocationId: id,
    taskId: id,
    ...candidate,
  }),
  z.strictObject({
    kind: z.literal('universal.suggest'),
    leaseId: id,
    invocationId: id,
    taskId: id,
    ...candidate,
  }),
  z.strictObject({ kind: z.literal('universal.undo'), leaseId: id }),
  z.strictObject({ kind: z.literal('universal.clear'), leaseId: id }),
  z.strictObject({ kind: z.literal('universal.locale'), leaseId: id, locale: uiLocaleSchema }),
]);
export const universalReadySchema = z.strictObject({
  kind: z.literal('universal.ready'),
  ...candidate,
});
export const universalVerifySchema = z.strictObject({
  kind: z.literal('universal.verify'),
  scope: universalScopeSchema,
  path,
});
export type UniversalScope = z.infer<typeof universalScopeSchema>;
export type UniversalMessage = z.infer<typeof universalMessageSchema>;

export function isInvocableTab(
  tab: {
    readonly active: boolean;
    readonly discarded?: boolean | undefined;
    readonly pendingUrl?: string | undefined;
    readonly status?: string | undefined;
    readonly url?: string | undefined;
  },
  url: string,
): boolean {
  const protocol = URL.parse(url)?.protocol;
  return (
    (protocol === 'http:' || protocol === 'https:') &&
    url.length <= 8192 &&
    tab.active &&
    !tab.discarded &&
    !tab.pendingUrl &&
    tab.status !== 'loading' &&
    tab.url === url
  );
}

export function isInvocationSender(
  sender: TranslationPortSender,
  scope: UniversalScope,
  extensionId: string,
): boolean {
  return (
    sender.id === extensionId &&
    sender.documentLifecycle === 'active' &&
    sender.tab?.id === scope.tabId &&
    sender.frameId === 0 &&
    sender.documentId === scope.documentId &&
    sender.url === scope.url
  );
}

export interface TranslationPortSender {
  readonly id?: string | undefined;
  readonly tab?: { readonly id?: number | undefined } | undefined;
  readonly frameId?: number | undefined;
  readonly documentId?: string | undefined;
  readonly documentLifecycle?: string | undefined;
  readonly url?: string | undefined;
  readonly origin?: string | undefined;
}

export interface TranslationPort {
  readonly name: string;
  readonly sender?: TranslationPortSender | undefined;
  readonly onMessage: { addListener(listener: (payload: unknown) => void): void };
  readonly onDisconnect: { addListener(listener: () => void): void };
  postMessage(message: TranslationRequestMessage | TranslationReply): void;
  disconnect(): void;
}
