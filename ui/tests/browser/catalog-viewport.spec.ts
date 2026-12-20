import { expect, test } from '@playwright/test';

// KF-8J8TAK: the Viewport menu frames the whole preview at a named width, as an
// inline-size container, without resizing the browser.
const scrollerSelector =
  '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__content';

test('viewport presets frame the preview at a named width', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=toolbar');
  const stage = page.locator('[data-catalog-stage]');
  const menu = page.locator('[data-catalog-viewport-menu]');
  const frame = stage.locator('[data-catalog-viewport]');
  const choose = async (value: string) => {
    await menu.locator('.kui-popup-menu__trigger').click();
    await menu.locator(`[data-viewport-choice="${value}"]`).click();
  };
  await expect(stage).not.toHaveAttribute('data-viewport-preset');
  await expect(frame).toHaveCount(0);

  // Phone: a 390px frame; the specimens stay inside it, and each toolbar
  // reflows to that width instead of the stage's.
  await menu.locator('.kui-popup-menu__trigger').click();
  const phoneItem = menu.locator('[data-viewport-choice="phone"]');
  await expect(phoneItem).toBeVisible();
  await expect(menu.locator('[data-viewport-choice=""]')).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.screenshot({
    path: testInfo.outputPath('KF-8J8TAK-menu-1440.png'),
    animations: 'disabled',
  });
  await phoneItem.click();
  await expect(stage).toHaveAttribute('data-viewport-preset', 'phone');
  await expect(page.locator('.catalog-log')).toHaveText('Viewport: Phone');
  const phone = await frame.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const toolbars = Array.from(
      node.querySelectorAll<HTMLElement>('[data-component="toolbar"]'),
    );
    const style = window.getComputedStyle(node);
    return {
      width: box.width,
      // The canvas inset sits inside the frame, as it would in a 390px window.
      specimenWidth:
        node.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight),
      containerType: window.getComputedStyle(node).containerType,
      toolbars: toolbars.length,
      inside: toolbars.every((toolbar) => {
        const own = toolbar.getBoundingClientRect();
        return own.left >= box.left - 0.5 && own.right <= box.right + 0.5;
      }),
    };
  });
  expect(phone).toEqual({
    width: 390,
    specimenWidth: 358,
    containerType: 'inline-size',
    toolbars: expect.any(Number),
    inside: true,
  });
  expect(phone.toolbars).toBeGreaterThan(0);
  await page.screenshot({
    path: testInfo.outputPath('KF-8J8TAK-phone-1440.png'),
    animations: 'disabled',
  });

  // The choice survives a reload (the demo persists display preferences).
  await page.reload();
  await expect(stage).toHaveAttribute('data-viewport-preset', 'phone');

  // Desktop Web in a narrower window: the frame keeps 1280px and the work
  // area scrolls it sideways rather than squeezing it.
  await page.setViewportSize({ width: 900, height: 800 });
  await choose('desktop-web');
  await expect(stage).toHaveAttribute('data-viewport-preset', 'desktop-web');
  expect(
    await frame.evaluate((node) => node.getBoundingClientRect().width),
  ).toBe(1280);
  const scroller = page.locator(scrollerSelector);
  const scroll = await scroller.evaluate((node) => {
    node.scrollLeft = node.scrollWidth;
    return {
      overflows: node.scrollWidth > node.clientWidth,
      scrolled: node.scrollLeft > 0,
    };
  });
  expect(scroll).toEqual({ overflows: true, scrolled: true });
  await page.screenshot({
    path: testInfo.outputPath('KF-8J8TAK-desktop-web-900.png'),
    animations: 'disabled',
  });

  // Fill Stage restores the ordinary canvas.
  await choose('');
  await expect(stage).not.toHaveAttribute('data-viewport-preset');
  await expect(frame).toHaveCount(0);
  await expect(page.locator('.catalog-log')).toHaveText('Viewport: Fill Stage');
});
