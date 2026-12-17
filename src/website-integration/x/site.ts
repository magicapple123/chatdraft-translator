import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the x stream implements its composer surface. */
export const xSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};