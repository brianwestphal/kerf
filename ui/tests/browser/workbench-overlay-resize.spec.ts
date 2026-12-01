import { resolve } from 'node:path';

import { expect, test } from '@playwright/test';
import { build } from 'esbuild';

const fixtureBundle = build({
  entryPoints: [
    resolve(import.meta.dirname, 'fixtures/workbench-overlay-resize.tsx'),
  ],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  // esbuild resolves the fixture's registration import to a source facade.
  // Keep its side effects just as the published browser entry does.
  ignoreAnnotations: true,
  write: false,
});

test('returning Workbench rails inline preserves content and emits no page errors', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.setContent(
    '<!doctype html><html><body><div class="kui-app-root" data-fixture-root></div></body></html>',
  );
  const bundle = await fixtureBundle;
  await page.addStyleTag({
    content: bundle.outputFiles.find((file) => file.path.endsWith('.css'))!
      .text,
  });
  await page.addScriptTag({
    content: bundle.outputFiles.find((file) => file.path.endsWith('.js'))!.text,
  });
  const files = page.locator('[data-workbench-rail="left"]');
  const path = page.getByRole('textbox', { name: 'Repository Path' });
  const openComparison = page.getByRole('button', { name: 'Open Comparison' });
  const showFiles = page.getByRole('button', { name: 'Show Files' });
  const hideFiles = page.getByRole('button', { name: 'Hide Files' });
  const helpTag = page.locator('.kui-help-tag:popover-open');
  const alert = page.getByRole('alert');
  await path.fill('missing-repository');
  await openComparison.click();
  await expect(alert).toHaveText('Repository not found');

  for (let cycle = 0; cycle < 2; cycle++) {
    await page.setViewportSize({ width: 940, height: 900 });
    await expect(
      page.getByRole('button', { name: 'Show Inspector' }),
    ).toBeVisible();
    await page.setViewportSize({ width: 390, height: 900 });
    await expect(path).toBeHidden();
    await showFiles.focus();
    await showFiles.click();
    await expect(path).toBeVisible();
    await expect
      .poll(() =>
        files.evaluate((rail) => rail.contains(document.activeElement)),
      )
      .toBe(true);
    await openComparison.click({ trial: true });
    await page.keyboard.press('Escape');
    await expect(path).toBeHidden();
    await expect(showFiles).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    if (!(await showFiles.evaluate((el) => el === document.activeElement)))
      await showFiles.focus();
    await expect(helpTag).toHaveText('Show Files');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(path).toBeVisible();
    await expect(path).toHaveValue('missing-repository');
    await expect(alert).toHaveText('Repository not found');
    await expect(files).not.toHaveAttribute('data-responsive-overlay-active');
    await expect(hideFiles).toBeVisible();
    await expect(helpTag).toHaveCount(0);
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(() => done()),
          );
        }),
    );
    expect(errors).toEqual([]);
  }
  const bounds = await files.boundingBox();
  if (!bounds) throw new Error('Missing restored Files rail');
  await page.screenshot({
    clip: { ...bounds, height: 156 },
    path: testInfo.outputPath(
      `workbench-rail-restored-${testInfo.project.name}.png`,
    ),
  });
  await path.focus();
  await page.keyboard.press('Shift+Tab');
  if (!(await hideFiles.evaluate((el) => el === document.activeElement)))
    await hideFiles.focus();
  await expect(helpTag).toHaveText('Hide Files');
  expect(errors).toEqual([]);
});
