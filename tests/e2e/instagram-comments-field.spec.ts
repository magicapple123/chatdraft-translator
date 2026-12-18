import { expect, type Page } from '@playwright/test';

import { test } from '../fixtures/translation-runtime/packaged';

const postUrl = 'https://www.instagram.com/p/DhFDvqGJPyw/';
const reelUrl = 'https://www.instagram.com/reels/DbYC2tmt2YP/';
const comment = 'Nice shot today';
const translated = '今日の写真いいですね';

const textareaPage = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>Instagram textarea comment</title></head><body>
<main>
  <aside id="post-media">A photo of the coast.</aside>
  <section id="comment-drawer">
    <ul role="list"><li><div>marina</div><p>Such a nice shot.</p></li></ul>
    <form id="comment-form">
      <textarea aria-label="添加评论..." placeholder="添加评论..."></textarea>
      <button type="submit">发布</button>
    </form>
  </section>
</main>
<script>
  window.commentEvents = { input: 0, submit: 0 };
  const field = document.querySelector('textarea');
  field.addEventListener('input', () => { window.commentEvents.input += 1; });
  document.querySelector('#comment-form').addEventListener('submit', (event) => {
    event.preventDefault();
    window.commentEvents.submit += 1;
  });
</script>
</body></html>`;

const inputPage = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>Instagram Reels input comment</title></head><body>
<main>
  <section id="reels-comment-dialog" role="dialog" aria-label="评论">
    <div>reel author</div>
    <form id="reel-comment-form">
      <input placeholder="添加评论..." />
      <button type="submit">发布</button>
    </form>
  </section>
</main>
<script>
  window.commentEvents = { input: 0, submit: 0 };
  const field = document.querySelector('input');
  field.addEventListener('input', () => { window.commentEvents.input += 1; });
  document.querySelector('#reel-comment-form').addEventListener('submit', (event) => {
    event.preventDefault();
    window.commentEvents.submit += 1;
  });
</script>
</body></html>`;

async function openField(page: Page, url: string, markup: string, selector: string): Promise<void> {
  await page.route('**/*', (route) =>
    route.request().url() === url && route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: markup })
      : route.abort(),
  );
  await page.goto(url);
  await page.locator(selector).fill(comment);
  await page.locator(selector).focus();
}

test('translates a live-shaped textarea comment field with omitted context and Undo', async ({
  packaged,
}) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    experimentalContextEnabled: true,
    contextMessageCount: 5,
  });
  await packaged.setInstagramGrant(true);
  const page = await packaged.context.newPage();
  await openField(page, postUrl, textareaPage, 'textarea');
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing textarea comment request.');
  expect(request.authorized).toBe(true);
  expect(request.draft).toBe(comment);
  expect(request.context).toEqual([]);

  request.finish(translated);
  await expect.poll(() => page.locator('textarea').inputValue()).toBe(translated);
  expect(
    await page.evaluate(
      () => (window as Window & { commentEvents?: { submit: number } }).commentEvents,
    ),
  ).toMatchObject({ submit: 0 });

  await packaged.command('undo-translation');
  await expect.poll(() => page.locator('textarea').inputValue()).toBe(comment);
  expect(
    await page.evaluate(
      () => (window as Window & { commentEvents?: { submit: number } }).commentEvents,
    ),
  ).toMatchObject({ submit: 0 });
});

test('translates a live-shaped Reels comment input and keeps it unsent', async ({ packaged }) => {
  await packaged.configure({
    enabled: false,
    instagramEnabled: true,
    experimentalContextEnabled: true,
  });
  await packaged.setInstagramGrant(true);
  const page = await packaged.context.newPage();
  await openField(page, reelUrl, inputPage, 'input');
  await packaged.grant(page);

  await packaged.command();
  await expect.poll(() => packaged.requests.length).toBe(1);
  const request = packaged.requests[0];
  if (!request) throw new Error('Missing Reels comment request.');
  expect(request.draft).toBe(comment);
  expect(request.context).toEqual([]);

  request.finish(translated);
  await expect.poll(() => page.locator('input').inputValue()).toBe(translated);
  expect(
    await page.evaluate(
      () => (window as Window & { commentEvents?: { submit: number } }).commentEvents,
    ),
  ).toMatchObject({ submit: 0 });

  await packaged.command('undo-translation');
  await expect.poll(() => page.locator('input').inputValue()).toBe(comment);
});
