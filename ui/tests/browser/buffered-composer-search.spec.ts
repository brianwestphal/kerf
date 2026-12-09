import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

import type { start } from './fixtures/buffered-composer-search.js';

declare global {
  interface Window {
    bufferedFixture: ReturnType<typeof start>;
  }
}

const bundle = build({
  entryPoints: [
    resolve(import.meta.dirname, 'fixtures/buffered-composer-search.tsx'),
  ],
  bundle: true,
  platform: 'browser',
  write: false,
  outdir: 'out',
});

test.beforeEach(async ({ page }) => {
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({
    content: (await bundle).outputFiles.find((f) => f.path.endsWith('.js'))!
      .text,
  });
});

const state = (page: Page) =>
  page.evaluate(() => window.bufferedFixture.state());

test('a commitDelay composer enables Send on the first key and renders once per pause (KF-AQ4Z5K)', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Message' });
  const send = page.getByRole('button', { name: 'Send' });
  await expect(send).toBeDisabled();
  await field.click();
  await page.keyboard.type('H');
  // Empty to non-empty commits at once, so Send enables with the first key.
  expect(await state(page)).toMatchObject({ draft: 'H', renders: 2 });
  await expect(send).toBeEnabled();
  await page.keyboard.type('ello there', { delay: 20 });
  await expect(field).toHaveValue('Hello there');
  expect((await state(page)).draft).toBe('H');
  await expect.poll(async () => (await state(page)).draft).toBe('Hello there');
  expect((await state(page)).renders).toBe(3);
  await expect(field).toBeFocused();
});

test('Enter-to-send and a Send click send the latest text, then the field refills', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Message' });
  const send = page.getByRole('button', { name: 'Send' });
  await field.click();
  await page.keyboard.type('First message');
  await page.keyboard.press('Enter');
  expect((await state(page)).sent).toEqual(['First message']);
  await expect(field).toHaveValue('');
  await expect(send).toBeDisabled();

  await field.click();
  await page.keyboard.type('Second');
  await send.click();
  expect((await state(page)).sent).toEqual(['First message', 'Second']);

  await field.click();
  await page.keyboard.type('Draft');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('more');
  await page.evaluate(() => window.bufferedFixture.flush());
  expect((await state(page)).draft).toBe('Draft\nmore');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Backspace');
  // Non-empty to empty commits at once, so Send disables at once.
  expect((await state(page)).draft).toBe('');
  await expect(send).toBeDisabled();
});

test('a SearchField editDelay reports once per pause and before Enter submits', async ({
  page,
}) => {
  const editor = page.getByRole('searchbox', { name: 'Filter' });
  await editor.click();
  await page.keyboard.type('status', { delay: 20 });
  expect(await state(page)).toMatchObject({ edits: 0, query: '' });
  await expect.poll(async () => (await state(page)).query).toBe('status');
  expect((await state(page)).edits).toBe(1);
  await expect(editor).toBeFocused();

  await page.keyboard.type(' open');
  await page.keyboard.press('Enter');
  expect(await state(page)).toMatchObject({
    query: 'status open',
    edits: 2,
    submitted: ['status open'],
  });

  await page.keyboard.type('!');
  await editor.blur();
  expect(await state(page)).toMatchObject({ query: 'status open!', edits: 3 });
  await page.evaluate(() => window.bufferedFixture.dispose());
});
