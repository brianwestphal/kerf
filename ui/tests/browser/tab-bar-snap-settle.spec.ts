import { expect, type Locator, type Page, test } from '@playwright/test';

// KF-AR6BVR: with native `scroll-snap-type: x mandatory`, a partial scroll
// toward the next tab returned to the start behind it when the gesture
// ended, and WebKit's momentum fought the snap. The wiring now lets the
// strip scroll freely and then settles on a whole-tab start in the direction
// of travel.

const tabStarts = (strip: Locator) =>
  strip.evaluate((element) => {
    const origin =
      element.getBoundingClientRect().left +
      element.clientLeft -
      element.scrollLeft;
    return [
      ...element.querySelectorAll<HTMLElement>(':scope > .kui-tab-bar-item'),
    ].map((tab) => tab.getBoundingClientRect().left - origin);
  });

/** The settled scroll position, once it stops changing. */
async function settled(page: Page, strip: Locator): Promise<number> {
  let previous = Number.NaN;
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(150);
        const current = await strip.evaluate((element) => element.scrollLeft);
        const still = Math.abs(current - previous) < 0.5;
        previous = current;
        return still;
      },
      { timeout: 5000 },
    )
    .toBe(true);
  return previous;
}

const nearestStart = (starts: number[], position: number) =>
  starts.reduce((best, start) =>
    Math.abs(start - position) < Math.abs(best - position) ? start : best,
  );

test('a partial wheel scroll settles on the next tab in its direction', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/?component=tab-bar');
  const bar = page.locator('[data-tab-bar-id="overflow-tab-bar"]');
  await bar.scrollIntoViewIfNeeded();
  const strip = bar.locator('.kui-tab-bar__tabs');
  await strip.evaluate((element) => {
    element.dataset.snapTabs = 'true';
  });
  await expect(strip).toHaveAttribute('data-snap-tabs', 'true');
  await expect(strip).toHaveCSS('scroll-snap-type', 'none');
  const starts = await tabStarts(strip);
  expect(starts.length).toBeGreaterThan(4);
  const pitch = starts[2]! - starts[1]!;
  const box = (await strip.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  // A third of a tab forward goes on to the next tab.
  const resting = await settled(page, strip);
  await page.mouse.wheel(Math.round(pitch / 3), 0);
  const forward = await settled(page, strip);
  expect(forward).toBeGreaterThan(resting + pitch / 2);
  expect(Math.abs(forward - nearestStart(starts, forward))).toBeLessThan(2);

  // Two more tabs forward, then a third of a tab back goes to the
  // previous tab instead of returning.
  await page.mouse.wheel(Math.round(pitch * 2), 0);
  const ahead = await settled(page, strip);
  expect(ahead).toBeGreaterThan(forward + pitch);
  await page.mouse.wheel(-Math.round(pitch / 3), 0);
  const back = await settled(page, strip);
  expect(back).toBeLessThan(ahead - pitch / 2);
  expect(Math.abs(back - nearestStart(starts, back))).toBeLessThan(2);
});
