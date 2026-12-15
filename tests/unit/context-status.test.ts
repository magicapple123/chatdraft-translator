import { describe, expect, it } from 'vitest';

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
      contextStatus({ preferences: base, discordGranted: false, instagramGranted: true }, text),
    ).toMatchObject({
      siteActive: true,
      contextActive: true,
      text: 'Full drafts include up to 4 messages within about 700 tokens.',
    });
  });

  it('keeps context draft-only when Instagram access is not granted', () => {
    expect(
      contextStatus({ preferences: base, discordGranted: false, instagramGranted: false }, text),
    ).toMatchObject({
      siteActive: false,
      contextActive: false,
      text: 'Restore browser access to translate in Instagram.',
    });
  });

  it('requires a grant when both sites are enabled, and reports both off when neither is enabled', () => {
    expect(
      contextStatus(
        {
          preferences: { ...base, discordEnabled: true },
          discordGranted: false,
          instagramGranted: false,
        },
        text,
      ).text,
    ).toBe('Grant browser access to an enabled site to use conversation context.');
    expect(
      contextStatus(
        {
          preferences: { ...base, instagramEnabled: false },
          discordGranted: false,
          instagramGranted: false,
        },
        text,
      ).text,
    ).toBe('Discord and Instagram access are off. Your context preferences are retained.');
  });

  it('keeps context off when disabled or when either limit is zero', () => {
    expect(
      contextStatus(
        {
          preferences: { ...base, experimentalContextEnabled: false },
          discordGranted: false,
          instagramGranted: true,
        },
        text,
      ).text,
    ).toBe('Only the draft is sent, without recent messages.');
    expect(
      contextStatus(
        {
          preferences: { ...base, contextLimits: { messageCount: 0, estimatedTokens: 700 } },
          discordGranted: false,
          instagramGranted: true,
        },
        text,
      ).text,
    ).toBe('Only the draft is sent, without recent messages.');
  });
});
