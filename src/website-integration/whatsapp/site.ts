import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the whatsapp stream implements its composer surface. */
export const whatsappSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};