import { z } from 'zod';

import { uiLocaleSchema } from '../settings/translation-preferences';
import { maxContextMessages, wireId, wirePath } from './wire-primitives';

const id = wireId;
const path = wirePath;
const setup = z.enum([
  'ready',
  'target',
  'provider',
  'permission',
  'reply-off',
  'reply-context',
  'emoji-off',
  'site-off',
]);
const candidate = { composerId: id, claimId: id, path };

export const universalScopeSchema = z.strictObject({
  leaseId: id,
  tabId: z.number().int().nonnegative(),
  documentId: z.string().min(1).max(128),
  url: z.string().min(1).max(8192),
});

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
    replySuggestionMode: z
      .enum(['choose-candidates', 'direct-replace'])
      .default('choose-candidates'),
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
  z.strictObject({
    kind: z.literal('universal.emoji'),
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

/** Sent by the companion button in the injected content script to open the emoji panel. */
export const universalOpenEmojiSchema = z.strictObject({
  kind: z.literal('universal.open-emoji'),
  scope: universalScopeSchema,
});

/** Asked when the user focuses a composer to decide whether the companion button may show. */
export const universalCompanionSchema = z.strictObject({
  kind: z.literal('universal.companion'),
  url: z.string().min(1).max(8192),
});

/** Reply to universal.companion: absent means the feature or site is not ready. */
export const universalCompanionReplySchema = z.strictObject({
  scope: universalScopeSchema,
  paths: z.array(path).min(1).max(2),
  locale: uiLocaleSchema,
});

/** A fresh single-use invitation for the next emoji query in the open panel. */
export const universalEmojiTicketSchema = z.strictObject({
  kind: z.literal('universal.emoji-ticket'),
  scope: universalScopeSchema,
  composerId: id,
  path,
});

export const universalTicketSchema = z.strictObject({
  invocationId: id,
  taskId: id,
});

export type UniversalScope = z.infer<typeof universalScopeSchema>;
export type UniversalMessage = z.infer<typeof universalMessageSchema>;
