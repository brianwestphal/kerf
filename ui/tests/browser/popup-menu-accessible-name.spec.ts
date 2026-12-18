import { expect, test } from '@playwright/test';

// PopupMenu names each menu panel (role="menu") from the label it already
// knows: the root menu from its trigger, a submenu from its item. These
// checks query the accessibility tree by name.
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/?component=popup-menu');
});

test('an icon-only trigger names its open menu', async ({ page }) => {
  const demo = page.locator('[data-demo="popup-menu"]');
  const sort = demo.locator('[data-component="popup-menu"]').first();
  await sort.getByRole('button', { name: 'Sort Tickets' }).click();
  const menu = sort.getByRole('menu', { name: 'Sort Tickets', exact: true });
  await expect(menu).toBeVisible();
});

test('a text trigger and its submenu name their open menus', async ({
  page,
}) => {
  const demo = page.locator('[data-demo="popup-menu"]');
  const decide = demo
    .locator('[data-component="popup-menu"][data-trigger="button"]')
    .filter({ has: page.locator('[data-submenu]') });
  await decide.getByRole('button', { name: 'Decide' }).focus();
  await page.keyboard.press('Enter');
  const menu = decide.getByRole('menu', { name: 'Decide', exact: true });
  await expect(menu).toHaveCount(1);
  await expect(menu).toBeVisible();

  const item = decide.getByRole('menuitem', { name: 'Decide', exact: true });
  await expect(item).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(decide.locator('[data-decision="approve"]')).toBeFocused();
  // The submenu is named by its parent item, alongside the top-level menu.
  await expect(
    decide.getByRole('menu', { name: 'Decide', exact: true }),
  ).toHaveCount(2);
});

test('a context menu and its submenu are named', async ({ page }) => {
  const demo = page.locator('[data-demo="popup-menu"]');
  const context = demo.locator('[data-popup-context-menu]');
  await demo.locator('[data-popup-menu-context-target]').click({
    button: 'right',
  });
  await expect(
    context.locator(':scope > .kui-popup-menu__context-anchor'),
  ).toHaveAttribute('aria-expanded', 'true');
  const menu = context.getByRole('menu', {
    name: 'Demand Actions',
    exact: true,
  });
  await expect(menu).toBeVisible();
  await expect(page.getByRole('menu', { name: 'Demand Actions' })).toHaveCount(
    1,
  );

  await context.getByRole('menuitem', { name: 'More Actions' }).hover();
  const submenu = context.getByRole('menu', {
    name: 'More Actions',
    exact: true,
  });
  await expect(submenu).toBeVisible();
  await expect(
    context.getByRole('menuitem', { name: 'Copy Reference' }),
  ).toBeVisible();
});

for (const width of [390, 760, 1280]) {
  test(`a toolbar can own a PopupMenu focus ring at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 800 });
    const toolbar = page.locator(
      '[data-component="toolbar"][aria-label="Sort Focus Ring"]',
    );
    const trigger = toolbar.getByRole('button', { name: 'Group Outline Sort' });
    const control = toolbar.getByRole('button', {
      name: 'Trigger Outline Sort',
    });
    const groups = toolbar.locator('.kui-toolbar-control-group');
    const group = groups.filter({
      has: page.getByRole('button', { name: 'Group Outline Sort' }),
    });
    await expect(toolbar.locator('[data-toolbar-zone="leading"]')).toHaveCSS(
      'overflow',
      'visible',
    );
    await control.focus();
    await expect(control).toHaveCSS('outline-style', 'solid');
    await expect(
      groups.filter({
        has: page.getByRole('button', { name: 'Trigger Outline Sort' }),
      }),
    ).toHaveCSS('outline-style', 'none');
    if (width === 1280)
      await toolbar.screenshot({
        path: testInfo.outputPath(`KF-MV6ZJN-default-${width}.png`),
        animations: 'disabled',
      });

    await trigger.focus();
    const expectOuterRing = async () => {
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveCSS('outline-style', 'none');
      await expect(group).toHaveCSS('outline-style', 'solid');
      await expect(group).toHaveCSS('outline-width', '3px');
      await expect(group).toHaveCSS('outline-offset', '1px');
    };
    await expectOuterRing();
    if (width === 1280) {
      await page.setViewportSize({ width: 390, height: 800 });
      await expectOuterRing();
      await page.setViewportSize({ width, height: 800 });
      await expectOuterRing();
    }
    const measure = (element: Element) => {
      const { width, height, x, y } = element.getBoundingClientRect();
      return {
        width,
        height,
        x,
        y,
        radius: globalThis.getComputedStyle(element).borderTopLeftRadius,
      };
    };
    const outer = await group.evaluate(measure);
    expect(outer).toMatchObject({ width: 44, height: 44, radius: '22px' });
    expect(await trigger.evaluate(measure)).toEqual({
      width: 40,
      height: 40,
      x: outer.x + 2,
      y: outer.y + 2,
      radius: '20px',
    });
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'Group Outline Sort' });
    const current = menu.getByRole('menuitemradio', {
      name: 'Recently Updated',
      checked: true,
    });
    await expect(current).toBeFocused();
    await expect(group).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expectOuterRing();
    await toolbar.screenshot({
      path: testInfo.outputPath(`KF-MV6ZJN-escape-${width}.png`),
      animations: 'disabled',
    });

    await toolbar.evaluate((element) => {
      element.addEventListener(
        'kui-menu-select',
        (event) => {
          element.dataset.selected = (
            event as CustomEvent<{ value: string }>
          ).detail.value;
        },
        { once: true },
      );
    });
    await page.keyboard.press('Enter');
    await expect(current).toBeFocused();
    await menu.screenshot({
      path: testInfo.outputPath(`KF-MV6ZJN-open-${width}.png`),
      animations: 'disabled',
    });
    await page.keyboard.press('Enter');
    await expect(toolbar).toHaveAttribute('data-selected', 'recent');
    await expect(menu).toBeHidden();
    await expectOuterRing();
    await toolbar.screenshot({
      path: testInfo.outputPath(`KF-MV6ZJN-selected-${width}.png`),
      animations: 'disabled',
    });

    // KF-FNRNAF: the trigger names and draws the current sort, so a new
    // choice re-keys and replaces the closed menu; its trigger keeps focus.
    const before = await group
      .locator('.kui-popup-menu')
      .getAttribute('data-key');
    await page.keyboard.press('Enter');
    await expect(current).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(menu).toBeHidden();
    await expect(group.locator('.kui-popup-menu')).not.toHaveAttribute(
      'data-key',
      before!,
    );
    await expect(
      toolbar.getByRole('button', { name: 'Group Outline Sort: Priority' }),
    ).toBeFocused();
    await expect(
      trigger.locator('[data-lucide="arrow-down-wide-narrow"]'),
    ).toHaveCount(1);
    await expectOuterRing();
    await toolbar.screenshot({
      path: testInfo.outputPath(`KF-FNRNAF-replaced-${width}.png`),
      animations: 'disabled',
    });

    // A pointer choice keeps it too.
    await trigger.click();
    await menu.getByRole('menuitemradio', { name: 'Recently Updated' }).click();
    await expect(menu).toBeHidden();
    await expect(
      toolbar.getByRole('button', {
        name: 'Group Outline Sort: Recently Updated',
      }),
    ).toBeFocused();
  });
}

for (const width of [390, 760, 1280]) {
  test(`record commands announce the secondary line and status at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 850 });
    const trigger = page.getByRole('button', { name: 'Recent Tickets' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'Recent Tickets' });
    const item = menu.getByRole('menuitem', { name: 'KF-104', exact: true });
    await expect(item).toHaveAccessibleDescription(
      'Keep the active project visible when the navigation panel opens. Draft',
    );
    const title = item.getByText(
      'Keep the active project visible when the navigation panel opens',
      { exact: true },
    );
    await expect(title).toHaveCount(1);
    await expect(title).toBeVisible();
    const badge = item.getByText('Draft', { exact: true });
    await expect(badge).toHaveCount(1);
    await expect(badge).toBeVisible();
    await expect(
      menu.getByRole('menuitem', { name: 'KF-101', exact: true }),
    ).toHaveAccessibleDescription('Remember the last selected workspace');
    const layout = await item.evaluate((element) => {
      const label = element
        .querySelector('.kui-popup-menu__item-label')!
        .getBoundingClientRect();
      const desc = element
        .querySelector('.kui-popup-menu__description')!
        .getBoundingClientRect();
      const details = element
        .querySelector('.kui-popup-menu__details')!
        .getBoundingClientRect();
      return {
        stacked: desc.top >= label.bottom - 1,
        fits: desc.right <= details.left + 1,
        overflow: element.scrollWidth - element.clientWidth,
      };
    });
    expect(layout).toEqual({ stacked: true, fits: true, overflow: 0 });
    await menu.screenshot({
      path: testInfo.outputPath(`KF-BTGT3H-records-${width}.png`),
      animations: 'disabled',
    });
    await page.keyboard.press('End');
    await page.keyboard.press('k');
    await expect(item).toBeFocused();
    const root = page
      .locator('[data-component="popup-menu"]')
      .filter({ has: trigger });
    await root.evaluate((element) => {
      element.addEventListener(
        'kui-menu-select',
        (event) => {
          element.dataset.selected = (
            event as CustomEvent<{ value: string }>
          ).detail.value;
        },
        { once: true },
      );
    });
    await page.keyboard.press('Enter');
    await expect(root).toHaveAttribute('data-selected', 'KF-104');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
