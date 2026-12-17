import { z } from 'zod';

import type { TranslationMode } from '../translation/task-contract';
import { customStylesSchema, hasValidStyleSelection, styleIdSchema } from './custom-styles';
import { defaultPreferences, uiLocales } from './preferences';
import {
  contextLimitsSchema,
  defaultTranslationCustomization,
  hasValidLegacySelectedStyle,
  legacyCustomizationFields,
} from './translation-customization';

export const uiLocaleSchema = z.enum(uiLocales);
export const translationModeSchema = z.enum(['instant-replace', 'preview-before-replace']);
export const replySuggestionModeSchema = z.enum(['choose-candidates', 'direct-replace']);
export const defaultTranslationMode: TranslationMode = 'instant-replace';
export const defaultReplySuggestionMode = 'choose-candidates' as const;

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

const legacyTranslationFields = { ...baseTranslationFields, ...legacyCustomizationFields };
export const versionFourPreferencesSchema = z
  .strictObject({ uiLocale: uiLocaleSchema, ...legacyTranslationFields })
  .refine(hasValidLegacySelectedStyle);
const legacySiteTranslationFields = { ...legacyTranslationFields, discordEnabled: z.boolean() };

// Only used to read v6–v9 records; page shortcuts no longer exist in v10.
const legacyPageShortcutSchema = z
  .string()
  .regex(/^Ctrl\+Alt\+Shift\+Key[A-Z]$/u)
  .nullable();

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
  .strictObject({ uiLocale: uiLocaleSchema, ...legacySiteTranslationFields })
  .refine(hasValidLegacySelectedStyle);
export const versionSixPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...legacySiteTranslationFields,
    translatePageShortcut: legacyPageShortcutSchema,
    undoPageShortcut: legacyPageShortcutSchema,
  })
  .refine(hasValidLegacySelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const versionSevenPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...legacySiteTranslationFields,
    translatePageShortcut: legacyPageShortcutSchema,
    undoPageShortcut: legacyPageShortcutSchema,
    selectionTranslation: z.boolean(),
  })
  .refine(hasValidLegacySelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const versionEightPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...legacySiteTranslationFields,
    translatePageShortcut: legacyPageShortcutSchema,
    undoPageShortcut: legacyPageShortcutSchema,
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
  })
  .refine(hasValidLegacySelectedStyle)
  .refine(hasDistinctPageShortcuts);
export const versionNinePreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    ...legacySiteTranslationFields,
    translatePageShortcut: legacyPageShortcutSchema,
    undoPageShortcut: legacyPageShortcutSchema,
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
    instagramEnabled: z.boolean(),
  })
  .refine(hasValidLegacySelectedStyle)
  .refine(hasDistinctPageShortcuts);

/** v10 records predate reply suggestions; v11 adds the two reply fields. */
export const versionTenPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    universalMode: z.boolean(),
    targetLanguage: targetLanguage
      .refine((value) => canonicalTargetLanguage(value) === value)
      .nullable(),
    mode: translationModeSchema,
    styleId: styleIdSchema,
    customStyles: customStylesSchema,
    contextLimits: contextLimitsSchema,
    discordEnabled: z.boolean(),
    instagramEnabled: z.boolean(),
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
  })
  .refine(hasValidStyleSelection);

/** v11 records predate the ten-site registry and the emoji finder. */
export const versionElevenPreferencesSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema,
    universalMode: z.boolean(),
    targetLanguage: targetLanguage
      .refine((value) => canonicalTargetLanguage(value) === value)
      .nullable(),
    mode: translationModeSchema,
    styleId: styleIdSchema,
    customStyles: customStylesSchema,
    contextLimits: contextLimitsSchema,
    discordEnabled: z.boolean(),
    instagramEnabled: z.boolean(),
    selectionTranslation: z.boolean(),
    experimentalContextEnabled: z.boolean(),
    replySuggestionsEnabled: z.boolean(),
    replySuggestionMode: replySuggestionModeSchema,
  })
  .refine(hasValidStyleSelection);

const sitePreferenceFields = {
  discordEnabled: z.boolean(),
  instagramEnabled: z.boolean(),
  telegramEnabled: z.boolean(),
  xEnabled: z.boolean(),
  redditEnabled: z.boolean(),
  tiktokEnabled: z.boolean(),
  facebookEnabled: z.boolean(),
  whatsappEnabled: z.boolean(),
  youtubeEnabled: z.boolean(),
  threadsEnabled: z.boolean(),
};

const currentTranslationFields = {
  universalMode: z.boolean(),
  targetLanguage: targetLanguage
    .refine((value) => canonicalTargetLanguage(value) === value)
    .nullable(),
  mode: translationModeSchema,
  styleId: styleIdSchema,
  customStyles: customStylesSchema,
  contextLimits: contextLimitsSchema,
  ...sitePreferenceFields,
  selectionTranslation: z.boolean(),
  experimentalContextEnabled: z.boolean(),
  replySuggestionsEnabled: z.boolean(),
  replySuggestionMode: replySuggestionModeSchema,
  emojiFinderEnabled: z.boolean(),
};

export const translationPreferencesSchema = z
  .strictObject({ uiLocale: uiLocaleSchema, ...currentTranslationFields })
  .refine(hasValidStyleSelection);

export const translationPreferencesViewSchema = z
  .strictObject(currentTranslationFields)
  .refine(hasValidStyleSelection);

const popupCustomStyleSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().nullable(),
});

/** Popup receives only id and name for custom styles; guidance never crosses this boundary. */
export const popupPreferencesViewSchema = z
  .strictObject({
    ...currentTranslationFields,
    customStyles: z.array(popupCustomStyleSchema).max(20),
  })
  .refine(hasValidStyleSelection);

export type CustomStyleSummary = z.infer<typeof popupCustomStyleSchema>;
export type TranslationPreferences = z.infer<typeof translationPreferencesSchema>;
export type TranslationPreferencesView = z.infer<typeof translationPreferencesViewSchema>;
export type PopupPreferencesView = z.infer<typeof popupPreferencesViewSchema>;

export const defaultTranslationPreferences: TranslationPreferences = {
  ...defaultPreferences,
  targetLanguage: null,
  mode: defaultTranslationMode,
  ...defaultTranslationCustomization,
  discordEnabled: false,
  instagramEnabled: false,
  telegramEnabled: false,
  xEnabled: false,
  redditEnabled: false,
  tiktokEnabled: false,
  facebookEnabled: false,
  whatsappEnabled: false,
  youtubeEnabled: false,
  threadsEnabled: false,
  selectionTranslation: false,
  experimentalContextEnabled: false,
  replySuggestionsEnabled: false,
  replySuggestionMode: defaultReplySuggestionMode,
  emojiFinderEnabled: false,
};

export const preferencesPatchSchema = z
  .strictObject({
    uiLocale: uiLocaleSchema.optional(),
    universalMode: z.boolean().optional(),
    discordEnabled: z.boolean().optional(),
    instagramEnabled: z.boolean().optional(),
    telegramEnabled: z.boolean().optional(),
    xEnabled: z.boolean().optional(),
    redditEnabled: z.boolean().optional(),
    tiktokEnabled: z.boolean().optional(),
    facebookEnabled: z.boolean().optional(),
    whatsappEnabled: z.boolean().optional(),
    youtubeEnabled: z.boolean().optional(),
    threadsEnabled: z.boolean().optional(),
    targetLanguage: targetLanguage.nullable().optional(),
    mode: translationModeSchema.optional(),
    styleId: styleIdSchema.optional(),
    contextLimits: contextLimitsSchema.optional(),
    selectionTranslation: z.boolean().optional(),
    experimentalContextEnabled: z.boolean().optional(),
    replySuggestionsEnabled: z.boolean().optional(),
    replySuggestionMode: replySuggestionModeSchema.optional(),
    emojiFinderEnabled: z.boolean().optional(),
  })
  .refine((patch) => Object.values(patch).some((value) => value !== undefined));

/** Popup may only update these two existing preferences. */
export const popupPreferencesPatchSchema = z
  .strictObject({
    targetLanguage: targetLanguage.nullable().optional(),
    styleId: styleIdSchema.optional(),
  })
  .refine((patch) => Object.values(patch).some((value) => value !== undefined));

export type PreferencesPatch = z.infer<typeof preferencesPatchSchema>;
export type PopupPreferencesPatch = z.infer<typeof popupPreferencesPatchSchema>;
