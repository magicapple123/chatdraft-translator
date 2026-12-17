import type { SiteAdapter } from '../sites/contract';
import { bindSiteDraft, bindSiteSurface } from '../reddit/composer-framework';
import { threadsConfig } from './config';

export const threadsSite: SiteAdapter = {
  surface: (document) => bindSiteSurface(document, threadsConfig),
  draft: (invocation) => bindSiteDraft(invocation, threadsConfig),
};
