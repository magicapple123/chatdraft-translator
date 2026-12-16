import { z } from 'zod';

import {
  builtInStyleIds,
  isValidCustomGuidance,
  maxCustomGuidanceBytes,
  type BuiltInStyleId,
  type TranslationStyle,
} from '../translation/styles';

export const maxCustomStyles = 20;
export const maxCustomStyleNameLength = 40;

export const customStyleNameSchema = z
  .string()
  .refine(
    (value) =>
      value === value.trim() && value.length >= 1 && value.length <= maxCustomStyleNameLength,
  );

export const customStyleGuidanceSchema = z
  .string()
  .max(maxCustomGuidanceBytes)
  .refine(isValidCustomGuidance);

export const customStyleSchema = z.strictObject({
  id: z.uuid(),
  name: customStyleNameSchema.nullable(),
  guidance: customStyleGuidanceSchema,
});

export type CustomStyle = z.infer<typeof customStyleSchema>;

export function hasUniqueCustomStyles(
  styles: readonly { readonly id: string; readonly name: string | null }[],
): boolean {
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const style of styles) {
    if (ids.has(style.id)) return false;
    ids.add(style.id);
    if (style.name === null) continue;
    const key = style.name.trim().toLowerCase();
    if (names.has(key)) return false;
    names.add(key);
  }
  return true;
}

export const customStylesSchema = z
  .array(customStyleSchema)
  .max(maxCustomStyles)
  .refine(hasUniqueCustomStyles);

export const styleIdSchema = z.union([z.enum(builtInStyleIds), z.uuid()]);

export function isBuiltInStyleId(value: string): value is BuiltInStyleId {
  return (builtInStyleIds as readonly string[]).includes(value);
}

export interface StyleSelection {
  readonly styleId: string;
  readonly customStyles: readonly { readonly id: string }[];
}

export function hasValidStyleSelection({ styleId, customStyles }: StyleSelection): boolean {
  return isBuiltInStyleId(styleId) || customStyles.some(({ id }) => id === styleId);
}

export function resolveSelectedStyle({
  styleId,
  customStyles,
}: {
  readonly styleId: string;
  readonly customStyles: readonly CustomStyle[];
}): TranslationStyle {
  if (isBuiltInStyleId(styleId)) return { kind: 'built-in', id: styleId };
  const selected = customStyles.find(({ id }) => id === styleId);
  if (!selected) throw new Error('Missing custom style for the selected style id.');
  return { kind: 'custom', guidance: selected.guidance };
}

export function normalizeCustomStyleName(name: string): string | undefined {
  const trimmed = name.trim();
  return trimmed.length >= 1 && trimmed.length <= maxCustomStyleNameLength ? trimmed : undefined;
}

export function hasCustomStyleNameConflict(
  styles: readonly CustomStyle[],
  name: string,
  exceptId?: string,
): boolean {
  const key = name.trim().toLowerCase();
  return styles.some(
    (style) => style.id !== exceptId && style.name !== null && style.name.toLowerCase() === key,
  );
}

export type CustomStyleChange =
  | { readonly operation: 'add'; readonly name: string; readonly guidance: string }
  | {
      readonly operation: 'edit';
      readonly id: string;
      readonly name: string;
      readonly guidance: string;
    }
  | { readonly operation: 'delete'; readonly id: string };

export const customStyleChangeSchema = z.discriminatedUnion('operation', [
  z.strictObject({
    operation: z.literal('add'),
    name: z.string().min(1).max(2_000),
    guidance: customStyleGuidanceSchema,
  }),
  z.strictObject({
    operation: z.literal('edit'),
    id: z.uuid(),
    name: z.string().min(1).max(2_000),
    guidance: customStyleGuidanceSchema,
  }),
  z.strictObject({ operation: z.literal('delete'), id: z.uuid() }),
]);

export interface CustomStyleSelectionUpdate {
  readonly styleId: string;
  readonly customStyles: CustomStyle[];
}

export function applyCustomStyleChange(
  selection: { readonly styleId: string; readonly customStyles: readonly CustomStyle[] },
  change: CustomStyleChange,
  newId: () => string = () => crypto.randomUUID(),
): CustomStyleSelectionUpdate | undefined {
  const { styleId, customStyles } = selection;
  if (change.operation === 'add') {
    if (customStyles.length >= maxCustomStyles) return undefined;
    const name = normalizeCustomStyleName(change.name);
    if (!name || hasCustomStyleNameConflict(customStyles, name)) return undefined;
    if (!customStyleGuidanceSchema.safeParse(change.guidance).success) return undefined;
    const id = newId();
    if (!z.uuid().safeParse(id).success || customStyles.some((style) => style.id === id)) {
      return undefined;
    }
    return {
      styleId: id,
      customStyles: [...customStyles, { id, name, guidance: change.guidance }],
    };
  }
  const current = customStyles.find(({ id }) => id === change.id);
  if (!current) return undefined;
  if (change.operation === 'edit') {
    const name = normalizeCustomStyleName(change.name);
    if (!name || hasCustomStyleNameConflict(customStyles, name, current.id)) return undefined;
    if (!customStyleGuidanceSchema.safeParse(change.guidance).success) return undefined;
    return {
      styleId,
      customStyles: customStyles.map((style) =>
        style.id === current.id ? { ...style, name, guidance: change.guidance } : style,
      ),
    };
  }
  return {
    styleId: styleId === current.id ? 'natural' : styleId,
    customStyles: customStyles.filter(({ id }) => id !== current.id),
  };
}
