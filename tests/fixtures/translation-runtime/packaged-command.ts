import type { DedicatedSiteId } from '../../../src/dedicated-sites';

/** Exact origins requested per dedicated site (primary host plus owner-approved companions). */
const siteOrigins: Record<DedicatedSiteId, readonly string[]> = {
  discord: ['https://discord.com/*'],
  instagram: ['https://www.instagram.com/*'],
  telegram: ['https://web.telegram.org/*'],
  x: ['https://x.com/*'],
  reddit: ['https://www.reddit.com/*', 'https://chat.reddit.com/*'],
  tiktok: ['https://www.tiktok.com/*'],
  facebook: ['https://www.facebook.com/*', 'https://www.messenger.com/*'],
  whatsapp: ['https://web.whatsapp.com/*'],
  youtube: ['https://www.youtube.com/*'],
  threads: ['https://www.threads.net/*', 'https://www.threads.com/*'],
};

export function buildCaptureCommand(): string {
  return [
    '(() => {',
    '  const event = chrome.commands.onCommand;',
    '  const original = event.addListener.bind(event);',
    '  Object.defineProperty(event, "addListener", { value(listener) {',
    '    globalThis.fixtureCommand = listener;',
    '    original(listener);',
    '  }});',
    `  const siteOrigins = ${JSON.stringify(siteOrigins)};`,
    '  const grants = new Map();',
    '  for (const origins of Object.values(siteOrigins)) for (const origin of origins) grants.set(origin, false);',
    '  const contains = chrome.permissions.contains.bind(chrome.permissions);',
    '  Object.defineProperty(chrome.permissions, "contains", { value(request) {',
    '    const origins = request.origins ?? [];',
    '    if (origins.length > 0 && origins.every((origin) => grants.has(origin))) {',
    '      return Promise.resolve(origins.every((origin) => grants.get(origin)));',
    '    }',
    '    return contains(request);',
    '  }});',
    '  const removal = chrome.permissions.onRemoved;',
    '  const listen = removal.addListener.bind(removal);',
    '  const listeners = new Set();',
    '  Object.defineProperty(removal, "addListener", { value(listener) {',
    '    listeners.add(listener);',
    '    listen(listener);',
    '  }});',
    '  globalThis.setFixtureSiteGrant = (site, granted) => {',
    '    for (const origin of siteOrigins[site] ?? []) {',
    '      const revoked = grants.get(origin) && !granted;',
    '      grants.set(origin, granted);',
    '      if (revoked) for (const listener of listeners) listener({ origins: [origin] });',
    '    }',
    '  };',
    '})();',
  ].join('\n');
}
