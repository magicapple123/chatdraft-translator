import { describe, expect, it } from 'vitest';

import {
  dedicatedSiteIds,
  enabledDedicatedSite,
  hostPermissionForSite,
  isDiscordChannelUrl,
  isInstagramDirectUrl,
  matchDedicatedSiteUrl,
} from '../../src/dedicated-sites';

describe('dedicated site URLs', () => {
  it('matches Discord server-channel routes only', () => {
    expect(isDiscordChannelUrl('https://discord.com/channels/101/202')).toBe(true);
    expect(isDiscordChannelUrl('https://discord.com/channels/101/202/?x=1#y')).toBe(true);
    for (const value of [
      'http://discord.com/channels/101/202',
      'https://www.discord.com/channels/101/202',
      'https://discord.com/channels/101',
      'https://discord.com/channels/abc/202',
      'https://discord.com/channels/101/202/extra',
      'https://discord.com/channels/@me',
    ]) {
      expect(isDiscordChannelUrl(value), value).toBe(false);
    }
  });

  it('matches exact Instagram direct-thread routes only', () => {
    expect(isInstagramDirectUrl('https://www.instagram.com/direct/t/105000000000001/')).toBe(true);
    expect(isInstagramDirectUrl('https://www.instagram.com/direct/t/105000000000001')).toBe(true);
    expect(isInstagramDirectUrl('https://www.instagram.com/direct/t/105000000000001/?hl=en')).toBe(
      true,
    );
    for (const value of [
      'http://www.instagram.com/direct/t/105000000000001/',
      'https://instagram.com/direct/t/105000000000001/',
      'https://www.instagram.com.evil.test/direct/t/105000000000001/',
      'https://www.instagram.com/direct/inbox/',
      'https://www.instagram.com/direct/requests/',
      'https://www.instagram.com/direct/t/not-a-number/',
      'https://www.instagram.com/direct/t/105000000000001/extra/',
      'https://www.instagram.com/p/abc/',
    ]) {
      expect(isInstagramDirectUrl(value), value).toBe(false);
    }
  });

  it('selects the enabled site for a URL without granting paths itself', () => {
    const discord = 'https://discord.com/channels/101/202';
    const instagram = 'https://www.instagram.com/direct/t/105000000000001/';
    expect(matchDedicatedSiteUrl(discord)).toBe('discord');
    expect(matchDedicatedSiteUrl(instagram)).toBe('instagram');
    expect(matchDedicatedSiteUrl('https://www.instagram.com/direct/inbox/')).toBeUndefined();
    expect(
      enabledDedicatedSite({ discordEnabled: false, instagramEnabled: false }, instagram),
    ).toBe(undefined);
    expect(enabledDedicatedSite({ discordEnabled: true, instagramEnabled: false }, instagram)).toBe(
      undefined,
    );
    expect(enabledDedicatedSite({ discordEnabled: false, instagramEnabled: true }, instagram)).toBe(
      'instagram',
    );
    expect(enabledDedicatedSite({ discordEnabled: true, instagramEnabled: true }, discord)).toBe(
      'discord',
    );
  });

  it('requests only the exact host for each site', () => {
    expect(dedicatedSiteIds).toEqual(['discord', 'instagram']);
    expect(hostPermissionForSite('discord')).toBe('https://discord.com/*');
    expect(hostPermissionForSite('instagram')).toBe('https://www.instagram.com/*');
  });
});
