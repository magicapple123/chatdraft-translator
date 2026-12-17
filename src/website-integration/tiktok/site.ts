import type { SiteAdapter } from '../sites/contract';
import { bindTiktokDraft } from './draft';
import { bindTiktokSurface } from './surface';

/**
 * TikTok adapter (Q-08).
 * FIXTURE-ONLY: no account, unverified against the real site; see selectors.ts.
 */
export const tiktokSite: SiteAdapter = {
  surface: (document) => bindTiktokSurface(document),
  draft: (invocation) => bindTiktokDraft(invocation),
};
