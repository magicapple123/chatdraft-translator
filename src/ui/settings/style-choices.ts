import type { MessageKey } from '../../i18n/en';
import { builtInStyleIds, type BuiltInStyleId } from '../../translation/styles';

export type StyleChoice = BuiltInStyleId | 'custom';

export const styleLabels = {
  natural: 'styleNatural',
  casual: 'styleCasual',
  friendly: 'styleFriendly',
  playful: 'stylePlayful',
  professional: 'styleProfessional',
  literal: 'styleLiteral',
  custom: 'styleCustom',
} as const satisfies Record<StyleChoice, MessageKey>;

export const styleChoices: readonly StyleChoice[] = [...builtInStyleIds, 'custom'];
