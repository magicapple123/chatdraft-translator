import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { chromium, test as base, type BrowserContext, type Worker } from '@playwright/test';
import { z } from 'zod';

import { extensionSourceRoot } from '../fixtures/extension-source';

export interface ExtensionSession {
  origin: string;
  context: BrowserContext;
  restart(): Promise<BrowserContext>;
}

export const test = base.extend<{
  extension: ExtensionSession;
  loopbackExtension: ExtensionSession;
}>({
  extension: async ({ launchOptions }, use, testInfo) => {
    const extensionPath = resolve(extensionSourceRoot(), testInfo.project.name);
    const profilePath = testInfo.outputPath('profile');
    const session = await openExtensionSession(
      extensionPath,
      profilePath,
      launchOptions,
      testInfo.project.name,
    );
    try {
      await use(session.extension);
    } finally {
      await session.close();
    }
  },
  loopbackExtension: async ({ launchOptions }, use, testInfo) => {
    const sourcePath = resolve(extensionSourceRoot(), testInfo.project.name);
    const extensionPath = await makeLoopbackTestPackage(sourcePath);
    const profilePath = testInfo.outputPath('loopback-profile');
    const session = await openExtensionSession(
      extensionPath,
      profilePath,
      launchOptions,
      testInfo.project.name,
    );
    try {
      await use(session.extension);
    } finally {
      await session.close();
    }
  },
});

async function makeLoopbackTestPackage(sourcePath: string): Promise<string> {
  const packageRoot = await mkdtemp(join(tmpdir(), 'cdu-loopback-'));
  const packagePath = join(packageRoot, 'extension');
  const manifest = z
    .looseObject({
      manifest_version: z.literal(3),
      host_permissions: z.array(z.string()).optional(),
    })
    .parse(JSON.parse(await readFile(join(sourcePath, 'manifest.json'), 'utf8')));
  await cp(sourcePath, packagePath, {
    recursive: true,
    force: false,
    errorOnExist: true,
  });
  const backgroundPath = join(packagePath, 'background.js');
  const background = await readFile(backgroundPath, 'utf8');
  await writeFile(
    join(packagePath, 'manifest.json'),
    JSON.stringify({
      ...manifest,
      host_permissions: [...new Set([...(manifest.host_permissions ?? []), 'http://127.0.0.1/*'])],
    }),
    { flag: 'w' },
  );
  const captureCommand = [
    '(() => {',
    '  const event = chrome.commands.onCommand;',
    '  const original = event.addListener.bind(event);',
    '  Object.defineProperty(event, "addListener", { value(listener) {',
    '    globalThis.fixtureCommand = (name, tab) => {',
    '      listener(name, tab);',
    '    };',
    '    original(listener);',
    '  }});',
    '})();',
  ].join('\n');
  await writeFile(backgroundPath, captureCommand + '\n' + background, { flag: 'w' });
  return packagePath;
}

async function openExtensionSession(
  extensionPath: string,
  profilePath: string,
  launchOptions: Record<string, unknown>,
  projectName: string,
) {
  const branded = process.env.CHATDRAFT_TEST_BRANDED === '1';
  const channel = branded ? (projectName === 'edge-mv3' ? 'msedge' : 'chrome') : 'chromium';
  const launch = () =>
    chromium.launchPersistentContext(profilePath, {
      ...launchOptions,
      channel,
      ...(branded
        ? {
            ignoreDefaultArgs: ['--disable-extensions'],
            args: ['--enable-unsafe-extension-debugging'],
          }
        : {
            args: [
              `--disable-extensions-except=${extensionPath}`,
              `--load-extension=${extensionPath}`,
            ],
          }),
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      viewport: { width: 480, height: 600 },
    });
  let context = await launch();
  let loadedId: string | undefined;
  if (branded) {
    const browser = context.browser();
    if (!browser) throw new Error('The branded fixture requires a Chromium session.');
    const cdp = await browser.newBrowserCDPSession();
    try {
      ({ id: loadedId } = await cdp.send('Extensions.loadUnpacked', { path: extensionPath }));
    } finally {
      await cdp.detach();
    }
  }
  const matchesWorker = (worker: Worker) =>
    isExtensionWorker(worker) &&
    (loadedId === undefined || worker.url().startsWith(`chrome-extension://${loadedId}/`));
  const waitForWorker = async () =>
    context.serviceWorkers().find(matchesWorker) ??
    (await context.waitForEvent('serviceworker', matchesWorker));
  const worker = await waitForWorker();
  const { protocol, host } = new URL(worker.url());
  const extension: ExtensionSession = {
    origin: `${protocol}//${host}`,
    context,
    async restart() {
      await context.close();
      context = await launch();
      if (branded) {
        const browser = context.browser();
        if (!browser) throw new Error('The branded fixture requires a Chromium session.');
        const cdp = await browser.newBrowserCDPSession();
        try {
          const installed = await cdp.send('Extensions.loadUnpacked', { path: extensionPath });
          if (loadedId !== undefined && installed.id !== loadedId) {
            throw new Error('The restarted branded extension changed identity.');
          }
        } finally {
          await cdp.detach();
        }
        await waitForWorker();
      }
      extension.context = context;
      return context;
    },
  };
  return { extension, close: () => context.close() };
}

function isExtensionWorker(worker: Worker): boolean {
  const { protocol, pathname } = new URL(worker.url());
  return protocol === 'chrome-extension:' && pathname === '/background.js';
}
