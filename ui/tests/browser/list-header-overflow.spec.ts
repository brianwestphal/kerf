// KF-X2MRCT: a toggle header's trailing overflow button is its own focus
// stop and opens the section's commands without toggling the section.
import { expect, test } from '@playwright/test';

test('an inline ListHeader fits its trailing action target inside a scroller', async ({
  page,
  browserName,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/?component=list-header');
    const example = page.locator('[data-demo-inline-list-header]');
    await example.locator('[data-inline="true"]').evaluate((header) => {
      const scroller = document.createElement('div');
      scroller.dataset.inlineHeaderScroller = '';
      scroller.dataset.actionClicks = '0';
      scroller.style.cssText =
        'display:flex;flex-direction:column;inline-size:min(36rem, calc(100vw - 64px));overflow:auto;background:var(--kui-color-surface);';
      header.querySelector('button')!.addEventListener('click', (event) => {
        event.stopPropagation();
        scroller.dataset.actionClicks = String(
          Number(scroller.dataset.actionClicks) + 1,
        );
      });
      header
        .closest('[data-demo-inline-list-header]')!
        .replaceChildren(scroller);
      scroller.append(header);
    });
    const scroller = example.locator('[data-inline-header-scroller]');
    const action = scroller.getByRole('button', { name: 'Add queued item' });
    await scroller.scrollIntoViewIfNeeded();

    for (const direction of ['ltr', 'rtl'] as const) {
      await scroller.evaluate((node, dir) => {
        node.setAttribute('dir', dir);
      }, direction);
      const geometry = await action.evaluate((button, dir) => {
        const scroller = button.closest('[data-inline-header-scroller]')!;
        const viewport = scroller.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        return {
          width: viewport.width,
          scrollOverflow: scroller.scrollWidth - scroller.clientWidth,
          trailingGap:
            dir === 'ltr'
              ? viewport.right - box.right
              : box.left - viewport.left,
          leadingPoint: {
            x: dir === 'ltr' ? box.left - 6 : box.right + 6,
            y: box.top + box.height / 2,
          },
        };
      }, direction);
      expect(geometry.width).toBeGreaterThan(width === 390 ? 300 : 500);
      expect(geometry.scrollOverflow).toBe(0);
      expect(geometry.trailingGap).toBeCloseTo(0);
      const { x, y } = geometry.leadingPoint;
      expect(
        await action.evaluate(
          (button, point) =>
            document.elementFromPoint(point.x, point.y) === button,
          { x, y },
        ),
      ).toBe(true);
      if (direction === 'ltr' && browserName === 'chromium') {
        await page.mouse.move(x, y);
        await scroller.screenshot({
          path: testInfo.outputPath(`inline-list-header-${width}.png`),
          animations: 'disabled',
        });
      }
      await page.mouse.click(x, y);
      await expect(scroller).toHaveAttribute(
        'data-action-clicks',
        direction === 'ltr' ? '1' : '2',
      );
    }
  }
});

test('ListHeader toggle keeps a separate trailing overflow button', async ({
  page,
  browserName,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/?component=list-header');
    const example = page.locator('[data-demo-list-header-overflow]');
    const header = example.locator(
      '[data-component="list-header"][data-toggle="true"]',
    );
    const toggle = header.locator('.kui-list-header__toggle');
    const overflow = header.getByRole('button', { name: 'Group actions' });
    const rows = example.locator('#list-header-group-content');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(rows).toBeVisible();

    // Tab reaches the toggle, then the overflow button.
    await toggle.focus();
    // WebKit tabs to buttons only with Option held, as Safari does.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(overflow).toBeFocused();

    // Pressing the overflow opens its popover and leaves the section open.
    await overflow.click();
    await expect(
      page.locator('#list-header-group-actions-popover'),
    ).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');

    // The label toggles the section.
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(rows).toBeHidden();

    const geometry = await header.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const toggleBox = element
        .querySelector('.kui-list-header__toggle')!
        .getBoundingClientRect();
      const overflowBox = element
        .querySelector('[data-list-header-overflow]')!
        .getBoundingClientRect();
      return {
        afterToggle: overflowBox.left >= toggleBox.right,
        atEnd: Math.abs(overflowBox.right - box.right) <= 1,
        inside:
          overflowBox.top >= box.top - 1 &&
          overflowBox.bottom <= box.bottom + 1,
      };
    });
    expect(geometry).toEqual({ afterToggle: true, atEnd: true, inside: true });
    if (testInfo.project.name === 'chromium')
      await example.screenshot({
        path: testInfo.outputPath(
          `kf-x2mrct-list-header-overflow-${width}.png`,
        ),
      });
    // Leave the section open for the next width.
    await toggle.click();
  }
});
