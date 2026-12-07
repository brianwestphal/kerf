import { expect, test } from '@playwright/test';

test('reorders an opted-in pending tab by keyboard and pointer before it loads', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.clock.install();
  await page.goto('/?component=application-tabs');
  const demo = page.locator('[data-demo="application-tabs"]');
  const bar = demo.locator('[data-tab-bar-id="catalog-tabs"]');
  const tabs = bar.getByRole('tab');
  await expect(tabs).toHaveCount(7);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000);

  await bar.getByRole('button', { name: 'Add Tab' }).click();
  await page.clock.runFor(100);
  const root = bar.locator('[data-demo-tab-id="new-8"]');
  const added = root.getByRole('tab', { name: 'New Tab 8', exact: true });
  const close = root.locator('.kui-tab-bar-item__close');
  await expect(root).toHaveAttribute('data-pending', 'true');
  await expect(root).toHaveAttribute('draggable', 'true');
  await expect(added).toHaveAttribute(
    'aria-keyshortcuts',
    'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight',
  );
  await expect(close).toBeDisabled();
  await expect(close).toBeHidden();
  await added.press('Backspace');
  await expect(tabs).toHaveCount(8);

  await added.press('Alt+Shift+ArrowLeft');
  await page.clock.runFor(100);
  await expect(tabs.nth(6)).toHaveAccessibleName('New Tab 8');
  await expect(added).toBeFocused();
  await expect(root).toHaveAttribute('aria-busy', 'true');

  const target = tabs.nth(5);
  await target.scrollIntoViewIfNeeded();
  await root.dragTo(target, { targetPosition: { x: 8, y: 16 } });
  await page.clock.runFor(100);
  await expect(tabs.nth(5)).toHaveAccessibleName('New Tab 8');
  await expect(added).toHaveAttribute('aria-selected', 'true');
  await expect(root).toHaveAttribute('data-pending', 'true');
  if (testInfo.project.name === 'chromium') {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await added.scrollIntoViewIfNeeded();
      await bar.screenshot({
        animations: 'disabled',
        path: testInfo.outputPath(`KF-0X86ZV-pending-reordered-${width}.png`),
      });
    }
  }

  await page.clock.runFor(1200);
  await expect(root).not.toHaveAttribute('data-pending');
  await expect(tabs.nth(5)).toHaveAccessibleName('New Tab 8');
  await expect(added).toHaveAttribute('aria-selected', 'true');
  await expect(close).toBeEnabled();
});
