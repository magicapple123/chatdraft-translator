import type { SiteAdapter } from '../sites/contract';
import { bindXDraft } from './draft';
import { bindXSurface } from './surface';

export const xSite: SiteAdapter = {
  surface: (document) => bindXSurface(document),
  draft: (invocation) => bindXDraft(invocation),
};
