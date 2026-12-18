import { expect, test } from '@playwright/test';

test('overlay-toast.css stacks toned toasts above the bottom edge and lets them leave', async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/?component=toast');
    const demo = page.locator('[data-demo="toast"]');
    for (const label of [
      'Show Toast',
      'Show Success',
      'Show Warning',
      'Show Export Result',
    ])
      await demo.getByRole('button', { name: label }).click();

    const region = page.locator('.kerf-toasts');
    await expect(region).toHaveAttribute('aria-live', 'polite');
    const toasts = region.locator('.kerf-toast');
    await expect(toasts).toHaveCount(4);
    await expect(toasts.first()).toHaveAttribute('role', 'status');
    await expect(toasts.first()).toHaveCSS('opacity', '1');

    // Let the entrance settle before measuring.
    await expect
      .poll(() =>
        toasts.evaluateAll((items) =>
          items.every(
            (item) =>
              window.getComputedStyle(item).translate === 'none' ||
              window.getComputedStyle(item).translate === '0px',
          ),
        ),
      )
      .toBe(true);
    await expect(toasts.last()).toHaveCSS('opacity', '1');
    const geometry = await page.evaluate(() => {
      const root = document.querySelector('.kerf-toasts')!;
      const box = (element: Element) => element.getBoundingClientRect();
      const items = [...root.querySelectorAll('.kerf-toast')];
      const banner = root.querySelector('.kerf-toast > .kui-state-banner')!;
      return {
        position: window.getComputedStyle(root).position,
        pointer: window.getComputedStyle(root).pointerEvents,
        itemPointer: window.getComputedStyle(items[0]!).pointerEvents,
        width: box(root).width,
        lastBottom: window.innerHeight - box(items.at(-1)!).bottom,
        gaps: items
          .slice(1)
          .map((item, index) => box(item).top - box(items[index]!).bottom),
        lefts: items.map((item) => Math.round(box(item).left)),
        rights: items.map((item) => Math.round(box(item).right)),
        backgrounds: items
          .slice(0, 3)
          .map((item) => window.getComputedStyle(item).backgroundImage),
        bannerFlush:
          Math.abs(box(banner).left - box(banner.parentElement!).left) +
          Math.abs(box(banner).right - box(banner.parentElement!).right),
      };
    });
    // A fixed region at the bottom edge that never blocks the page.
    expect(geometry.position).toBe('fixed');
    expect(geometry.pointer).toBe('none');
    expect(geometry.itemPointer).toBe('auto');
    expect(geometry.width).toBeLessThanOrEqual(Math.min(width, 480));
    expect(geometry.lastBottom).toBeCloseTo(16, 0);
    // Newest last, 8px apart, on one column.
    for (const gap of geometry.gaps) expect(gap).toBeCloseTo(8, 0);
    expect(new Set(geometry.lefts).size).toBe(1);
    expect(new Set(geometry.rights).size).toBe(1);
    // The variants tone the surface; a StateBanner is the whole toast.
    expect(new Set(geometry.backgrounds).size).toBe(3);
    expect(geometry.bannerFlush).toBeLessThanOrEqual(1);

    // The toasts dismiss themselves and fade out through kui-toast-exit.
    await expect(toasts).toHaveCount(1, { timeout: 6000 });
    await expect(toasts).toHaveCount(0, { timeout: 6000 });
    await expect(region).toBeHidden();
  }
});

test('replace mode collapses a rapid sequence to the latest toast', async ({
  page,
}) => {
  await page.goto('/?component=toast');
  const copy = page
    .locator('[data-demo="toast"]')
    .getByRole('button', { name: 'Copy Link' });
  await copy.click();
  await copy.click();
  await copy.click();
  const toasts = page.locator('.kerf-toasts .kerf-toast');
  // Earlier toasts leave through their exit, so only one remains settled.
  await expect(toasts).toHaveCount(1);
  await expect(toasts.first()).toContainText('Copied at');
});

test('toasts only fade under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?component=toast');
  await page
    .locator('[data-demo="toast"]')
    .getByRole('button', { name: 'Show Toast' })
    .click();
  await expect(page.locator('.kerf-toast')).toHaveCSS('translate', 'none');
});

// KF-9NQ3Q6 / KF-QX5X38: the Clear a Bottom Strip switch keeps the offset
// token at the height the page's bottom toolbar covers, so toasts rise above
// it; switching off, or leaving the demo, clears it.
test('the block-end offset token lifts toasts above the bottom toolbar', async ({
  page,
}, testInfo) => {
  const token = () =>
    page.evaluate(() =>
      document.documentElement.style.getPropertyValue(
        '--kui-overlay-toast-offset-block-end',
      ),
    );
  const clearance = () =>
    page.evaluate(() => {
      const footer = document
        .querySelector('.kui-catalog__canvas')!
        .closest('[data-component="pane"]')!
        .querySelector(':scope > [data-pane-footer]')!;
      const toast = [...document.querySelectorAll('.kerf-toast')].at(-1)!;
      return Math.round(
        footer.getBoundingClientRect().top -
          toast.getBoundingClientRect().bottom,
      );
    });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/?component=toast');
    const demo = page.locator('[data-demo="toast"]');
    const show = demo.getByRole('button', { name: 'Show Undo Toast' });
    const toggle = demo.getByRole('switch', {
      name: 'Keep Toasts Above the Toolbar',
    });
    // Default: no token, and the toast covers the toolbar.
    await show.click();
    await expect(page.locator('.kerf-toast')).toHaveCount(1);
    await expect.poll(clearance).toBeLessThan(0);
    expect(await token()).toBe('');

    // On: a toast already shown rises above the toolbar.
    await toggle.check();
    await expect.poll(token).toMatch(/^\d+px$/);
    await expect.poll(clearance).toBeGreaterThanOrEqual(0);
    if (testInfo.project.name !== 'firefox')
      await page.screenshot({
        path: testInfo.outputPath(`KF-QX5X38-above-toolbar-${width}.png`),
        animations: 'disabled',
      });

    // It follows the toolbar's height across a resize (it wraps when narrow).
    const before = await token();
    await page.setViewportSize({
      width: width === 1280 ? 390 : 1280,
      height: 800,
    });
    await expect.poll(token).not.toBe(before);
    await expect.poll(clearance).toBeGreaterThanOrEqual(0);
    await page.setViewportSize({ width, height: 800 });

    // Off: the token clears and the toast returns to the bottom edge.
    await toggle.uncheck();
    await expect.poll(token).toBe('');
    await expect.poll(clearance).toBeLessThan(0);

    // Leaving the demo clears it too (through the sidebar, shown when wide).
    if (width !== 1280) continue;
    await toggle.check();
    await expect.poll(token).not.toBe('');
    await page
      .getByRole('button', { name: 'Badge', exact: true })
      .first()
      .click();
    await expect.poll(token).toBe('');
  }
});

// KF-9NQ3Q6: a modal dialog inerts the page, so the region moves into the
// dialog and the top layer while it is open, toasts already shown included.
test('toasts paint above an open modal dialog and their buttons stay usable', async ({
  page,
}, testInfo) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/?component=toast');
    const demo = page.locator('[data-demo="toast"]');
    // Shown before the dialog opens: it must follow the dialog.
    await demo.getByRole('button', { name: 'Show Undo Toast' }).click();
    await demo.getByRole('button', { name: 'Open Dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Archive Ticket' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Archive' }).click();

    const region = page.locator('.kerf-toasts');
    const toasts = region.locator('.kerf-toast');
    await expect(toasts).toHaveCount(2);
    await expect(region).toHaveAttribute('popover', 'manual');
    expect(
      await region.evaluate((node) => ({
        inDialog: node.closest('dialog')?.id ?? null,
        open: node.matches(':popover-open'),
      })),
    ).toEqual({ inDialog: 'catalog-toast-dialog', open: true });

    // Painted on top: the element at each toast's center is that toast.
    for (const index of [0, 1])
      expect(
        await toasts.nth(index).evaluate((node) => {
          const box = node.getBoundingClientRect();
          const hit = document.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          );
          return node.contains(hit);
        }),
      ).toBe(true);
    if (testInfo.project.name !== 'firefox')
      await page.screenshot({
        path: testInfo.outputPath(`KF-9NQ3Q6-over-dialog-${width}.png`),
        animations: 'disabled',
      });

    // Keyboard focus and a pointer press both reach a toast's button.
    const undo = toasts.nth(1).getByRole('button', { name: 'Undo' });
    await undo.focus();
    await expect(undo).toBeFocused();
    await undo.click();
    await expect(toasts).toHaveCount(1);
    await toasts.first().getByRole('button', { name: 'Undo' }).click();
    await expect(toasts).toHaveCount(0);
    // The last toast gone, the region leaves the dialog and the top layer.
    await expect(region).not.toHaveAttribute('popover');
    expect(await region.evaluate((node) => node.closest('dialog'))).toBeNull();

    // Shown in the dialog, then the dialog closes: back to the page.
    await dialog.getByRole('button', { name: 'Archive' }).click();
    await expect(toasts).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Done' }).click();
    await expect(dialog).toBeHidden();
    await expect(region).not.toHaveAttribute('popover');
    expect(
      await region.evaluate((node) => node.parentElement === document.body),
    ).toBe(true);
    const back = toasts.first().getByRole('button', { name: 'Undo' });
    await back.click();
    await expect(toasts).toHaveCount(0);
  }
});

// KF-MXX7J5: a responsive layout can unmount an open modal (never closing it).
// The region it hosted comes back to the page with the same toast showing.
test('a toast survives its hosting modal being unmounted while open', async ({
  page,
}) => {
  await page.goto('/?component=toast');
  const demo = page.locator('[data-demo="toast"]');
  await demo.getByRole('button', { name: 'Open Dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Archive Ticket' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Archive' }).click();

  const region = page.locator('.kerf-toasts');
  const toast = region.locator('.kerf-toast');
  await expect(toast).toHaveCount(1);
  const before = await toast.evaluate((node) => {
    (window as { shownToast?: Element }).shownToast = node;
    return node.closest('dialog')?.id ?? null;
  });
  expect(before).toBe('catalog-toast-dialog');

  await page.evaluate(() =>
    document.getElementById('catalog-toast-dialog')?.remove(),
  );
  await expect(region).not.toHaveAttribute('popover');
  expect(
    await toast.evaluate((node) => ({
      same: node === (window as { shownToast?: Element }).shownToast,
      inBody: node.parentElement?.parentElement === document.body,
    })),
  ).toEqual({ same: true, inBody: true });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(toast).toHaveCount(0);
});
