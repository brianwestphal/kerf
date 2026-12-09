import { expect, type Locator, test } from '@playwright/test';

const sessionName = 'Release train: run Q69G5FB0';

function geometry(tab: Locator) {
  return tab.evaluate((button) => {
    const item = button.closest<HTMLElement>('.kui-tab-bar-item')!;
    const strip = item.parentElement!;
    const name = item.querySelector<HTMLElement>('.kui-tab-bar-item__name')!;
    const box = item.getBoundingClientRect();
    const style = window.getComputedStyle(strip);
    const left = strip.getBoundingClientRect().left + strip.clientLeft;
    const right = left + strip.clientWidth;
    const rtl = style.direction === 'rtl';
    const stripContentWidth =
      strip.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    return {
      tabWidth: box.width,
      nameWidth: name.clientWidth,
      nameOverflow: name.scrollWidth - name.clientWidth,
      stripWidth: strip.clientWidth,
      shortfall: Math.ceil(Math.max(0, box.width - stripContentWidth)),
      start: Math.abs(rtl ? box.right - right : box.left - left),
      scroll: strip.scrollLeft,
    };
  });
}

for (const direction of ['ltr', 'rtl'] as const) {
  test(`content-width tabs retain full labels and pan within an oversized tab (${direction})`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?component=tab-bar');
    const bar = page.getByRole('navigation', {
      name: 'Content-Width Terminal Tabs',
    });
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    await bar.scrollIntoViewIfNeeded();
    const strip = bar.getByRole('tablist');
    const session = strip.getByRole('tab', { name: sessionName });
    const neighbor = strip.getByRole('tab', { name: 'Jobs' });
    const item = session.locator('..');
    const close = strip.getByRole('button', { name: `Close ${sessionName}` });
    const status = session.locator('[aria-label="Halted"]');
    const readout = page.locator('[data-content-tab-shortfall]');
    await expect(session).toHaveAttribute('aria-selected', 'true');
    await expect(readout).toHaveAttribute('data-content-tab-shortfall', '0');
    const wide = await geometry(session);
    expect(wide.nameWidth).toBeGreaterThan(112);
    expect(wide.nameOverflow).toBeLessThanOrEqual(1);
    if (testInfo.project.name === 'chromium' && direction === 'ltr') {
      await bar.screenshot({
        animations: 'disabled',
        path: testInfo.outputPath('KF-NC70QT-full-label-1280.png'),
      });
    }

    await page.setViewportSize({ width: 390, height: 900 });
    await bar.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => (await geometry(session)).start)
      .toBeLessThan(2);
    const narrow = await geometry(session);
    expect(narrow.tabWidth).toBeCloseTo(wide.tabWidth, 1);
    expect(narrow.nameWidth).toBe(wide.nameWidth);
    expect(narrow.nameOverflow).toBeLessThanOrEqual(1);
    expect(narrow.tabWidth).toBeGreaterThan(narrow.stripWidth);
    expect(narrow.shortfall).toBeGreaterThan(0);
    await expect(readout).toHaveAttribute(
      'data-content-tab-shortfall',
      String(narrow.shortfall),
    );
    await expect(item).not.toHaveAttribute('data-tab-clipped');
    await expect(item).toHaveCSS('opacity', '1');
    if (testInfo.project.name === 'chromium' && direction === 'ltr') {
      await bar.screenshot({
        animations: 'disabled',
        path: testInfo.outputPath('KF-NC70QT-tab-start-390.png'),
      });
    }

    // KF-PEYQ8T: the close control stays leading, so it is reachable at the
    // tab's start, before the strip pans to the tab's end.
    const closeBox = (await close.boundingBox())!;
    const x = closeBox.x + closeBox.width / 2;
    const y = closeBox.y + closeBox.height / 2;
    await page.mouse.move(x, y);
    await expect(close).toHaveCSS('opacity', '1');
    expect(
      await close.evaluate(
        (button, point) =>
          button.contains(document.elementFromPoint(point.x, point.y)),
        { x, y },
      ),
    ).toBe(true);
    await expect(readout).toHaveAttribute(
      'data-content-tab-shortfall',
      String(narrow.shortfall),
    );
    await page.mouse.click(x, y);
    await expect(page.locator('.catalog-log')).toHaveText(
      'Close requested for content-session',
    );

    const travel = Math.floor(narrow.tabWidth - narrow.stripWidth);
    await strip.evaluate(
      (element, offset) => {
        element.scrollBy({ left: offset, behavior: 'smooth' });
      },
      direction === 'rtl' ? -travel : travel,
    );
    await expect
      .poll(async () => {
        const { scroll } = await geometry(session);
        return Math.abs(Math.abs(scroll - narrow.scroll) - travel);
      })
      .toBeLessThan(3);
    await expect(item).not.toHaveAttribute('data-tab-clipped');
    await expect(status).toBeInViewport({ ratio: 1 });
    if (testInfo.project.name === 'chromium' && direction === 'ltr') {
      await bar.screenshot({
        animations: 'disabled',
        path: testInfo.outputPath('KF-NC70QT-tab-end-390.png'),
      });
    }

    await session.press('End');
    await expect(neighbor).toBeFocused();
    await expect(neighbor).toHaveAttribute('aria-selected', 'true');
    await expect(readout).toHaveAttribute('data-content-tab-shortfall', '0');
    await neighbor.press('ArrowLeft');
    await expect(session).toBeFocused();
    await expect(session).toHaveAttribute('aria-selected', 'true');
    await expect
      .poll(async () => (await geometry(session)).start)
      .toBeLessThan(2);

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(readout).toHaveAttribute('data-content-tab-shortfall', '0');
    expect((await geometry(session)).tabWidth).toBeCloseTo(wide.tabWidth, 1);
  });
}

// KF-PEYQ8T: allocation never moves TabBarItem's close control. Each
// allocation keeps the close button on the leading side of the tab's select
// button, in both reading directions. The allocation styling keys only on the
// TabBar's data-allocation attribute, so one closable bar covers all three.
for (const direction of ['ltr', 'rtl'] as const) {
  test(`every allocation keeps the close button leading (${direction})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?component=tab-bar');
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const bar = page.getByRole('navigation', {
      name: 'Content-Width Terminal Tabs',
    });
    await bar.scrollIntoViewIfNeeded();
    const close = bar.getByRole('button', { name: `Close ${sessionName}` });
    const select = bar.getByRole('tab', { name: sessionName });
    for (const allocation of ['intrinsic', 'fill', 'content'] as const) {
      await bar.evaluate((element, value) => {
        element.setAttribute('data-allocation', value);
      }, allocation);
      const placement = await close.evaluate((button, rtl) => {
        const item = button.closest<HTMLElement>('.kui-tab-bar-item')!;
        const tab = item.querySelector<HTMLElement>(
          '.kui-tab-bar-item__select',
        )!;
        const closeBox = button.getBoundingClientRect();
        const tabBox = tab.getBoundingClientRect();
        return {
          leading: rtl
            ? closeBox.left >= tabBox.right - 0.5
            : closeBox.right <= tabBox.left + 0.5,
          order: window.getComputedStyle(button).order,
        };
      }, direction === 'rtl');
      expect(placement, allocation).toEqual({ leading: true, order: '0' });
      await expect(select).toBeVisible();
    }
  });
}
