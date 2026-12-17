import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

import {
  chromium,
  test as base,
  type BrowserContext,
  type Page,
  type Worker,
} from '@playwright/test';
import type { Browser } from 'wxt/browser';
import { z } from 'zod';

import { extensionSourceRoot } from '../extension-source';
import { openFixture } from './harness';

declare const chrome: Pick<typeof Browser, 'storage' | 'tabs'>;
declare const fixtureCommand: (name: string, tab: Browser.tabs.Tab) => void;
declare const setFixtureSiteGrant: (site: 'discord' | 'instagram', granted: boolean) => void;

const captureCommand = [
  '(() => {',
  '  const event = chrome.commands.onCommand;',
  '  const original = event.addListener.bind(event);',
  '  Object.defineProperty(event, "addListener", { value(listener) {',
  '    globalThis.fixtureCommand = listener;',
  '    original(listener);',
  '  }});',
  '  const grants = new Map([["https://discord.com/*", false], ["https://www.instagram.com/*", false]]);',
  '  const contains = chrome.permissions.contains.bind(chrome.permissions);',
  '  Object.defineProperty(chrome.permissions, "contains", { value(request) {',
  '    const origin = request.origins?.length === 1 ? request.origins[0] : undefined;',
  '    return origin && grants.has(origin) ? Promise.resolve(grants.get(origin)) : contains(request);',
  '  }});',
  '  const removal = chrome.permissions.onRemoved;',
  '  const listen = removal.addListener.bind(removal);',
  '  const listeners = new Set();',
  '  Object.defineProperty(removal, "addListener", { value(listener) {',
  '    listeners.add(listener);',
  '    listen(listener);',
  '  }});',
  '  globalThis.setFixtureSiteGrant = (site, granted) => {',
  '    const origin = site === "instagram" ? "https://www.instagram.com/*" : "https://discord.com/*";',
  '    const revoked = grants.get(origin) && !granted;',
  '    grants.set(origin, granted);',
  '    if (revoked) for (const listener of listeners) listener({ origins: [origin] });',
  '  };',
  '})();',
].join('\n');

async function makePackage(target: string): Promise<string> {
  const source = resolve(extensionSourceRoot(), target);
  const destination = join(await mkdtemp(join(tmpdir(), 'cdu-ext-')), 'extension');
  const manifest = z
    .looseObject({ manifest_version: z.literal(3) })
    .parse(JSON.parse(await readFile(join(source, 'manifest.json'), 'utf8')));
  const background = await readFile(join(source, 'background.js'), 'utf8');
  await cp(source, destination, {
    recursive: true,
    force: false,
    errorOnExist: true,
    filter: (path) => !['manifest.json', 'background.js'].includes(basename(path)),
  });
  // Give only the synthetic receiver an unconditional grant. The source still needs activeTab.
  await writeFile(
    join(destination, 'manifest.json'),
    JSON.stringify({
      ...manifest,
      action: {},
      host_permissions: ['http://127.0.0.1/*'],
    }),
    { flag: 'wx' },
  );
  await writeFile(join(destination, 'background.js'), captureCommand + '\n' + background, {
    flag: 'wx',
  });
  return destination;
}

interface SettingsFixture {
  enabled?: boolean;
  discordEnabled?: boolean;
  instagramEnabled?: boolean;
  selectionTranslation?: boolean;
  experimentalContextEnabled?: boolean;
  contextMessageCount?: number;
  replySuggestionsEnabled?: boolean;
  replySuggestionMode?: 'choose-candidates' | 'direct-replace';
  emojiFinderEnabled?: boolean;
  disclosed?: boolean;
  target?: string | null;
  mode?: 'instant-replace' | 'preview-before-replace';
  locale?: 'en' | 'zh-CN';
}

async function openDriver(context: BrowserContext, packagePath: string, workerUrl: string) {
  const browser = context.browser();
  if (!browser) throw new Error('The packaged fixture requires a Chromium session.');
  const session = await browser.newBrowserCDPSession();
  const { id } = await session.send('Extensions.loadUnpacked', { path: packagePath });
  const matches = (worker: Worker) => worker.url() === 'chrome-extension://' + id + workerUrl;
  const worker =
    context.serviceWorkers().find(matches) ??
    (await context.waitForEvent('serviceworker', matches));
  return { id, session, worker };
}

export const test = base.extend<
  {
    packaged: {
      readonly context: BrowserContext;
      readonly source: string;
      readonly requests: Awaited<ReturnType<typeof openFixture>>['requests'];
      requestCount(): number;
      configure(settings?: SettingsFixture): Promise<void>;
      setDiscordGrant(granted: boolean): Promise<void>;
      setInstagramGrant(granted: boolean): Promise<void>;
      grant(page: Page): Promise<void>;
      command(name?: string): Promise<void>;
    };
  },
  { packagePath: string }
>({
  packagePath: [
    async ({ browserName }, use, info) => {
      if (browserName !== 'chromium') throw new Error('The packaged fixture requires Chromium.');
      await use(await makePackage(info.project.name));
    },
    { scope: 'worker' },
  ],
  packaged: async ({ packagePath }, use, testInfo) => {
    const fixture = await openFixture();
    const profile = await mkdtemp(join(tmpdir(), 'cdu-profile-'));
    const branded = process.env.CHATDRAFT_TEST_BRANDED === '1';
    const channel = branded
      ? testInfo.project.name === 'edge-mv3'
        ? 'msedge'
        : 'chrome'
      : 'chromium';
    const context = await chromium.launchPersistentContext(profile, {
      channel,
      ignoreDefaultArgs: ['--disable-extensions'],
      args: ['--enable-unsafe-extension-debugging'],
      viewport: { width: 800, height: 600 },
    });
    try {
      const { id, session, worker } = await openDriver(context, packagePath, '/background.js');
      const source = fixture.pageServer.origin.replace('127.0.0.1', 'localhost');
      const providerId = randomUUID();
      let revision = 0;
      await use({
        context,
        source,
        requests: fixture.requests,
        requestCount: fixture.requestCount,
        async configure({
          enabled = true,
          discordEnabled = false,
          instagramEnabled = false,
          selectionTranslation = false,
          experimentalContextEnabled = false,
          contextMessageCount = 10,
          replySuggestionsEnabled = false,
          replySuggestionMode = 'choose-candidates',
          emojiFinderEnabled = false,
          disclosed = true,
          target = 'ja',
          mode = 'instant-replace',
          locale = 'en',
        } = {}) {
          await worker.evaluate(
            ({
              revision,
              providerId,
              baseUrl,
              apiKey,
              enabled,
              discordEnabled,
              instagramEnabled,
              selectionTranslation,
              experimentalContextEnabled,
              contextMessageCount,
              replySuggestionsEnabled,
              replySuggestionMode,
              emojiFinderEnabled,
              disclosed,
              target,
              mode,
              locale,
            }) =>
              chrome.storage.local.set({
                'chatdraft.settings': {
                  schemaVersion: 12,
                  revision,
                  preferences: {
                    uiLocale: locale,
                    universalMode: enabled,
                    discordEnabled,
                    instagramEnabled,
                    telegramEnabled: false,
                    xEnabled: false,
                    redditEnabled: false,
                    tiktokEnabled: false,
                    facebookEnabled: false,
                    whatsappEnabled: false,
                    youtubeEnabled: false,
                    threadsEnabled: false,
                    selectionTranslation,
                    experimentalContextEnabled,
                    targetLanguage: target,
                    mode,
                    styleId: 'natural',
                    customStyles: [],
                    contextLimits: { messageCount: contextMessageCount, estimatedTokens: 2_000 },
                    replySuggestionsEnabled,
                    replySuggestionMode,
                    emojiFinderEnabled,
                  },
                  providers: [
                    {
                      id: providerId,
                      revision: 1,
                      name: 'Loopback fixture',
                      model: 'fixture',
                      baseUrl,
                      apiKey,
                    },
                  ],
                  defaultProviderId: providerId,
                  providerDisclosures: disclosed
                    ? { [providerId]: baseUrl + '/v1/chat/completions' }
                    : {},
                },
              }),
            {
              revision: ++revision,
              providerId,
              baseUrl: fixture.provider.origin,
              apiKey: fixture.key,
              enabled,
              discordEnabled,
              instagramEnabled,
              selectionTranslation,
              experimentalContextEnabled,
              contextMessageCount,
              replySuggestionsEnabled,
              replySuggestionMode,
              emojiFinderEnabled,
              disclosed,
              target,
              mode,
              locale,
            },
          );
        },
        async setDiscordGrant(granted) {
          await worker.evaluate((value) => setFixtureSiteGrant('discord', value), granted);
        },
        async setInstagramGrant(granted) {
          await worker.evaluate((value) => setFixtureSiteGrant('instagram', value), granted);
        },
        async grant(page) {
          await page.bringToFront();
          const { targetInfos } = await session.send('Target.getTargets', {
            filter: [{ type: 'tab' }, { exclude: true }],
          });
          const tab = targetInfos.find(({ url }) => url === page.url());
          if (!tab) throw new Error('Missing source document target.');
          await session.send('Extensions.triggerAction', { id, targetId: tab.targetId });
        },
        async command(name = 'translate-draft') {
          await worker.evaluate(async (command) => {
            const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!active?.id) throw new Error('Missing active fixture tab.');
            fixtureCommand(command, active);
          }, name);
        },
      });
    } finally {
      await context.close();
      await Promise.all([fixture.pageServer.close(), fixture.provider.close()]);
    }
  },
});
