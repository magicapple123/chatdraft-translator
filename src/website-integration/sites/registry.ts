import type { DedicatedSiteId } from '../../dedicated-sites';
import type { SiteAdapter } from './contract';
import { discordSite } from '../discord/site';
import { instagramSite } from '../instagram/site';
import { telegramSite } from '../telegram/site';
import { xSite } from '../x/site';
import { redditSite } from '../reddit/site';
import { tiktokSite } from '../tiktok/site';
import { facebookSite } from '../facebook/site';
import { whatsappSite } from '../whatsapp/site';
import { youtubeSite } from '../youtube/site';
import { threadsSite } from '../threads/site';

const adapters: Record<DedicatedSiteId, SiteAdapter> = {
  discord: discordSite,
  instagram: instagramSite,
  telegram: telegramSite,
  x: xSite,
  reddit: redditSite,
  tiktok: tiktokSite,
  facebook: facebookSite,
  whatsapp: whatsappSite,
  youtube: youtubeSite,
  threads: threadsSite,
};

const closedAdapter: SiteAdapter = { surface: () => undefined, draft: () => undefined };

export function siteAdapterFor(site: DedicatedSiteId): SiteAdapter {
  return adapters[site] ?? closedAdapter;
}
