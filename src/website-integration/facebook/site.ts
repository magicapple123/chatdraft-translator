import type { SiteAdapter } from '../sites/contract';
import { bindFacebookDraft } from './draft';
import { bindFacebookSurface } from './surface';

/**
 * Facebook adapter (Q-08), covering www.facebook.com and the owner-approved
 * www.messenger.com companion origin.
 * FIXTURE-ONLY: no account, unverified against the real site; see selectors.ts.
 */
export const facebookSite: SiteAdapter = {
  surface: (document) => bindFacebookSurface(document),
  draft: (invocation) => bindFacebookDraft(invocation),
};
