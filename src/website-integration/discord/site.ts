import type { SiteAdapter } from '../sites/contract';
import { bindDiscordDraft } from './channel-draft';
import { bindDiscordChannel } from './channel-surface';

export const discordSite: SiteAdapter = {
  surface: (document) => bindDiscordChannel(document),
  draft: (invocation) => {
    const { selection, ...rest } = invocation;
    return bindDiscordDraft({ ...rest, ...(selection && { selection }) });
  },
};
