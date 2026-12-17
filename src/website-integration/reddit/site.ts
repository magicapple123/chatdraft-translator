import type { SiteAdapter } from '../sites/contract';
import { bindSiteDraft, bindSiteSurface } from './composer-framework';
import { redditConfig } from './config';

export const redditSite: SiteAdapter = {
  surface: (document) => bindSiteSurface(document, redditConfig),
  draft: (invocation) => bindSiteDraft(invocation, redditConfig),
};
