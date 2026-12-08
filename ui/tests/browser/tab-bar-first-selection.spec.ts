import { expect, type Locator, test } from '@playwright/test';

function atSnapPoint(tab: Locator) {
  return tab.evaluate((button) => {
    const strip = button.closest<HTMLElement>('[role="tablist"]')!;
    const item = button.closest('.kui-tab-bar-item')!.getBoundingClientRect();
    const viewport = strip.getBoundingClientRect();
    const left = viewport.left + strip.clientLeft;
    const right = left + strip.clientWidth;
    return window.getComputedStyle(strip).direction === 'rtl'
      ? Math.abs(item.right - right)
      : Math.abs(item.left - left);
  });
}

for (const direction of ['ltr', 'rtl'] as const) {
  test(`snap tabs reveal focus and a selection from Project Grid (${direction})`, async ({
    page,
  }, testInfo) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?component=tab-bar');
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, direction);
      const bar = page.getByRole('navigation', {
        name: 'Snapping Drawer Tabs',
      });
      await bar.scrollIntoViewIfNeeded();
      const strip = bar.getByRole('tablist');
      const target = strip.getByRole('tab', {
        name: 'Release Runs and Deployment Watcher',
      });
      const first = strip.getByRole('tab').first();
      const grid = bar.getByRole('button', { name: 'Show Project Grid' });
      const launch = bar.getByRole('button', {
        name: 'Release Runs',
        exact: true,
      });
      await expect(strip.getByRole('tab', { selected: true })).toHaveCount(0);
      await first.focus();
      await expect.poll(() => atSnapPoint(target)).toBeGreaterThan(40);
      if (width === 1280) {
        await target.evaluate((button) => {
          const strip = button.closest<HTMLElement>('[role="tablist"]')!;
          const bar = strip.parentElement!;
          const tab = button
            .closest('.kui-tab-bar-item')!
            .getBoundingClientRect();
          const bounds = strip.getBoundingClientRect();
          const left = bounds.left + strip.clientLeft;
          const right = left + strip.clientWidth;
          const distance =
            window.getComputedStyle(strip).direction === 'rtl'
              ? right - tab.right
              : tab.left - left;
          // Set the far edge halfway through the target despite differences
          // in the rendered tab names and the fixed controls across systems.
          const needed = distance + tab.width / 2;
          bar.style.maxInlineSize = 'none';
          bar.style.inlineSize = `${bar.getBoundingClientRect().width + needed - strip.clientWidth}px`;
        });
        await expect
          .poll(() =>
            target.evaluate((button) => {
              const strip = button
                .closest('[role="tablist"]')!
                .getBoundingClientRect();
              const tab = button
                .closest('.kui-tab-bar-item')!
                .getBoundingClientRect();
              const visible =
                Math.min(strip.right, tab.right) -
                Math.max(strip.left, tab.left);
              return visible > 1 && visible < tab.width - 1;
            }),
          )
          .toBe(true);
      }
      await target.evaluate((button) =>
        (button as HTMLElement).focus({ preventScroll: true }),
      );
      await expect(target).toBeFocused();
      await expect(target).toHaveAttribute('aria-selected', 'false');
      await expect.poll(() => atSnapPoint(target)).toBeLessThanOrEqual(2);

      // Leave focus on the outer action so first selection exercises the
      // controlled observer without another tab focus as a fallback.
      await launch.focus();
      await strip.evaluate((element) => {
        element.scrollLeft = 0;
      });
      await expect.poll(() => atSnapPoint(target)).toBeGreaterThan(40);
      await launch.press('Enter');
      await expect(launch).toBeFocused();
      await expect(target).toHaveAttribute('aria-selected', 'true');
      await expect.poll(() => atSnapPoint(target)).toBeLessThanOrEqual(2);
      if (testInfo.project.name === 'chromium' && direction === 'ltr') {
        await bar.screenshot({
          animations: 'disabled',
          path: testInfo.outputPath(`KF-10VP2S-first-selection-${width}.png`),
        });
      }

      await grid.press('Enter');
      await expect(strip.getByRole('tab', { selected: true })).toHaveCount(0);
      await launch.focus();
      await strip.evaluate((element) => {
        element.scrollLeft = 0;
      });
      await expect.poll(() => atSnapPoint(target)).toBeGreaterThan(40);
      await launch.press('Enter');
      await expect(target).toHaveAttribute('aria-selected', 'true');
      await expect.poll(() => atSnapPoint(target)).toBeLessThanOrEqual(2);
    }
  });
}

test('reveals the first selected snap tab while the bar stays below the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/?component=tab-bar');
  const bar = page.getByRole('navigation', { name: 'Snapping Drawer Tabs' });
  const target = bar.getByRole('tab', {
    name: 'Release Runs and Deployment Watcher',
  });
  const launch = bar.getByRole('button', { name: 'Release Runs', exact: true });
  const barTop = () =>
    bar.evaluate((element) => element.getBoundingClientRect().top);
  await expect.poll(barTop).toBeGreaterThan(700);
  const top = await barTop();
  await launch.evaluate((button) => (button as HTMLElement).click());
  await expect(target).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => atSnapPoint(target)).toBeLessThanOrEqual(2);
  expect(await barTop()).toBeCloseTo(top, 0);
});
