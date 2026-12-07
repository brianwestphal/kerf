import { expect, test } from '@playwright/test';

test('ListHeader title action controls rows without disclosure semantics', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/?component=list-header');
    const example = page.locator('[data-demo-list-header-title-action]');
    const title = example.getByRole('heading', { level: 3 });
    const button = title.getByRole('button', {
      name: 'Hide all Demo AI Shells',
    });
    const trailing = example.getByRole('button', { name: 'Add Demo AI Shell' });
    const rows = example.getByText('Design shell');

    await expect(button).toBeVisible();
    const labelInset = await button.evaluate((element) => {
      const label = element.querySelector('span');
      return label
        ? label.getBoundingClientRect().left -
            element.getBoundingClientRect().left
        : Infinity;
    });
    expect(labelInset).toBeLessThan(10);
    await expect(button).not.toHaveAttribute('aria-expanded');
    await expect(
      example.locator('[data-component="disclosure-arrow"]'),
    ).toHaveCount(0);
    await expect(rows).toBeVisible();
    for (const direction of ['ltr', 'rtl'] as const) {
      const startOffsets = await example.evaluate((region, dir) => {
        region.setAttribute('dir', dir);
        const inlineStart = (box: DOMRect) =>
          dir === 'rtl' ? -box.right : box.left;
        return [
          'h2',
          '.kui-list-header__title-action > span',
          '.kui-list-item__label',
        ].map((selector) => {
          const node = region.querySelector(selector)!;
          const container = node.closest(
            '[data-component="list-header"], [data-component="list-item"]',
          )!;
          const range = document.createRange();
          range.selectNodeContents(node);
          return (
            inlineStart(range.getBoundingClientRect()) -
            inlineStart(container.getBoundingClientRect())
          );
        });
      }, direction);
      expect(startOffsets[1]).toBeCloseTo(startOffsets[0]!, 0);
      expect(startOffsets[1]).toBeCloseTo(startOffsets[2]!, 0);
    }
    await example.evaluate((region) => region.removeAttribute('dir'));
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(
      example.getByRole('button', { name: 'Show all Demo AI Shells' }),
    ).toBeFocused();
    await expect(rows).toBeHidden();
    await trailing.click();
    await expect(rows).toBeHidden();
    await example
      .getByRole('button', { name: 'Show all Demo AI Shells' })
      .click();
    await expect(rows).toBeVisible();

    await page.mouse.move(0, 0);

    if (testInfo.project.name === 'chromium')
      await example
        .locator('.kui-list')
        .first()
        .screenshot({
          path: testInfo.outputPath(`kf-3s0215-title-action-${width}.png`),
        });
  }
});
