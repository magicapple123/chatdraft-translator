import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the tiktok stream implements its composer surface. */
export const tiktokSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};