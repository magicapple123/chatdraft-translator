import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the reddit stream implements its composer surface. */
export const redditSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};