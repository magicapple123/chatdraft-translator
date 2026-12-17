import type { SiteAdapter } from '../sites/contract';
import { bindInstagramDraft } from './dm-draft';
import { bindInstagramDirect } from './dm-surface';

export const instagramSite: SiteAdapter = {
  surface: (document) => bindInstagramDirect(document),
  draft: (invocation) => bindInstagramDraft(invocation),
};