export const dedicatedSiteIds = ['discord', 'instagram'] as const;

export type DedicatedSiteId = (typeof dedicatedSiteIds)[number];

export interface DedicatedSitePreferences {
  readonly discordEnabled: boolean;
  readonly instagramEnabled: boolean;
}

interface DedicatedSiteDefinition {
  readonly hostPermission: string;
  readonly preferenceKey: keyof DedicatedSitePreferences;
}

const discordChannelPath = /^\/channels\/(\d{1,22})\/(\d{1,22})\/?$/u;
const instagramThreadPath = /^\/direct\/t\/(\d{1,32})\/?$/u;

export const dedicatedSiteDefinitions: Record<DedicatedSiteId, DedicatedSiteDefinition> = {
  discord: { hostPermission: 'https://discord.com/*', preferenceKey: 'discordEnabled' },
  instagram: { hostPermission: 'https://www.instagram.com/*', preferenceKey: 'instagramEnabled' },
};

export function isDiscordChannelUrl(value: string): boolean {
  const url = URL.parse(value);
  return (
    url?.origin === 'https://discord.com' &&
    !url.username &&
    !url.password &&
    discordChannelPath.test(url.pathname)
  );
}

export function isInstagramDirectUrl(value: string): boolean {
  const url = URL.parse(value);
  return (
    url?.origin === 'https://www.instagram.com' &&
    !url.username &&
    !url.password &&
    instagramThreadPath.test(url.pathname)
  );
}

export function matchDedicatedSiteUrl(value: string): DedicatedSiteId | undefined {
  if (isDiscordChannelUrl(value)) return 'discord';
  if (isInstagramDirectUrl(value)) return 'instagram';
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
