import { z } from 'zod';

import { emojiDescriptionMaxLength } from '../translation/emoji-finder-prompt';
import type { TaskTerminalState } from '../translation/task-contract';
import type { UniversalScope } from './universal-wire';
import {
  boundedMessages,
  contextText,
  maxContextMessages,
  role,
  wireId as id,
  wirePath as path,
} from './wire-primitives';

export {
  universalCompanionReplySchema,
  universalCompanionSchema,
  universalEmojiTicketSchema,
  universalMessageSchema,
  universalOpenEmojiSchema,
  universalReadySchema,
  universalScopeSchema,
  universalTicketSchema,
  universalVerifySchema,
  type UniversalMessage,
  type UniversalScope,
} from './universal-wire';

export const translationPortName = 'chatdraft.translation';
export const translationProtocolVersion = 4;
export const translationAdmissionTimeoutMs = 10_000;
export const translateDraftCommand = 'translate-draft';
export const suggestReplyCommand = 'suggest-reply';
export const findEmojiCommand = 'find-emoji';
export const undoTranslationCommand = 'undo-translation';
export const universalScriptFile = '/universal-content.js';
export const preparationLifetimeMs = 120_000;

const version = z.literal(translationProtocolVersion);
const admissionMode = z.enum([
  'instant-replace',
  'preview-before-replace',
  'suggestion-direct',
  'suggestion-candidates',
  'emoji-candidates',
]);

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
    draft: z.union([z.literal(''), z.string().min(1).max(16_384)]),
    context,
    operation: z.enum(['translate', 'suggest-reply', 'find-emoji']),
    request: z.string().min(1).max(16_384).optional(),
    previousSuggestion: z.string().min(1).max(16_384).optional(),
  })
  .refine((message) => {
    if (message.operation === 'suggest-reply') {
      return (
        message.request !== undefined &&
        message.path === 'dedicated' &&
        message.context.kind === 'available' &&
        (message.previousSuggestion === undefined || message.previousSuggestion === message.draft)
      );
    }
    if (message.operation === 'find-emoji') {
      return (
        message.draft === '' &&
        message.request !== undefined &&
        [...message.request].length <= emojiDescriptionMaxLength &&
        message.context.kind === 'omitted' &&
        message.previousSuggestion === undefined
      );
    }
    return (
      message.draft !== '' &&
      message.request === undefined &&
      message.previousSuggestion === undefined &&
      (message.path === 'dedicated' || message.context.kind === 'omitted')
    );
  });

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
  EMPTY_REQUEST: true,
  REQUEST_TOO_LONG: true,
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
  z.strictObject({
    kind: z.literal('complete'),
    mode: z.literal('emoji-candidates'),
    candidates: z
      .array(
        z.strictObject({ emoji: z.string().min(1).max(64), label: z.string().min(1).max(128) }),
      )
      .max(6)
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

/** The companion probe arrives before any lease exists, so only the top-level sender is proven. */
export function isCompanionSender(
  sender: TranslationPortSender,
  url: string,
  extensionId: string,
): boolean {
  return (
    sender.id === extensionId &&
    sender.documentLifecycle === 'active' &&
    sender.tab?.id !== undefined &&
    sender.frameId === 0 &&
    typeof sender.documentId === 'string' &&
    sender.url === url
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
