import type { DedicatedSiteId } from '../dedicated-sites';
import type { MessageKey } from '../i18n/en';

interface SiteCopyKeys {
  readonly heading: MessageKey;
  readonly description: MessageKey;
  readonly grantMissing: MessageKey;
  readonly grantDenied: MessageKey;
  readonly restoreGrant: MessageKey;
  readonly scopeNote: MessageKey;
  readonly siteNote: MessageKey;
  readonly contextTitle: MessageKey;
}

export const siteCopyKeys: Record<DedicatedSiteId, SiteCopyKeys> = {
  discord: {
    heading: 'discordHeading',
    description: 'discordDescription',
    grantMissing: 'discordGrantMissing',
    grantDenied: 'discordGrantDenied',
    restoreGrant: 'discordRestoreGrant',
    scopeNote: 'serverChannelsOnly',
    siteNote: 'siteNoteDiscord',
    contextTitle: 'contextSiteDiscordTitle',
  },
  instagram: {
    heading: 'instagramHeading',
    description: 'instagramDescription',
    grantMissing: 'instagramGrantMissing',
    grantDenied: 'instagramGrantDenied',
    restoreGrant: 'instagramRestoreGrant',
    scopeNote: 'directMessagesOnly',
    siteNote: 'siteNoteInstagram',
    contextTitle: 'contextSiteInstagramTitle',
  },
  telegram: {
    heading: 'telegramHeading',
    description: 'telegramDescription',
    grantMissing: 'telegramGrantMissing',
    grantDenied: 'telegramGrantDenied',
    restoreGrant: 'telegramRestoreGrant',
    scopeNote: 'telegramScopeNote',
    siteNote: 'siteNoteTelegram',
    contextTitle: 'contextSiteTelegramTitle',
  },
  x: {
    heading: 'xHeading',
    description: 'xDescription',
    grantMissing: 'xGrantMissing',
    grantDenied: 'xGrantDenied',
    restoreGrant: 'xRestoreGrant',
    scopeNote: 'xScopeNote',
    siteNote: 'siteNoteX',
    contextTitle: 'contextSiteXTitle',
  },
  reddit: {
    heading: 'redditHeading',
    description: 'redditDescription',
    grantMissing: 'redditGrantMissing',
    grantDenied: 'redditGrantDenied',
    restoreGrant: 'redditRestoreGrant',
    scopeNote: 'redditScopeNote',
    siteNote: 'siteNoteReddit',
    contextTitle: 'contextSiteRedditTitle',
  },
  tiktok: {
    heading: 'tiktokHeading',
    description: 'tiktokDescription',
    grantMissing: 'tiktokGrantMissing',
    grantDenied: 'tiktokGrantDenied',
    restoreGrant: 'tiktokRestoreGrant',
    scopeNote: 'tiktokScopeNote',
    siteNote: 'siteNoteTiktok',
    contextTitle: 'contextSiteTiktokTitle',
  },
  facebook: {
    heading: 'facebookHeading',
    description: 'facebookDescription',
    grantMissing: 'facebookGrantMissing',
    grantDenied: 'facebookGrantDenied',
    restoreGrant: 'facebookRestoreGrant',
    scopeNote: 'facebookScopeNote',
    siteNote: 'siteNoteFacebook',
    contextTitle: 'contextSiteFacebookTitle',
  },
  whatsapp: {
    heading: 'whatsappHeading',
    description: 'whatsappDescription',
    grantMissing: 'whatsappGrantMissing',
    grantDenied: 'whatsappGrantDenied',
    restoreGrant: 'whatsappRestoreGrant',
    scopeNote: 'whatsappScopeNote',
    siteNote: 'siteNoteWhatsapp',
    contextTitle: 'contextSiteWhatsappTitle',
  },
  youtube: {
    heading: 'youtubeHeading',
    description: 'youtubeDescription',
    grantMissing: 'youtubeGrantMissing',
    grantDenied: 'youtubeGrantDenied',
    restoreGrant: 'youtubeRestoreGrant',
    scopeNote: 'youtubeScopeNote',
    siteNote: 'siteNoteYoutube',
    contextTitle: 'contextSiteYoutubeTitle',
  },
  threads: {
    heading: 'threadsHeading',
    description: 'threadsDescription',
    grantMissing: 'threadsGrantMissing',
    grantDenied: 'threadsGrantDenied',
    restoreGrant: 'threadsRestoreGrant',
    scopeNote: 'threadsScopeNote',
    siteNote: 'siteNoteThreads',
    contextTitle: 'contextSiteThreadsTitle',
  },
};
