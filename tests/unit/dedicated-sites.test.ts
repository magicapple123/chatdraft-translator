import { describe, expect, it } from 'vitest';

import {
  dedicatedSiteIds,
  enabledDedicatedSite,
  hostPermissionForSite,
  hostPermissionsForSite,
  isDiscordChannelUrl,
  isInstagramCommentsUrl,
  isInstagramDirectUrl,
  matchDedicatedSiteUrl,
  noSiteGrants,
  type DedicatedSitePreferences,
} from '../../src/dedicated-sites';

const prefs = (overrides: Partial<DedicatedSitePreferences> = {}): DedicatedSitePreferences => ({
  ...noSiteGrants,
  discordEnabled: false,
  instagramEnabled: false,
  telegramEnabled: false,
  xEnabled: false,
  redditEnabled: false,
  tiktokEnabled: false,
  facebookEnabled: false,
  whatsappEnabled: false,
  youtubeEnabled: false,
  threadsEnabled: false,
  ...overrides,
});

describe('dedicated site URLs', () => {
  it('matches Discord server-channel and direct-message routes only', () => {
    expect(isDiscordChannelUrl('https://discord.com/channels/101/202')).toBe(true);
    expect(isDiscordChannelUrl('https://discord.com/channels/101/202/?x=1#y')).toBe(true);
    expect(isDiscordChannelUrl('https://discord.com/channels/@me/303')).toBe(true);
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

  it('matches exact Instagram direct-thread and post-comment routes only', () => {
    expect(isInstagramDirectUrl('https://www.instagram.com/direct/t/105000000000001/')).toBe(true);
    expect(isInstagramDirectUrl('https://www.instagram.com/direct/t/105000000000001')).toBe(true);
    expect(isInstagramDirectUrl('https://www.instagram.com/direct/t/105000000000001/?hl=en')).toBe(
      true,
    );
    expect(isInstagramCommentsUrl('https://www.instagram.com/p/Abc_123-/')).toBe(true);
    expect(isInstagramCommentsUrl('https://www.instagram.com/reels/Abc_123-/')).toBe(true);
    for (const value of [
      'http://www.instagram.com/direct/t/105000000000001/',
      'https://instagram.com/direct/t/105000000000001/',
      'https://www.instagram.com.evil.test/direct/t/105000000000001/',
      'https://www.instagram.com/direct/inbox/',
      'https://www.instagram.com/direct/requests/',
      'https://www.instagram.com/direct/t/not-a-number/',
      'https://www.instagram.com/direct/t/105000000000001/extra/',
    ]) {
      expect(isInstagramDirectUrl(value), value).toBe(false);
      expect(isInstagramCommentsUrl(value), value).toBe(false);
    }
    expect(isInstagramCommentsUrl('https://www.instagram.com/p/abc/')).toBe(true);
    expect(isInstagramDirectUrl('https://www.instagram.com/p/abc/')).toBe(false);
  });

  it('matches the routes of the eight newly registered sites', () => {
    expect(matchDedicatedSiteUrl('https://web.telegram.org/a/')).toBe('telegram');
    expect(matchDedicatedSiteUrl('https://web.telegram.org/k/')).toBe('telegram');
    expect(matchDedicatedSiteUrl('https://web.telegram.org/')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://x.com/i/chat/123')).toBe('x');
    expect(matchDedicatedSiteUrl('https://x.com/compose/post')).toBe('x');
    expect(matchDedicatedSiteUrl('https://x.com/alice/status/123456')).toBe('x');
    expect(matchDedicatedSiteUrl('https://x.com/home')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://www.reddit.com/r/test/comments/abc/')).toBe('reddit');
    expect(matchDedicatedSiteUrl('https://www.tiktok.com/@a/video/1')).toBe('tiktok');
    expect(matchDedicatedSiteUrl('https://www.facebook.com/messages/t/1')).toBe('facebook');
    expect(matchDedicatedSiteUrl('https://web.whatsapp.com/')).toBe('whatsapp');
    expect(matchDedicatedSiteUrl('https://www.youtube.com/watch?v=1')).toBe('youtube');
    expect(matchDedicatedSiteUrl('https://www.threads.net/@a/post/x')).toBe('threads');
    expect(matchDedicatedSiteUrl('https://telegram.org/')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://example.com/')).toBeUndefined();
  });

  it('selects the enabled site for a URL without granting paths itself', () => {
    const discord = 'https://discord.com/channels/101/202';
    const instagram = 'https://www.instagram.com/direct/t/105000000000001/';
    expect(matchDedicatedSiteUrl(discord)).toBe('discord');
    expect(matchDedicatedSiteUrl(instagram)).toBe('instagram');
    expect(matchDedicatedSiteUrl('https://www.instagram.com/direct/inbox/')).toBeUndefined();
    expect(enabledDedicatedSite(prefs(), instagram)).toBe(undefined);
    expect(enabledDedicatedSite(prefs({ discordEnabled: true }), instagram)).toBe(undefined);
    expect(enabledDedicatedSite(prefs({ instagramEnabled: true }), instagram)).toBe('instagram');
    expect(enabledDedicatedSite(prefs({ discordEnabled: true }), discord)).toBe('discord');
    expect(enabledDedicatedSite(prefs({ redditEnabled: true }), 'https://www.reddit.com/')).toBe(
      'reddit',
    );
    expect(enabledDedicatedSite(prefs(), 'https://www.reddit.com/')).toBe(undefined);
  });

  it('requests only the exact host for each site', () => {
    expect(dedicatedSiteIds).toEqual([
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
    ]);
    expect(dedicatedSiteIds.map(hostPermissionForSite)).toEqual([
      'https://discord.com/*',
      'https://www.instagram.com/*',
      'https://web.telegram.org/*',
      'https://x.com/*',
      'https://www.reddit.com/*',
      'https://www.tiktok.com/*',
      'https://www.facebook.com/*',
      'https://web.whatsapp.com/*',
      'https://www.youtube.com/*',
      'https://www.threads.net/*',
    ]);
    expect(hostPermissionsForSite('reddit')).toEqual([
      'https://www.reddit.com/*',
      'https://chat.reddit.com/*',
    ]);
    expect(hostPermissionsForSite('facebook')).toEqual([
      'https://www.facebook.com/*',
      'https://www.messenger.com/*',
    ]);
    expect(hostPermissionsForSite('threads')).toEqual([
      'https://www.threads.net/*',
      'https://www.threads.com/*',
    ]);
    expect(hostPermissionsForSite('discord')).toEqual(['https://discord.com/*']);
  });

  it('routes the owner-approved companion origins to their sites', () => {
    expect(matchDedicatedSiteUrl('https://chat.reddit.com/r/test')).toBe('reddit');
    expect(matchDedicatedSiteUrl('https://www.reddit.com/chat/r/test')).toBe('reddit');
    expect(matchDedicatedSiteUrl('https://www.messenger.com/t/1')).toBe('facebook');
    expect(matchDedicatedSiteUrl('https://www.facebook.com/messages/t/1')).toBe('facebook');
    expect(matchDedicatedSiteUrl('https://www.threads.com/@a/post/x')).toBe('threads');
    expect(matchDedicatedSiteUrl('https://www.threads.net/@a/post/x')).toBe('threads');
    expect(matchDedicatedSiteUrl('https://evil-threads.com/@a/post/x')).toBeUndefined();
    expect(matchDedicatedSiteUrl('https://chat.reddit.com.evil.test/')).toBeUndefined();
  });
});
