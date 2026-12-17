import type { SiteAdapter } from '../sites/contract';
import { bindSiteDraft, bindSiteSurface } from '../reddit/composer-framework';
import { youtubeConfig } from './config';

export const youtubeSite: SiteAdapter = {
  surface: (document) => bindSiteSurface(document, youtubeConfig),
  draft: (invocation) => bindSiteDraft(invocation, youtubeConfig),
};
