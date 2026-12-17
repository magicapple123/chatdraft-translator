import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { build } from 'vite';

const discordFolder = new URL('../fixtures/discord-channel/', import.meta.url);
const instagramFolder = new URL('../fixtures/instagram-dm/', import.meta.url);
export const discordChannelUrl = 'https://discord.com/channels/101/202';
export const instagramThreadUrl = 'https://www.instagram.com/direct/t/105000000000001/';

async function bundle(folder: URL, name: string): Promise<string> {
  const entry = fileURLToPath(new URL('fixture.ts', folder));
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry, name, formats: ['iife'] } },
  });
  const output = Array.isArray(built) ? built[0] : built;
  const chunk = output && 'output' in output && output.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing ' + name + ' bundle.');
  return chunk.code;
}

let discord: Promise<{ markup: string; script: string }> | undefined;
let instagram: Promise<{ markup: string; script: string }> | undefined;

export async function openDiscord(context: BrowserContext, seed?: string): Promise<Page> {
  discord ??= Promise.all([
    readFile(new URL('index.html', discordFolder), 'utf8'),
    bundle(discordFolder, 'DiscordChannelFixture'),
  ]).then(([markup, script]) => ({ markup, script }));
  const { markup, script } = await discord;
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.request().url() === discordChannelUrl && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(discordChannelUrl);
  await page.addScriptTag({ content: script });
  await page.locator('#composer').focus();
  if (seed !== undefined)
    await page.evaluate((text) => window.discordChannelFixture.seed(text), seed);
  return page;
}

export async function openInstagram(context: BrowserContext, seed?: string): Promise<Page> {
  instagram ??= Promise.all([
    readFile(new URL('index.html', instagramFolder), 'utf8'),
    bundle(instagramFolder, 'InstagramDmFixture'),
  ]).then(([markup, script]) => ({ markup, script }));
  const { markup, script } = await instagram;
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.request().url() === instagramThreadUrl && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(instagramThreadUrl);
  await page.addScriptTag({ content: script });
  await page.locator('#composer').focus();
  if (seed !== undefined) {
    await page.evaluate((text) => window.instagramDmFixture.seed(text), seed);
  }
  return page;
}

export function discordState(page: Page) {
  return page.evaluate(() => window.discordChannelFixture.state());
}

export function instagramState(page: Page) {
  return page.evaluate(() => window.instagramDmFixture.state());
}

export async function accessible(session: CDPSession, name: string) {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.find((node) => node.name?.value === name);
}

export async function status(session: CDPSession, name: string) {
  await expect
    .poll(async () => Boolean(await accessible(session, name)), { timeout: 10_000 })
    .toBe(true);
}

export async function accessibleText(session: CDPSession, name: string): Promise<boolean> {
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  return nodes.some((node) => (node.name?.value ?? '').includes(name));
}

export async function clickControl(page: Page, session: CDPSession, name: string) {
  const node = await accessible(session, name);
  if (!node?.backendDOMNodeId) throw new Error('Missing accessible control: ' + name);
  const { model } = await session.send('DOM.getBoxModel', { backendNodeId: node.backendDOMNodeId });
  const [left, top, , , right, bottom] = model.border;
  if (left === undefined || right === undefined || top === undefined || bottom === undefined) {
    throw new Error('Missing control bounds: ' + name);
  }
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
}

export async function focusControl(page: Page, session: CDPSession, name: string) {
  const node = await accessible(session, name);
  if (!node?.backendDOMNodeId || node.role?.value !== 'button') {
    throw new Error('Missing accessible button: ' + name);
  }
  const { object } = await session.send('DOM.resolveNode', {
    backendNodeId: node.backendDOMNodeId,
  });
  if (!object.objectId) throw new Error('Missing button object: ' + name);
  for (let press = 0; press < 14; press += 1) {
    await page.keyboard.press('Tab');
    const { result } = await session.send('Runtime.callFunctionOn', {
      objectId: object.objectId,
      functionDeclaration: 'function () { return this.getRootNode().activeElement === this; }',
      returnByValue: true,
    });
    if (result.value === true) return;
  }
  throw new Error('Keyboard could not reach control: ' + name);
}
