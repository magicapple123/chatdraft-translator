import { z } from 'zod';

import { defaultContextLimits, maximumContextLimits } from '../translation/context-budget';
import {
  builtInStyleIds,
  defaultStyleId,
  isValidCustomGuidance,
  maxCustomGuidanceBytes,
} from '../translation/styles';
import {
  customStylesSchema,
  hasValidStyleSelection,
  resolveSelectedStyle,
  styleIdSchema,
} from './custom-styles';

export { hasValidStyleSelection, resolveSelectedStyle };

export const contextLimitsSchema = z.strictObject({
  messageCount: z.number().int().min(0).max(maximumContextLimits.messageCount),
  estimatedTokens: z.number().int().min(0).max(maximumContextLimits.estimatedTokens),
});

export const translationCustomizationFields = {
  styleId: styleIdSchema,
  customStyles: customStylesSchema,
  contextLimits: contextLimitsSchema,
};

export const defaultTranslationCustomization = Object.freeze({
  styleId: defaultStyleId,
  customStyles: [],
  contextLimits: defaultContextLimits,
});

/** Legacy v4–v9 fields, kept only to read old records during migration. */
export const legacyStyleSelectionSchema = z.enum([...builtInStyleIds, 'custom']);
export const legacyCustomGuidanceSchema = z
  .string()
  .max(maxCustomGuidanceBytes)
  .refine(isValidCustomGuidance)
  .nullable();
export const legacyCustomizationFields = {
  styleId: legacyStyleSelectionSchema,
  customGuidance: legacyCustomGuidanceSchema,
  contextLimits: contextLimitsSchema,
};

export interface LegacyStyleSelection {
  readonly styleId: z.infer<typeof legacyStyleSelectionSchema>;
  readonly customGuidance: z.infer<typeof legacyCustomGuidanceSchema>;
}

export function hasValidLegacySelectedStyle(selection: LegacyStyleSelection): boolean {
  return selection.styleId !== 'custom' || selection.customGuidance !== null;
}
