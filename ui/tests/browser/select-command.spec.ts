import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

// KF-M7XSVT: a single Select can list application commands (such as "New
// milestone…") below its choices. A command is not a value: activating it
// closes the popup, leaves the controlled value, the form value, and
// input/change untouched, and hands focus to the trigger so the dialog the
// application opens takes it and returns it there.

const fixtureBundle = build({
  entryPoints: [resolve(import.meta.dirname, 'fixtures/select-command.tsx')],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  jsx: 'automatic',
  jsxImportSource: 'kerfjs',
  write: false,
});

async function mountFixture(page: Page) {
  const result = await fixtureBundle;
  const javascript = result.outputFiles.find((file) =>
    file.path.endsWith('.js'),
  )!;
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'))!;
  await page.setViewportSize({ width: 800, height: 600 });
  await page.setContent(
    '<!doctype html><html><body style="margin:0"></body></html>',
  );
  await page.addStyleTag({
    content: css.text.replace(
      /remify\(([\d.]+)px\)/g,
      (_, pixels: string) => `${String(Number(pixels) / 16)}rem`,
    ),
  });
  await page.addScriptTag({ content: javascript.text });
  await expect(page.locator('html')).toHaveAttribute('data-registered', 'true');
}

const trigger = (page: Page) =>
  page.getByRole('combobox', { name: /^Milestone/ });
const command = (page: Page) =>
  page.getByRole('button', { name: 'New milestone…' });
const log = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { selectCommandLog: string[] }).selectCommandLog.join(
      ' ',
    ),
  );
const formValue = (page: Page) =>
  page.evaluate(() =>
    new FormData(
      document.querySelector<HTMLFormElement>('[data-command-form]')!,
    ).get('milestone'),
  );
const dialogInput = (page: Page) => page.locator('[data-prompt-input]');

test('a command is not an option and the popup lists it below the choices', async ({
  page,
}) => {
  await mountFixture(page);
  await trigger(page).click();
  await expect(page.getByRole('option')).toHaveCount(2);
  await expect(command(page)).toBeVisible();
  await expect(
    page.getByRole('listbox').getByRole('button', { name: 'New milestone…' }),
  ).toHaveCount(0);
  const [listbox, row] = await Promise.all([
    page.getByRole('listbox').boundingBox(),
    command(page).boundingBox(),
  ]);
  expect(row!.y).toBeGreaterThanOrEqual(listbox!.y + listbox!.height);
});

test('a pointer command opens the dialog; cancelling keeps the value and returns focus', async ({
  page,
}) => {
  await mountFixture(page);
  await trigger(page).click();
  await command(page).click();
  await expect(page.locator('.kui-select__popup')).toBeHidden();
  await expect(dialogInput(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogInput(page)).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
  expect(await log(page)).toBe('command:new-milestone dialog:cancel');
  await expect(trigger(page)).toHaveText(/Milestone one/);
  expect(await formValue(page)).toBe('m-1');

  // An ordinary choice still works afterwards.
  await trigger(page).click();
  await page.getByRole('option', { name: 'Milestone two' }).click();
  await expect(trigger(page)).toHaveText(/Milestone two/);
  expect(await formValue(page)).toBe('m-2');
  expect(await log(page)).toBe(
    'command:new-milestone dialog:cancel input change:m-2',
  );
});

test('a keyboard command creates and selects only after a save', async ({
  page,
}) => {
  await mountFixture(page);
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('option', { name: 'Milestone one' }),
  ).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(command(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialogInput(page)).toBeFocused();
  // Nothing changed while the dialog is open.
  expect(await formValue(page)).toBe('m-1');
  await page.keyboard.type('Launch');
  await page.keyboard.press('Enter');
  await expect(dialogInput(page)).toHaveCount(0);
  await expect(trigger(page)).toHaveText(/Launch/);
  expect(await formValue(page)).toBe('m-3');
  await expect(trigger(page)).toBeFocused();
  expect(await log(page)).toBe('command:new-milestone dialog:Launch');

  // Space activates a command too; End reaches it from the open popup.
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name: 'Launch' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(command(page)).toBeFocused();
  await page.keyboard.press(' ');
  await expect(dialogInput(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger(page)).toBeFocused();
  expect(await formValue(page)).toBe('m-3');
});
