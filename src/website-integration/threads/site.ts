import type { SiteAdapter } from '../sites/contract';

/** Placeholder adapter: fails closed until the threads stream implements its composer surface. */
export const threadsSite: SiteAdapter = {
  surface: () => undefined,
  draft: () => undefined,
};