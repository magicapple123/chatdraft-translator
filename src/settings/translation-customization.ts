import { z } from 'zod';

import { defaultContextLimits, maximumContextLimits } from '../translation/context-budget';
import {
  builtInStyleIds,
  defaultStyleId,
  isValidCustomGuidance,
  maxCustomGuidanceBytes,
  type TranslationStyle,
} from '../translation/styles';

export const styleSelectionSchema = z.enum([...builtInStyleIds, 'custom']);
const customGuidanceSchema = z
  .string()
  .max(maxCustomGuidanceBytes)
  .refine(isValidCustomGuidance)
  .nullable();
export const contextLimitsSchema = z.strictObject({
  messageCount: z.number().int().min(0).max(maximumContextLimits.messageCount),
  estimatedTokens: z.number().int().min(0).max(maximumContextLimits.estimatedTokens),
});

export const translationCustomizationFields = {
  styleId: styleSelectionSchema,
  customGuidance: customGuidanceSchema,
  contextLimits: contextLimitsSchema,
};

type StyleSelection = {
  readonly styleId: z.infer<typeof styleSelectionSchema>;
  readonly customGuidance: z.infer<typeof customGuidanceSchema>;
};

export const defaultTranslationCustomization = Object.freeze({
  styleId: defaultStyleId,
  customGuidance: null,
  contextLimits: defaultContextLimits,
});

export function hasValidSelectedStyle(selection: StyleSelection): boolean {
  return selection.styleId !== 'custom' || selection.customGuidance !== null;
}

export function resolveSelectedStyle(selection: StyleSelection): TranslationStyle {
  const { styleId, customGuidance } = selection;
  if (styleId !== 'custom') return { kind: 'built-in', id: styleId };
  if (customGuidance === null) throw new Error('Missing guidance for the selected custom style.');
  return { kind: 'custom', guidance: customGuidance };
}
