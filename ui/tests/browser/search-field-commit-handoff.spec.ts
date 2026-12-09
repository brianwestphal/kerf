import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

const fixtureBundle = build({
  entryPoints: [
    resolve(import.meta.dirname, 'fixtures/search-field-commit-consumer.tsx'),
  ],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  write: false,
});

const css = ['foundation', 'search-field']
  .map((name) =>
    readFileSync(
      resolve(import.meta.dirname, `../../dist/styles/${name}.css`),
      'utf8',
    ),
  )
  .join('\n');

async function mountFixture(page: Page) {
  const result = await fixtureBundle;
  const javascript = result.outputFiles.find((file) =>
    file.path.endsWith('.js'),
  )!;
  await page.setContent(
    '<body style="margin:16px"><main style="max-width:620px"><input aria-label="Before Search" style="position:absolute;top:-100px"><div data-app></div><input aria-label="After Search" readonly style="position:absolute;top:-100px"><div data-managed-app style="margin-top:16px"></div></main></body>',
  );
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: javascript.text });
}

const state = (page: Page) =>
  page.evaluate(() =>
    (
      globalThis as unknown as {
        commitState(): { tokens: string[]; query: string };
      }
    ).commitState(),
  );

test('managed plain text updates Clear and placeholder without rendering the host', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({
    width: testInfo.project.name === 'chromium' ? 390 : 1100,
    height: 500,
  });
  await mountFixture(page);
  const host = page.locator('[data-managed-app]');
  const field = host.locator('[data-search-field-id="managed"]');
  const editor = field.getByRole('searchbox', { name: 'Managed' });
  const clear = field.getByRole('button', { name: 'Clear Search' });
  const collapsed = host.locator('[data-search-field-id="collapsed"]');

  await expect(
    collapsed.getByRole('button', { name: 'Collapsed' }),
  ).toBeVisible();
  expect(
    await collapsed.evaluate(
      (element) => window.getComputedStyle(element, '::before').content,
    ),
  ).toBe('none');
  await expect(field).toHaveAttribute('data-placeholder-visible', 'true');
  await expect(clear).toBeHidden();
  await editor.pressSequentially('h');
  await expect(field).toHaveAttribute('data-placeholder-visible', 'false');
  await expect(clear).toBeVisible();
  await expect(host).toHaveAttribute('data-renders', '1');
  if (testInfo.project.name === 'chromium')
    await host.screenshot({
      path: testInfo.outputPath('managed-search-first-key.png'),
    });

  await editor.press('Backspace');
  await expect(field).toHaveAttribute('data-placeholder-visible', 'true');
  await expect(clear).toBeHidden();
  await expect(editor).toBeFocused();
  await expect(host).toHaveAttribute('data-renders', '1');
  if (testInfo.project.name === 'chromium')
    await host.screenshot({
      path: testInfo.outputPath('managed-search-empty.png'),
    });
  const trigger = collapsed.getByRole('button', { name: 'Collapsed' });
  const collapsedEditor = collapsed.getByRole('searchbox', {
    name: 'Collapsed',
  });
  await trigger.click();
  await expect(collapsedEditor).toBeFocused();
  await expect(trigger).toBeHidden();
  await collapsedEditor.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(collapsedEditor).toBeHidden();
});

test('an expanded editor stops editing while disabled and keeps its live query', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 600 });
  await mountFixture(page);
  const editor = page.getByRole('searchbox', { name: 'Search' });
  const edit = editor.getByRole('button', { name: 'Edit site:north' });
  const remove = editor.getByRole('button', { name: 'Remove site:north' });
  const clear = page.getByRole('button', { name: 'Clear Search' });
  const before = page.getByRole('textbox', { name: 'Before Search' });
  const after = page.getByRole('textbox', { name: 'After Search' });
  const setDisabled = (disabled: boolean) =>
    page.evaluate((value) => {
      (
        globalThis as unknown as { setSearchDisabled(value: boolean): void }
      ).setSearchDisabled(value);
    }, disabled);
  await editor.pressSequentially('site:north pump');
  await expect(editor).toBeFocused();
  await expect
    .poll(() => state(page))
    .toEqual({
      tokens: ['site:north'],
      query: 'pump',
    });
  const original = (await editor.elementHandle())!;

  await setDisabled(true);
  await expect(editor).toHaveAttribute('contenteditable', 'false');
  await expect(editor).toHaveAttribute('aria-disabled', 'true');
  await expect(editor).not.toBeFocused();
  for (const button of [edit, remove, clear])
    await expect(button).toHaveJSProperty('disabled', true);
  await before.focus();
  await page.keyboard.press('Tab');
  await expect(after).toBeFocused();
  await page.keyboard.type('ignored');
  await expect(editor).toContainText('pump');
  expect(await state(page)).toEqual({ tokens: ['site:north'], query: 'pump' });

  if (testInfo.project.name === 'chromium') {
    for (const width of [1100, 760, 390]) {
      await page.setViewportSize({ width, height: 500 });
      await page.screenshot({
        path: testInfo.outputPath(`KF-2E7BPX-expanded-disabled-${width}.png`),
        clip: { x: 0, y: 0, width: Math.min(width, 650), height: 80 },
        animations: 'disabled',
      });
    }
  }

  await setDisabled(false);
  await expect(editor).toHaveAttribute('contenteditable', 'true');
  await expect(editor).not.toHaveAttribute('aria-disabled');
  await expect(after).toBeFocused();
  for (const button of [edit, remove, clear])
    await expect(button).toHaveJSProperty('disabled', false);
  expect(await editor.evaluate((node, saved) => node === saved, original)).toBe(
    true,
  );
  await before.focus();
  await page.keyboard.press('Tab');
  await expect(editor).toBeFocused();
  await editor.evaluate((node) => {
    node.ownerDocument.getSelection()!.collapse(node, node.childNodes.length);
  });
  await page.keyboard.type('s');
  await expect
    .poll(() => state(page))
    .toEqual({
      tokens: ['site:north'],
      query: 'pumps',
    });
  if (testInfo.project.name === 'chromium') {
    await page.screenshot({
      path: testInfo.outputPath('KF-2E7BPX-expanded-reenabled-390.png'),
      clip: { x: 0, y: 0, width: 390, height: 80 },
      animations: 'disabled',
    });
  }
});

// When onEdit commits typed grammar to a chip, the controlled render replaces
// the focused editor. Keys typed before the app refocuses used to be lost
// ("site:north site:annex" became `[site:north] ite:annex`).
test('typing at full speed across app-committed chips keeps every key and the caret', async ({
  page,
}) => {
  await mountFixture(page);
  const editor = page.getByRole('searchbox', { name: 'Search' });
  await editor.focus();
  await editor.pressSequentially('site:north site:annex pump', { delay: 0 });
  await expect
    .poll(() => state(page))
    .toEqual({
      tokens: ['site:north', 'site:annex'],
      query: 'pump',
    });
  await expect(editor).toBeFocused();
  // The caret stayed after the last chip, at the end of the query.
  await page.keyboard.type('s');
  await expect
    .poll(() => state(page))
    .toEqual({
      tokens: ['site:north', 'site:annex'],
      query: 'pumps',
    });

  // An app-owned chip removal hands the caret to the rebuilt editor too.
  // Put the caret at the start of the query, right after the last chip.
  for (let index = 0; index < 'pumps'.length; index += 1)
    await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Backspace');
  await expect
    .poll(() => state(page))
    .toEqual({
      tokens: ['site:north'],
      query: 'pumps',
    });
  await expect(editor).toBeFocused();
  await page.keyboard.type('x', { delay: 0 });
  await expect.poll(async () => (await state(page)).query).toBe('xpumps');
});

test('ArrowRight recovers a caret inside the trailing SearchField token', async ({
  page,
}) => {
  await mountFixture(page);
  const editor = page.getByRole('searchbox', { name: 'Search' });
  await editor.pressSequentially('tag:client ');
  const editToken = editor.getByRole('button', { name: 'Edit tag:client' });
  await expect(editToken).toBeVisible();
  await expect(editor).toBeFocused();

  await editToken.evaluate((button) => {
    const selection = document.getSelection()!;
    selection.collapse(button.firstChild!, 2);
    if (
      selection.anchorNode !== button.firstChild ||
      selection.anchorOffset !== 2
    )
      throw new Error('Could not place the caret inside the token');
  });

  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('suffix');
  await expect
    .poll(() => state(page))
    .toEqual({
      tokens: ['tag:client'],
      query: 'suffix',
    });
  await expect(editToken).toHaveText('tag:client');
});
