import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the telegram stream implements its composer surface. */
export const telegramSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};