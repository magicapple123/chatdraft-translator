import type { SiteAdapter } from '../sites/contract';
import { bindTelegramDraft } from './draft';
import { bindTelegramSurface } from './surface';

export const telegramSite: SiteAdapter = {
  surface: (document) => bindTelegramSurface(document),
  draft: (invocation) => bindTelegramDraft(invocation),
};
