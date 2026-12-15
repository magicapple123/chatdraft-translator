import { z } from 'zod';

import type { TranslationMode } from '../translation/task-contract';
import { defaultPreferences, uiLocales } from './preferences';
import { pageShortcutSchema } from './page-shortcuts';
import {
  defaultTranslationCustomization,
  hasValidSelectedStyle,
  translationCustomizationFields,
} from './translation-customization';

export const uiLocaleSchema = z.enum(uiLocales);
export const translationModeSchema = z.enum(['instant-replace', 'preview-before-replace']);
export const defaultTranslationMode: TranslationMode = 'instant-replace';

export function canonicalTargetLanguage(value: string): string | undefined {
  if (!/^[A-Za-z0-9-]{2,64}$/u.test(value)) return undefined;
  try {
    const [canonical] = Intl.getCanonicalLocales(value);
    return canonical && !/^und(?:-|$)/iu.test(canonical) ? canonical : undefined;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return undefined;
  }
}

const targetLanguage = z
  .string()
  .max(64)
  .refine((value) => canonicalTargetLanguage(value) !== undefined);

const baseTranslationFields = {
  universalMode: z.boolean(),
  targetLanguage: targetLanguage
    .refine((value) => canonicalTargetLanguage(value) === value)
    .nullable(),
  mode: translationModeSchema,
};

export const legacyTranslationPreferencesSchema = z.strictObject({
  uiLocale: uiLocaleSchema,
  ...baseTranslationFields,
});
const translationFields = { ...baseTranslationFields, ...translationCustomizationFields };
export const versionFourPreferencesSchema = z
  .strictObject({ uiLocale: uiLocaleSchema, ...translationFields })
  .refine(hasValidSelectedStyle);
const siteTranslationFields = { ...translationFields, discordEnabled: z.boolean() };

function hasDistinctPageShortcuts({
  translatePageShortcut,
  undoPageShortcut,
}: {
  translatePageShortcut?: string | null | undefined;
  undoPageShortcut?: string | null | undefined;
}): boolean {
  return !translatePageShortcut || !undoPageShortcut || translatePageShortcut !== undoPageShortcut;
}

export const versionFivePreferencesSchema = z
  .strictObject({ uiLocale: uiLocaleSchema, ...siteTranslationFields })
  .refine(hasValidSelectedStyle);
export const versionSixPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...siteTranslationFields,
    translatePageShortcut: pageShortcutSchema.nullable(),
    undoPageShortcut: pageShortcutSchema.nullable(),
  })
  .refine(hasValidSelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const versionSevenPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...siteTranslationFields,
    translatePageShortcut: pageShortcutSchema.nullable(),
    undoPageShortcut: pageShortcutSchema.nullable(),
    selectionTranslation: z.boolean(),
  })
  .refine(hasValidSelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const versionEightPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...siteTranslationFields,
    translatePageShortcut: pageShortcutSchema.nullable(),
    undoPageShortcut: pageShortcutSchema.nullable(),
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
  })
  .refine(hasValidSelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const translationPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...siteTranslationFields,
    instagramEnabled: z.boolean(),
    translatePageShortcut: pageShortcutSchema.nullable(),
    undoPageShortcut: pageShortcutSchema.nullable(),
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
  })
  .refine(hasValidSelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const translationPreferencesViewSchema = z
  .strictObject({
    ...siteTranslationFields,
    instagramEnabled: z.boolean(),
    translatePageShortcut: pageShortcutSchema.nullable(),
    undoPageShortcut: pageShortcutSchema.nullable(),
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
  })
  .refine(hasValidSelectedStyle)
  .refine(hasDistinctPageShortcuts);

export const defaultTranslationPreferences: z.infer<typeof translationPreferencesSchema> = {
  ...defaultPreferences,
  targetLanguage: null,
  mode: defaultTranslationMode,
  ...defaultTranslationCustomization,
  discordEnabled: false,
  instagramEnabled: false,
  translatePageShortcut: null,
  undoPageShortcut: null,
  selectionTranslation: false,
  experimentalContextEnabled: false,
};

export const preferencesPatchSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema.optional(),
    universalMode: z.boolean().optional(),
    discordEnabled: z.boolean().optional(),
    instagramEnabled: z.boolean().optional(),
    targetLanguage: targetLanguage.nullable().optional(),
    mode: translationModeSchema.optional(),
    styleId: translationCustomizationFields.styleId.optional(),
    customGuidance: translationCustomizationFields.customGuidance.optional(),
    contextLimits: translationCustomizationFields.contextLimits.optional(),
    translatePageShortcut: pageShortcutSchema.nullable().optional(),
    undoPageShortcut: pageShortcutSchema.nullable().optional(),
    selectionTranslation: z.boolean().optional(),
    experimentalContextEnabled: z.boolean().optional(),
  })
  .refine((patch) => Object.values(patch).some((value) => value !== undefined))
  .refine(
    ({ translatePageShortcut, undoPageShortcut }) =>
      translatePageShortcut === null ||
      undoPageShortcut === null ||
      translatePageShortcut === undefined ||
      undoPageShortcut === undefined ||
      translatePageShortcut !== undoPageShortcut,
  );

export type PreferencesPatch = z.infer<typeof preferencesPatchSchema>;
