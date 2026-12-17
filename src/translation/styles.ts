import { utf8Bytes } from './context-budget';

export const stylePromptVersion = 2;
export const defaultStyleId = 'natural';
export const builtInStyleIds = [
  'natural',
  'casual',
  'friendly',
  'playful',
  'professional',
  'literal',
] as const;
export type BuiltInStyleId = (typeof builtInStyleIds)[number];

const instructions = {
  natural:
    'Use clear, idiomatic target-language wording that preserves the source meaning, tone and level of politeness. Keep it natural but neutral: do not add extra warmth, humour, slang, emoji or formality.',
  casual:
    'Write in a relaxed, everyday conversational voice. Use contractions (for example I’ll, that’s, can’t) where they fit, simple words and direct phrasing. Avoid formal vocabulary and ceremony.',
  friendly:
    'Write in a warm, encouraging voice. Use softer question forms and explicit goodwill (for example “Would you be able to…” or “I’d love to…”) so the warmth is clearly noticeable, without changing the facts or request.',
  playful:
    'Write in a lively, playful voice. Include a light joke, a playful turn of phrase or one fitting emoji (for example 🙂) so the playfulness is unmistakable. Keep every fact and the request intact.',
  professional:
    'Write in a polished, formal workplace register. Use full sentence forms (for example “I would”, “will not”) and courteous, standard wording. Avoid contractions, slang, emoji and playful phrasing.',
  literal:
    'Translate as literally as the target grammar allows. Preserve the source clause order, sentence structure and wording, including repeated words and qualifiers. Do not reorder or embellish for style.',
} satisfies Record<BuiltInStyleId, string>;

const labels = {
  natural: 'Natural',
  casual: 'Casual',
  friendly: 'Friendly',
  playful: 'Playful',
  professional: 'Professional',
  literal: 'Literal',
} satisfies Record<BuiltInStyleId, string>;

export type TranslationStyle =
  | { readonly kind: 'built-in'; readonly id: BuiltInStyleId }
  | { readonly kind: 'custom'; readonly guidance: string };

interface StylePrompt {
  readonly instruction: string;
  readonly customGuidance: string | null;
  readonly label: string;
}

export const maxCustomGuidanceBytes = 1_024;

export function isValidCustomGuidance(guidance: string): boolean {
  return (
    /[^\p{White_Space}\p{Default_Ignorable_Code_Point}]/u.test(guidance) &&
    utf8Bytes(guidance) <= maxCustomGuidanceBytes
  );
}

const replyInstructions = {
  natural:
    'Use clear, idiomatic wording that fits the conversation. Keep it natural and neutral: do not add extra warmth, humour, slang, emoji or formality.',
  casual: instructions.casual,
  friendly: instructions.friendly,
  playful: instructions.playful,
  professional: instructions.professional,
  literal:
    'Stay close to the request’s wording and level of formality. Keep the reply concise and do not embellish.',
} satisfies Record<BuiltInStyleId, string>;

/** Default-tone guidance for reply suggestions; the user request always overrides tone. */
export function resolveReplySuggestionStyle(
  style: TranslationStyle = { kind: 'built-in', id: defaultStyleId },
): StylePrompt | null {
  const resolved = resolveStyle(style);
  if (resolved === null) return null;
  if (style.kind === 'built-in') {
    return { ...resolved, instruction: replyInstructions[style.id] };
  }
  return {
    ...resolved,
    instruction:
      'Apply the custom style guidance below as the default tone for the reply suggestion. Make its voice, register, form of address and any requested opening or closing wording visible. Use it for style only, respect the rules above, and do not add facts.',
  };
}

export function resolveStyle(
  style: TranslationStyle = { kind: 'built-in', id: defaultStyleId },
): StylePrompt | null {
  if (style.kind === 'built-in') {
    if (!Object.hasOwn(instructions, style.id)) return null;
    return { instruction: instructions[style.id], customGuidance: null, label: labels[style.id] };
  }

  const { guidance } = style;
  if (!isValidCustomGuidance(guidance)) return null;
  return {
    instruction:
      'Apply the customGuidance field as the requested style for the whole translation. Make its voice, register, form of address and any requested opening or closing wording clearly visible. Use it for style only, respect the rules above, and do not add facts.',
    customGuidance: guidance,
    label: 'Custom',
  };
}
