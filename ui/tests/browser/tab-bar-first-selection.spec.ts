import { expect, type Locator, type Page, test } from '@playwright/test';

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
      const partiallyVisible = await target.evaluate((button, width) => {
        let clipped = true;
        if (width === 1280) {
          const strip = button.closest<HTMLElement>('[role="tablist"]')!;
          const bar = strip.parentElement!;
          const item = button.closest('.kui-tab-bar-item')!;
          const tab = item.getBoundingClientRect();
          const bounds = strip.getBoundingClientRect();
          const left = bounds.left + strip.clientLeft;
          const right = left + strip.clientWidth;
          const distance =
            window.getComputedStyle(strip).direction === 'rtl'
              ? right - tab.right
              : tab.left - left;
          const needed = distance + tab.width / 2;
          bar.style.maxInlineSize = 'none';
          bar.style.inlineSize = `${bar.getBoundingClientRect().width + needed - strip.clientWidth}px`;

          const next = strip.getBoundingClientRect();
          const itemBounds = item.getBoundingClientRect();
          const visible =
            Math.min(next.right, itemBounds.right) -
            Math.max(next.left, itemBounds.left);
          clipped = visible > 1 && visible < itemBounds.width - 1;
        }
        // Focus in the same browser task, before the resize callback runs.
        (button as HTMLElement).focus({ preventScroll: true });
        return clipped;
      }, width);
      expect(partiallyVisible).toBe(true);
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

/** Narrows the snapping bar until the target tab is half clipped. */
async function partlyClippedTab(page: Page, direction: 'ltr' | 'rtl') {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto('/?component=tab-bar');
  await page.evaluate((dir) => {
    document.documentElement.dir = dir;
  }, direction);
  const bar = page.getByRole('navigation', { name: 'Snapping Drawer Tabs' });
  const strip = bar.getByRole('tablist');
  const tab = strip.getByRole('tab', {
    name: 'Release Runs and Deployment Watcher',
  });
  await bar.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await expect(tab).toHaveAttribute('aria-selected', 'false');
  const point = await tab.evaluate((button, dir) => {
    const list = button.closest<HTMLElement>('[role="tablist"]')!;
    const bar = list.parentElement!;
    const box = button.getBoundingClientRect();
    const start = list.getBoundingClientRect().left + list.clientLeft;
    const end = start + list.clientWidth;
    const needed =
      (dir === 'rtl' ? end - box.right : box.left - start) + box.width / 2;
    bar.style.maxInlineSize = 'none';
    bar.style.inlineSize = `${bar.getBoundingClientRect().width + needed - list.clientWidth}px`;
    const clip = list.getBoundingClientRect();
    const tab = button.getBoundingClientRect();
    const left = Math.max(clip.left, tab.left);
    const right = Math.min(clip.right, tab.right);
    return {
      x: (left + right) / 2,
      y: (tab.top + tab.bottom) / 2,
      visible: right - left,
      width: tab.width,
    };
  }, direction);
  expect(point.visible).toBeGreaterThan(10);
  expect(point.visible).toBeLessThan(point.width - 10);
  const hitsTab = () =>
    tab.evaluate(
      (button, { x, y }) => button.contains(document.elementFromPoint(x, y)),
      point,
    );
  await expect.poll(hitsTab).toBe(true);
  return { bar, tab, point, hitsTab };
}

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a mouse click selects a partly clipped snap tab (${direction})`, async ({
    page,
  }, testInfo) => {
    const { bar, tab, point, hitsTab } = await partlyClippedTab(
      page,
      direction,
    );
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    const hitDuringPress = await hitsTab();
    await page.mouse.up();
    expect(hitDuringPress).toBe(true);
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => atSnapPoint(tab)).toBeLessThanOrEqual(2);
    if (testInfo.project.name === 'chromium') {
      await page.screenshot({
        animations: 'disabled',
        clip: (await bar.boundingBox())!,
        path: testInfo.outputPath(
          `KF-YNJ6WK-first-click-${direction}-1024.png`,
        ),
      });
    }
  });

  // KF-A0JF2K: the context-menu press focuses the tab too. The tab must stay
  // under the pointer so the app's `contextmenu` handler sees the tab.
  test(`a right-click reaches a partly clipped snap tab (${direction})`, async ({
    page,
  }) => {
    const { tab, point, hitsTab } = await partlyClippedTab(page, direction);
    await page.evaluate(() => {
      const w = window as typeof window & { contextTargets?: string[] };
      w.contextTargets = [];
      document.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        const target = event.target as Element;
        w.contextTargets!.push(
          target.closest('[role="tab"]')?.getAttribute('aria-label') ??
            target.closest('[role="tab"]')?.textContent?.trim() ??
            target.tagName,
        );
      });
    });
    await page.mouse.move(point.x, point.y);
    await page.mouse.down({ button: 'right' });
    const hitDuringPress = await hitsTab();
    await page.mouse.up({ button: 'right' });
    expect(hitDuringPress).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { contextTargets?: string[] })
              .contextTargets,
        ),
      )
      .toEqual([
        expect.stringContaining('Release Runs and Deployment Watcher'),
      ]);
    await expect(tab).toHaveAttribute('aria-selected', 'false');
    expect(await hitsTab()).toBe(true);
  });
}
