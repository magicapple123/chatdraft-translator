import { expect } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';
import {
  accessibleText,
  clickControl,
  discordState,
  instagramState,
  openDiscord,
  openInstagram,
  status,
} from './reply-suggestion-helpers';

const asked = 'How should I reply to this?';
const suggestions = [
  'Sure, Friday works.',
  'Let us meet on Friday.',
  'Friday sounds good to me.',
] as const;
const chosen = JSON.stringify({ suggestions });

test('shows three Discord reply suggestions and replaces the request only after a pick', async ({
  packaged,
}, info) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    replySuggestionMode: 'choose-candidates',
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, asked);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('suggest-reply');

  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing suggestion request.');
  expect(request.kind).toBe('suggestion');
  expect(request.authorized).toBe(true);
  expect(request.suggestion).toEqual({ request: asked, previousSuggestion: null });
  expect(request.context).toHaveLength(2);
  expect(JSON.stringify(request.context)).toContain('Newest message');
  expect(JSON.stringify(request.context)).not.toContain('First message');
  expect(request.system).toContain('Output language: ja.');
  expect(request.system).toContain('Style — Natural:');
  expect(request.system).toContain('natural and neutral');
  expect(request.system).toContain('{"suggestions":["...","...","..."]}');
  await status(session, 'Writing reply suggestions…');
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });

  request.finish(chosen);
  await status(session, 'Choose a reply suggestion');
  for (const candidate of suggestions) await status(session, candidate);
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
  await page.screenshot({ path: info.outputPath('discord-reply-choices.png'), caret: 'initial' });

  await clickControl(page, session, suggestions[1]);
  await status(session, 'Reply suggestion inserted.');
  await expect.poll(async () => (await discordState(page)).host).toBe(suggestions[1]);
  expect(await discordState(page)).toMatchObject({ beforeinput: 1, submit: 0 });
  expect(await accessibleText(session, 'Chat context referenced')).toBe(false);

  await clickControl(page, session, 'Undo');
  await status(session, 'Original draft restored.');
  await expect.poll(async () => (await discordState(page)).host).toBe(asked);
  expect(await discordState(page)).toMatchObject({ beforeinput: 2, submit: 0 });

  await page.locator('#composer').focus();
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(2);
  packaged.requests[1]?.finish(chosen);
  await status(session, 'Choose a reply suggestion');
  await page.locator('#composer').focus();
  await page.keyboard.press('Escape');
  await status(session, 'Reply suggestion cancelled.');
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 2, submit: 0 });
});

test('uses the whole composer request and ignores an active text selection', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    selectionTranslation: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    replySuggestionMode: 'choose-candidates',
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, asked);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await page.evaluate(() => {
    const editor = document.getElementById('composer');
    const text = editor?.querySelector('[data-slate-string="true"]')?.firstChild;
    if (!(editor instanceof HTMLElement) || !(text instanceof Text)) {
      throw new Error('Missing Discord leaf text.');
    }
    editor.focus();
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 3);
    const selection = window.getSelection();
    if (!selection) throw new Error('Missing selection.');
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing selection suggestion request.');
  expect(request.kind).toBe('suggestion');
  expect(request.suggestion).toEqual({ request: asked, previousSuggestion: null });
  request.finish(JSON.stringify({ suggestions: ['One.', 'Two.', 'Three.'] }));
  await status(session, 'Choose a reply suggestion');
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
  await clickControl(page, session, 'Cancel');
  await status(session, 'Reply suggestion cancelled.');
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
});

test('keeps the request when a candidate panel is dismissed with Cancel', async ({ packaged }) => {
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
  packaged.requests[0]?.finish(chosen);
  await status(session, 'Choose a reply suggestion');
  await clickControl(page, session, 'Cancel');
  await status(session, 'Reply suggestion cancelled.');
  expect(await discordState(page)).toMatchObject({ host: asked, beforeinput: 0, submit: 0 });
});

test('replaces directly, rephrases with previousSuggestion, invalidates on edit and undoes', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    discordEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 2,
    replySuggestionsEnabled: true,
    replySuggestionMode: 'direct-replace',
    target: 'ja',
  });
  await packaged.setDiscordGrant(true);
  const page = await openDiscord(packaged.context, asked);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(1);
  const first = packaged.requests[0];
  if (!first) throw new Error('Missing direct suggestion request.');
  expect(first.kind).toBe('suggestion');
  expect(first.suggestion).toEqual({ request: asked, previousSuggestion: null });
  first.finish('Sure, Friday works.');
  await status(session, 'Reply suggestion inserted.');
  await expect.poll(async () => (await discordState(page)).host).toBe('Sure, Friday works.');
  expect(await discordState(page)).toMatchObject({ beforeinput: 1, submit: 0 });

  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(2);
  const second = packaged.requests[1];
  if (!second) throw new Error('Missing rephrase request.');
  expect(second.kind).toBe('suggestion');
  expect(second.suggestion).toEqual({
    request: asked,
    previousSuggestion: 'Sure, Friday works.',
  });
  expect(second.system).toContain('previousSuggestion is provided');
  expect(second.system).toContain('clearly different wording');
  second.finish('Friday works for me.');
  await expect.poll(async () => (await discordState(page)).host).toBe('Friday works for me.');
  expect(await discordState(page)).toMatchObject({ beforeinput: 2, submit: 0 });

  await packaged.command('undo-translation');
  await status(session, 'Original draft restored.');
  await expect.poll(async () => (await discordState(page)).host).toBe('Sure, Friday works.');

  await page.locator('#composer').focus();
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  await expect.poll(async () => (await discordState(page)).host).toBe('Sure, Friday works.!');
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(3);
  const third = packaged.requests[2];
  if (!third) throw new Error('Missing edited suggestion request.');
  expect(third.kind).toBe('suggestion');
  expect(third.suggestion).toEqual({
    request: 'Sure, Friday works.!',
    previousSuggestion: null,
  });
  third.finish('Sounds good!');
  await expect.poll(async () => (await discordState(page)).host).toBe('Sounds good!');
  await packaged.command('undo-translation');
  await expect.poll(async () => (await discordState(page)).host).toBe('Sure, Friday works.!');
  expect(await discordState(page)).toMatchObject({ submit: 0 });
});

test('suggests from Instagram DM context and never sends the message', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 3,
    replySuggestionsEnabled: true,
    target: 'ja',
  });
  await packaged.setInstagramGrant(true);
  const ask = '我该如何回复？';
  const page = await openInstagram(packaged.context, ask);
  const session = await packaged.context.newCDPSession(page);
  await packaged.grant(page);
  await packaged.command('suggest-reply');
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Instagram suggestion request.');
  expect(request.kind).toBe('suggestion');
  expect(request.suggestion).toEqual({ request: ask, previousSuggestion: null });
  expect(request.context).toHaveLength(3);
  expect(request.context).toEqual(
    expect.arrayContaining([expect.objectContaining({ text: 'Newest visible message' })]),
  );
  expect(JSON.stringify(request.context)).not.toContain('Hidden context sentinel');
  expect(request.system).toContain('Output language: ja.');
  const japanese = ['いいですね。', '金曜日で大丈夫です。', 'ぜひそうしましょう。'] as const;
  request.finish(JSON.stringify({ suggestions: japanese }));
  await status(session, 'Choose a reply suggestion');
  for (const candidate of japanese) await status(session, candidate);
  expect(await instagramState(page)).toMatchObject({ host: ask, beforeinput: 0, sendClicks: 0 });
  await clickControl(page, session, japanese[2]);
  await status(session, 'Reply suggestion inserted.');
  await expect.poll(async () => (await instagramState(page)).host).toBe(japanese[2]);
  expect(await instagramState(page)).toMatchObject({
    host: japanese[2],
    visible: japanese[2],
    beforeinput: 1,
    sendClicks: 0,
    enter: 0,
    submit: 0,
    untrustedInput: 0,
  });
  await clickControl(page, session, 'Undo');
  await status(session, 'Original draft restored.');
  await expect.poll(async () => (await instagramState(page)).host).toBe(ask);
  expect(await instagramState(page)).toMatchObject({
    host: ask,
    visible: ask,
    sendClicks: 0,
    enter: 0,
    submit: 0,
  });
});
