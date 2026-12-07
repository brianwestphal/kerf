import { expect, test } from '@playwright/test';

test('keeps the disabled close affordance visible and explains its state', async ({
  page,
}, testInfo) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=tabs');
    const bar = page.getByRole('tablist', { name: 'Read-Only Session' });
    const tab = bar.getByRole('tab', { name: 'Shared Terminal' });
    const close = bar.getByRole('button', { name: 'Close Shared Terminal' });
    const reason = 'This session is read-only.';
    await tab.click();
    await tab.focus();
    await expect(tab).toBeEnabled();
    await expect(tab).toHaveAccessibleDescription(reason);
    await expect(tab).not.toHaveAttribute('aria-keyshortcuts');
    await expect(close).toBeDisabled();
    await expect(close).toHaveAccessibleDescription(reason);
    await expect(close).toHaveAttribute('title', reason);
    await expect(close).not.toHaveAttribute('data-action');
    await expect(close).toHaveCSS('opacity', '1');

    const liveClose = page.getByRole('button', { name: 'Close Guidelines' });
    const box = (await close.boundingBox())!;
    expect(box.width).toBe((await liveClose.boundingBox())!.width);
    const log = page.locator('.catalog-log');
    const before = await log.textContent();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await tab.press('Delete');
    await tab.press('Backspace');
    await expect(log).toHaveText(before!);
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    if (testInfo.project.name === 'chromium')
      await bar.screenshot({
        path: testInfo.outputPath(`tab-close-disabled-${width}.png`),
      });
  }
});
