import { expect } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';
import {
  accessibleText,
  clickControl,
  discordState,
  openDiscord,
  status,
} from './reply-suggestion-helpers';

const asked = 'How should I reply to this?';
const valid = JSON.stringify({ suggestions: ['One reply.', 'Two reply.', 'Three reply.'] });

test('refuses without provider egress when reply suggestions or conversation context are off', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: false,
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const first = await openDiscord(packaged.context, asked);
  const firstSession = await packaged.context.newCDPSession(first);
  await packaged.grant(first);
  await packaged.command('suggest-reply');
  await status(firstSession, 'Turn on Reply suggestions in experimental settings first.');
  expect(packaged.requestCount()).toBe(0);
  expect(await discordState(first)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });

  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: false,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const second = await openDiscord(packaged.context, asked);
  const secondSession = await packaged.context.newCDPSession(second);
  await packaged.grant(second);
  await packaged.command('suggest-reply');
  await status(
    secondSession,
    'Reply suggestions need conversation context on with an enabled, authorized supported site.',
  );
  expect(packaged.requestCount()).toBe(0);
  expect(await discordState(second)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
});

test('fails with NO_CONTEXT before provider egress when the conversation has no messages', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, asked);
  await page.evaluate(() => {
    const transcript = document.querySelector('#transcript');
    if (transcript) {
      transcript.innerHTML =
        '<li id="chat-messages-202-12"><div id="message-content-12"></div></li>';
    }
  });
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('suggest-reply');
  await status(
    session,
    'No chat messages were available to reference. Try again in a conversation with messages.',
  );
  expect(packaged.requestCount()).toBe(0);
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
});

test('rejects malformed candidate replies, preserves the request and allows a retry', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, asked);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  const malformed = [
    '{"suggestions":["Only one","Only two"]}',
    '{"suggestions":["Same","Same","Different"]}',
    'not json at all',
  ];
  for (const [index, payload] of malformed.entries()) {
    await page.locator('#composer').focus();
    await packaged.command('suggest-reply');
    await expect.poll(() => packaged.requests.length).toBe(index + 1);
    const request = packaged.requests[index];
    if (!request) throw new Error('Missing malformed-response request.');
    expect(request.kind).toBe('suggestion');
    request.finish(payload);
    await status(session, 'Could not generate a reply suggestion. Try again.');
    expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
    expect(await accessibleText(session, 'Choose a reply suggestion')).toBe(false);
  }

  await page.locator('#composer').focus();
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(4);
  packaged.requests[3]?.finish(valid);
  await status(session, 'Choose a reply suggestion');
  await clickControl(page, session, 'Cancel');
  await status(session, 'Reply suggestion cancelled.');
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
});

test('aborts an in-flight reply suggestion when cancelled and leaves the request intact', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, asked);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing cancellable suggestion request.');
  await status(session, 'Writing reply suggestions…');
  await clickControl(page, session, 'Cancel');
  await status(session, 'Reply suggestion cancelled.');
  await expect.poll(() => request.aborted).toBe(true);
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
  expect(packaged.requestCount()).toBe(1);
});

test('does not trigger reply suggestions in Universal Mode or on ordinary pages', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: true,
    discordEnabled: false,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    target: 'ja',
  });
  const plain = await packaged.context.newPage();
  await plain.goto(packaged.source);
  await plain.locator('#first').focus();
  await packaged.grant(plain);
  await packaged.command('suggest-reply');
  await plain.waitForTimeout(400);
  const plainSession = await packaged.context.newCDPSession(plain);
  expect(packaged.requestCount()).toBe(0);
  expect(await plain.locator('#first').inputValue()).toBe('Draft A 🙂');
  expect(await accessibleText(plainSession, 'Writing reply suggestions…')).toBe(false);

  const page = await openDiscord(packaged.context, asked);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('suggest-reply');
  await page.waitForTimeout(400);
  expect(packaged.requestCount()).toBe(0);
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
  expect(await accessibleText(session, 'Writing reply suggestions…')).toBe(false);
  expect(await accessibleText(session, 'Turn on Reply suggestions')).toBe(false);
});
