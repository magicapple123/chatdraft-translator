import { z } from 'zod';

import { resolveChatCompletionsEndpoint } from '../translation/openai/endpoint';
import { ProviderError } from '../translation/provider-errors';

export const maxProviders = 32;
export const providerIdSchema = z.uuid();
export const revisionSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

export function describeProviderEndpoint(baseUrl: string): string | undefined {
  try {
    return resolveChatCompletionsEndpoint(baseUrl).href;
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    return undefined;
  }
}

const providerFields = {
  name: z.string().trim().min(1).max(100),
  baseUrl: z
    .string()
    .trim()
    .min(1)
    .max(2048)
    .refine((value) => describeProviderEndpoint(value) !== undefined),
  model: z.string().trim().min(1).max(200),
};
const apiKey = z
  .string()
  .min(1)
  .max(4096)
  .regex(/^[!-~]+$/u);
const providerIdentity = { id: providerIdSchema, revision: revisionSchema };

export const providerRecordSchema = z.strictObject({
  ...providerIdentity,
  ...providerFields,
  apiKey,
});
export const newProviderSchema = z.strictObject({ ...providerFields, apiKey });
export const providerEditSchema = z.strictObject({ ...providerFields, apiKey: apiKey.optional() });
export const providerSummarySchema = z.strictObject({
  ...providerIdentity,
  ...providerFields,
  endpoint: z.string().max(2070),
  hasApiKey: z.literal(true),
});

export const providerMutationSchema = z.discriminatedUnion('operation', [
  z.strictObject({ operation: z.literal('add'), fields: newProviderSchema }),
  z.strictObject({
    operation: z.literal('edit'),
    id: providerIdSchema,
    fields: providerEditSchema,
  }),
  z.strictObject({ operation: z.literal('delete'), id: providerIdSchema }),
  z.strictObject({ operation: z.literal('select'), id: providerIdSchema }),
]);

export type ProviderRecord = z.infer<typeof providerRecordSchema>;
export type ProviderMutation = z.infer<typeof providerMutationSchema>;
export type ProviderSummary = z.infer<typeof providerSummarySchema>;

export function summarizeProvider({
  id,
  revision,
  name,
  baseUrl,
  model,
}: ProviderRecord): ProviderSummary {
  return {
    id,
    revision,
    name,
    baseUrl,
    model,
    endpoint: resolveChatCompletionsEndpoint(baseUrl).href,
    hasApiKey: true,
  };
}
