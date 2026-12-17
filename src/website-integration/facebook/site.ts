import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the facebook stream implements its composer surface. */
export const facebookSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};