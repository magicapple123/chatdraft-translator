import { describe, expect, it } from 'vitest';

import { noSiteGrants } from '../../src/dedicated-sites';
import { en, type MessageKey } from '../../src/i18n/en';
import { contextStatus } from '../../src/ui/settings/context-status';

const text = (key: MessageKey) => en[key];
const limits = { messageCount: 4, estimatedTokens: 700 };
const base = {
  discordEnabled: false,
  instagramEnabled: true,
  experimentalContextEnabled: true,
  contextLimits: limits,
};

describe('contextStatus', () => {
  it('counts Instagram grants as active context access', () => {
    expect(
      contextStatus({ preferences: base, siteGrants: { ...noSiteGrants, instagram: true } }, text),
    ).toMatchObject({
      siteActive: true,
      contextActive: true,
      text: 'Full drafts include up to 4 messages within about 700 tokens.',
    });
  });

  it('keeps context draft-only when Instagram access is not granted', () => {
    expect(contextStatus({ preferences: base, siteGrants: noSiteGrants }, text)).toMatchObject({
      siteActive: false,
      contextActive: false,
      text: 'Restore browser access to translate in Instagram.',
    });
  });

  it('requires a grant when several sites are enabled, and reports all off when none is enabled', () => {
    expect(
      contextStatus(
        { preferences: { ...base, discordEnabled: true }, siteGrants: noSiteGrants },
        text,
      ).text,
    ).toBe('Grant browser access to an enabled site to use conversation context.');
    expect(
      contextStatus(
        { preferences: { ...base, instagramEnabled: false }, siteGrants: noSiteGrants },
        text,
      ).text,
    ).toBe('Site access is off. Your context preferences are retained.');
  });

  it('keeps context off when disabled or when either limit is zero', () => {
    const granted = { ...noSiteGrants, instagram: true };
    expect(
      contextStatus(
        { preferences: { ...base, experimentalContextEnabled: false }, siteGrants: granted },
        text,
      ).text,
    ).toBe('Only the draft is sent, without recent messages.');
    expect(
      contextStatus(
        {
          preferences: { ...base, contextLimits: { messageCount: 0, estimatedTokens: 700 } },
          siteGrants: granted,
        },
        text,
      ).text,
    ).toBe('Only the draft is sent, without recent messages.');
  });

  it('treats any enabled and granted site as active context access', () => {
    expect(
      contextStatus(
        {
          preferences: { ...base, instagramEnabled: false, redditEnabled: true },
          siteGrants: { ...noSiteGrants, reddit: true },
        },
        text,
      ),
    ).toMatchObject({ siteActive: true, contextActive: true });
  });
});
