export const dedicatedSiteIds = [
  'discord',
  'instagram',
  'telegram',
  'x',
  'reddit',
  'tiktok',
  'facebook',
  'whatsapp',
  'youtube',
  'threads',
] as const;

export type DedicatedSiteId = (typeof dedicatedSiteIds)[number];

export type DedicatedSitePreferenceKey = `${DedicatedSiteId}Enabled`;

export type DedicatedSitePreferences = Readonly<Record<DedicatedSitePreferenceKey, boolean>>;

interface DedicatedSiteDefinition {
  readonly hostPermission: string;
  readonly preferenceKey: DedicatedSitePreferenceKey;
  readonly matches: (url: URL) => boolean;
}

const discordChannelPath = /^\/channels\/(?:\d{1,22}|@me)\/(\d{1,22})\/?$/u;
const instagramThreadPath = /^\/direct\/t\/(\d{1,32})\/?$/u;
const instagramCommentsPath = /^\/(?:p|reels?)\/[A-Za-z0-9_-]{1,32}\/?$/u;
const xStatusPath = /^\/[A-Za-z0-9_]{1,30}\/status\/\d{1,25}(?:\/[A-Za-z0-9_/-]*)?$/u;

function hasExactOrigin(url: URL, origin: string): boolean {
  return url.origin === origin && !url.username && !url.password;
}

function isDiscordUrl(url: URL): boolean {
  return hasExactOrigin(url, 'https://discord.com') && discordChannelPath.test(url.pathname);
}

export function isDiscordChannelUrl(value: string): boolean {
  const url = URL.parse(value);
  return url !== null && isDiscordUrl(url);
}

export function isInstagramDirectUrl(value: string): boolean {
  const url = URL.parse(value);
  return (
    url !== null &&
    hasExactOrigin(url, 'https://www.instagram.com') &&
    instagramThreadPath.test(url.pathname)
  );
}

export function isInstagramCommentsUrl(value: string): boolean {
  const url = URL.parse(value);
  return (
    url !== null &&
    hasExactOrigin(url, 'https://www.instagram.com') &&
    instagramCommentsPath.test(url.pathname)
  );
}

function isXUrl(url: URL): boolean {
  if (!hasExactOrigin(url, 'https://x.com')) return false;
  return (
    url.pathname === '/i/chat' ||
    url.pathname.startsWith('/i/chat/') ||
    url.pathname === '/compose/post' ||
    xStatusPath.test(url.pathname)
  );
}

const originMatcher = (origin: string) => (url: URL) => hasExactOrigin(url, origin);

export const dedicatedSiteDefinitions: Record<DedicatedSiteId, DedicatedSiteDefinition> = {
  discord: {
    hostPermission: 'https://discord.com/*',
    preferenceKey: 'discordEnabled',
    matches: isDiscordUrl,
  },
  instagram: {
    hostPermission: 'https://www.instagram.com/*',
    preferenceKey: 'instagramEnabled',
    matches: (url) =>
      hasExactOrigin(url, 'https://www.instagram.com') &&
      (instagramThreadPath.test(url.pathname) || instagramCommentsPath.test(url.pathname)),
  },
  telegram: {
    hostPermission: 'https://web.telegram.org/*',
    preferenceKey: 'telegramEnabled',
    matches: (url) =>
      hasExactOrigin(url, 'https://web.telegram.org') && /^\/(?:a|k)(?:\/|$)/u.test(url.pathname),
  },
  x: {
    hostPermission: 'https://x.com/*',
    preferenceKey: 'xEnabled',
    matches: isXUrl,
  },
  reddit: {
    hostPermission: 'https://www.reddit.com/*',
    preferenceKey: 'redditEnabled',
    matches: originMatcher('https://www.reddit.com'),
  },
  tiktok: {
    hostPermission: 'https://www.tiktok.com/*',
    preferenceKey: 'tiktokEnabled',
    matches: originMatcher('https://www.tiktok.com'),
  },
  facebook: {
    hostPermission: 'https://www.facebook.com/*',
    preferenceKey: 'facebookEnabled',
    matches: originMatcher('https://www.facebook.com'),
  },
  whatsapp: {
    hostPermission: 'https://web.whatsapp.com/*',
    preferenceKey: 'whatsappEnabled',
    matches: originMatcher('https://web.whatsapp.com'),
  },
  youtube: {
    hostPermission: 'https://www.youtube.com/*',
    preferenceKey: 'youtubeEnabled',
    matches: originMatcher('https://www.youtube.com'),
  },
  threads: {
    hostPermission: 'https://www.threads.net/*',
    preferenceKey: 'threadsEnabled',
    matches: originMatcher('https://www.threads.net'),
  },
};

export const noSiteGrants: Readonly<Record<DedicatedSiteId, boolean>> = Object.fromEntries(
  dedicatedSiteIds.map((site) => [site, false]),
) as Record<DedicatedSiteId, boolean>;

export function matchDedicatedSiteUrl(value: string): DedicatedSiteId | undefined {
  const url = URL.parse(value);
  if (url === null) return undefined;
  for (const site of dedicatedSiteIds) {
    if (dedicatedSiteDefinitions[site].matches(url)) return site;
  }
  return undefined;
}

export function enabledDedicatedSite(
  preferences: DedicatedSitePreferences,
  url: string,
): DedicatedSiteId | undefined {
  const site = matchDedicatedSiteUrl(url);
  return site && preferences[dedicatedSiteDefinitions[site].preferenceKey] ? site : undefined;
}

export function hostPermissionForSite(site: DedicatedSiteId): string {
  return dedicatedSiteDefinitions[site].hostPermission;
}
