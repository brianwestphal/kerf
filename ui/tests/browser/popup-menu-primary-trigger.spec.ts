import { expect, type Locator, type Page, test } from '@playwright/test';

import { contrastRatio } from '../../evaluator/index.mjs';
import { animationsSettled } from '../helpers/animations-settled.js';

async function openExample(page: Page) {
  await page.goto('/?component=popup-menu');
  const example = page.getByRole('region', { name: 'Primary Toolbar Menu' });
  const trigger = example.getByRole('button', { name: 'Share Feedback' });
  await trigger.scrollIntoViewIfNeeded();
  return { example, trigger };
}

async function triggerColors(trigger: Locator) {
  return trigger.evaluate((element) => {
    const style = window.getComputedStyle(element);
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 1;
    const context = canvas.getContext('2d')!;
    context.fillStyle = style.color;
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = style.backgroundColor;
    context.fillRect(1, 0, 1, 1);
    const pixels = context.getImageData(0, 0, 2, 1).data;
    return {
      text: [...pixels.slice(0, 3)],
      fill: [...pixels.slice(4, 7)],
      alpha: pixels[7],
    };
  });
}

test('a primary action stays at the end of a wrapping footer and restores focus', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  const { example, trigger } = await openExample(page);
  const viewport = example.locator('[data-catalog-example-viewport]');
  const title = example.getByText('Project Feedback');
  const trailing = example.locator('.kui-toolbar__trailing');
  const menu = example.getByRole('menu', { name: 'Share Feedback' });
  const first = menu.getByRole('menuitem', { name: 'Report a Problem' });
  const widths: number[] = [];

  for (const width of [500, 245]) {
    await viewport.evaluate((element, size) => {
      element.style.width = `${size}px`;
    }, width);
    const triggerBox = (await trigger.boundingBox())!;
    const titleBox = (await title.boundingBox())!;
    const trailingBox = (await trailing.boundingBox())!;
    widths.push(triggerBox.width);
    expect(
      Math.abs(
        trailingBox.x + trailingBox.width - triggerBox.x - triggerBox.width,
      ),
    ).toBeLessThan(12);
    if (width === 500) {
      expect(triggerBox.y).toBeLessThan(titleBox.y + titleBox.height);
      expect(triggerBox.x).toBeGreaterThan(titleBox.x + titleBox.width);
    } else {
      expect(triggerBox.y).toBeGreaterThan(titleBox.y + titleBox.height);
    }
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Shift');
    await trigger.focus();
    await trigger.press(width === 500 ? 'Enter' : 'ArrowDown');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toBeFocused();
    const menuBox = (await menu.boundingBox())!;
    expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(triggerBox.y + 0.5);
    expect(menuBox.x + menuBox.width).toBeCloseTo(
      triggerBox.x + triggerBox.width,
      0,
    );
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveCSS('outline-width', '3px');
    if (testInfo.project.name === 'chromium') {
      await animationsSettled(page);
      await viewport.screenshot({
        path: testInfo.outputPath(`primary-toolbar-${width}.png`),
      });
    }
  }
  expect(widths[0]).toBeCloseTo(widths[1]!, 0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the primary PopupMenu trigger stays readable in ${colorScheme} theme`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme });
    const { example, trigger } = await openExample(page);
    const disabled = page.getByRole('button', { name: 'Feedback Unavailable' });
    const idle = await triggerColors(trigger);
    expect(idle.fill[2]).toBeGreaterThan(idle.fill[0]!);
    await trigger.hover();
    await animationsSettled(page);
    const hover = await triggerColors(trigger);
    expect(hover.fill).not.toEqual(idle.fill);
    await page.mouse.down();
    await animationsSettled(page);
    const pressed = await triggerColors(trigger);
    expect(pressed.fill).not.toEqual(hover.fill);
    await page.mouse.up();
    const menu = example.getByRole('menu', { name: 'Share Feedback' });
    await expect(menu).toBeVisible();
    await page.mouse.move(0, 0);
    await animationsSettled(page);
    const expanded = await triggerColors(trigger);
    expect(expanded.fill).toEqual(pressed.fill);
    if (testInfo.project.name === 'chromium' && colorScheme === 'dark') {
      const toolbarBox = (await example.locator('footer').boundingBox())!;
      const menuBox = (await menu.boundingBox())!;
      await page.screenshot({
        path: testInfo.outputPath('primary-toolbar-dark-open.png'),
        clip: {
          x: menuBox.x - 8,
          y: menuBox.y - 8,
          width: toolbarBox.x + toolbarBox.width - menuBox.x + 8,
          height: toolbarBox.y + toolbarBox.height - menuBox.y + 16,
        },
      });
    }
    await page.keyboard.press('Escape');
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveCSS('opacity', '1');
    const unavailable = await triggerColors(disabled);
    expect(unavailable.fill).not.toEqual(idle.fill);
    for (const colors of [idle, hover, pressed, expanded, unavailable]) {
      expect(colors.alpha).toBe(255);
      expect(contrastRatio(colors.text, colors.fill)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
}

test('forced colors distinguish focus, open and disabled primary triggers', async ({
  page,
  browserName,
}, testInfo) => {
  test.skip(
    browserName !== 'chromium',
    'Forced colors emulation requires Chromium.',
  );
  await page.emulateMedia({ forcedColors: 'active' });
  const { example, trigger } = await openExample(page);
  const idle = await triggerColors(trigger);
  await page.keyboard.press('Shift');
  await trigger.focus();
  await expect(trigger).toHaveCSS('outline-width', '3px');
  await trigger.press('Space');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await animationsSettled(page);
  const expanded = await triggerColors(trigger);
  expect(expanded.fill).not.toEqual(idle.fill);
  expect(contrastRatio(expanded.text, expanded.fill)).toBeGreaterThanOrEqual(
    4.5,
  );
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await animationsSettled(page);
  await example.locator('[data-catalog-example-viewport]').screenshot({
    path: testInfo.outputPath('primary-toolbar-forced-colors.png'),
  });
  const disabled = page.getByRole('button', { name: 'Feedback Unavailable' });
  await expect(disabled).toBeDisabled();
  expect((await triggerColors(disabled)).text).not.toEqual(idle.text);
});
