import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the youtube stream implements its composer surface. */
export const youtubeSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};