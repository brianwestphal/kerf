import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

import type { start } from './fixtures/text-field-commit.js';

declare global {
  interface Window {
    commitFixture: ReturnType<typeof start>;
  }
}

const bundle = build({
  entryPoints: [resolve(import.meta.dirname, 'fixtures/text-field-commit.tsx')],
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

const state = (page: Page) => page.evaluate(() => window.commitFixture.state());

test('a commitDelay field renders the app once per typing pause (KF-FBNMEZ)', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Title' });
  await field.click();
  await page.keyboard.type('Buffered title', { delay: 20 });
  // Mid-burst: the field shows every key, the app has not rendered.
  await expect(field).toHaveValue('Buffered title');
  expect(await state(page)).toMatchObject({ draft: '', renders: 1 });
  await expect
    .poll(async () => (await state(page)).draft)
    .toBe('Buffered title');
  expect((await state(page)).renders).toBe(2);
  await expect(field).toBeFocused();
  await expect(page.locator('output')).toHaveText('Buffered title');
});

test('Enter, blur, and flush commit at once; Enter submits the committed text', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Title' });
  await field.click();
  await page.keyboard.type('Sent');
  await page.keyboard.press('Enter');
  expect(await state(page)).toMatchObject({
    draft: 'Sent',
    submitted: ['Sent'],
  });

  await page.keyboard.type(' later');
  await page.evaluate(() => window.commitFixture.flush());
  expect((await state(page)).draft).toBe('Sent later');

  await page.keyboard.type('!');
  await field.blur();
  expect((await state(page)).draft).toBe('Sent later!');
});

test('a pending TextField commit stays quiet during IME preedit (KF-BX02PW)', async ({
  page,
}, testInfo) => {
  for (const stylesheet of ['foundation', 'document', 'text-field'])
    await page.addStyleTag({
      path: resolve(import.meta.dirname, `../../dist/styles/${stylesheet}.css`),
    });
  await page.addStyleTag({ content: 'body { padding: 1rem; }' });
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  const field = page.getByRole('textbox', { name: 'Title' });
  await field.focus();
  await page.keyboard.type('n');
  await page.clock.runFor(70);
  await field.evaluate((control: HTMLInputElement) => {
    control.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true }),
    );
    control.value = 'ni';
    control.dispatchEvent(
      new InputEvent('input', { bubbles: true, isComposing: true }),
    );
  });
  await page.clock.runFor(300);
  expect(await state(page)).toMatchObject({ draft: '', renders: 1 });
  await expect(field).toHaveValue('ni');
  await expect(field).toBeFocused();
  await expect(page.locator('output')).toBeEmpty();

  if (testInfo.project.name === 'chromium') {
    for (const width of [1100, 760, 390]) {
      await page.setViewportSize({ width, height: 700 });
      await expect(field).toHaveValue('ni');
      await page.screenshot({
        animations: 'disabled',
        clip: { x: 0, y: 0, width, height: 115 },
        path: testInfo.outputPath(`kf-bx02pw-preedit-${width}.png`),
      });
    }
    await page.setViewportSize({ width: 1100, height: 700 });
  }

  await field.evaluate((control: HTMLInputElement) => {
    control.value = '你';
    control.dispatchEvent(
      new CompositionEvent('compositionend', { bubbles: true, data: '你' }),
    );
  });
  await page.clock.runFor(299);
  expect(await state(page)).toMatchObject({ draft: '', renders: 1 });
  await page.clock.runFor(1);
  expect(await state(page)).toMatchObject({ draft: '你', renders: 2 });
  await expect(page.locator('output')).toHaveText('你');
  await expect(field).toBeFocused();
  if (testInfo.project.name === 'chromium')
    await page.screenshot({
      animations: 'disabled',
      clip: { x: 0, y: 0, width: 1100, height: 125 },
      path: testInfo.outputPath('kf-bx02pw-committed-1100.png'),
    });
});

test('an app value reaches the field while unfocused, never under the caret', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Title' });
  await page.evaluate(() => window.commitFixture.set('From the app'));
  await expect(field).toHaveValue('From the app');

  await field.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' typed');
  await page.evaluate(() => window.commitFixture.set('Remote edit'));
  await expect(field).toHaveValue('From the app typed');
  await expect(field).toBeFocused();
  // The pause commits the person's text over the remote write.
  await expect
    .poll(async () => (await state(page)).draft)
    .toBe('From the app typed');

  await field.blur();
  await page.evaluate(() => window.commitFixture.set(''));
  await expect(field).toHaveValue('');
  await field.click();
  await page.keyboard.type('Refill');
  await field.blur();
  expect((await state(page)).draft).toBe('Refill');
  await page.evaluate(() => window.commitFixture.dispose());
});
