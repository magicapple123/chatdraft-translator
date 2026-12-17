import type { SiteAdapter } from '../sites/contract';
import { bindWhatsappDraft } from './draft';
import { bindWhatsappSurface } from './surface';

/**
 * WhatsApp Web adapter (Q-09a).
 * FIXTURE-ONLY: no account, unverified against the real site; see selectors.ts.
 */
export const whatsappSite: SiteAdapter = {
  surface: (document) => bindWhatsappSurface(document),
  draft: (invocation) => bindWhatsappDraft(invocation),
};
