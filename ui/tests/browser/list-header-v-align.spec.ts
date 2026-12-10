// KF-6GT9QT: a heading ListHeader seats its label on its row's bottom edge, so
// a header with a trailing action keeps the same label-to-row rhythm as a
// plain one, and the action's 44px hit layer never reaches the next row.
// vAlign="middle" keeps the centered geometry.
import { expect, test } from '@playwright/test';

test('bottom-aligned headers keep one label-to-row rhythm with or without an action', async ({
  page,
  browserName,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=list-header');
    const example = page.locator('[data-demo-list-header-v-align]');
    await example.scrollIntoViewIfNeeded();
    const geometry = await example.evaluate((root) =>
      [
        ...root.querySelectorAll<HTMLElement>('.kui-list > .kui-list-header'),
      ].map((header) => {
        const title = header.querySelector('.kui-list-header__title')!;
        const label = title.firstElementChild!.getBoundingClientRect();
        const box = header.getBoundingClientRect();
        const next = header.nextElementSibling!.getBoundingClientRect();
        const action = header.querySelector('.kui-list-header__action');
        const hit = action && window.getComputedStyle(action, '::before');
        const actionBox = action?.getBoundingClientRect();
        return {
          vAlign: header.dataset.vAlign,
          labelToRow: next.top - label.bottom,
          labelTopSlack: label.top - box.top,
          // Hit tests just inside and just below the header's bottom edge.
          hitsInside:
            action &&
            actionBox &&
            action.contains(
              document.elementFromPoint(
                actionBox.left + actionBox.width / 2,
                box.bottom - 1,
              ),
            ),
          hitsBelow:
            action &&
            actionBox &&
            action.contains(
              document.elementFromPoint(
                actionBox.left + actionBox.width / 2,
                box.bottom + 1,
              ),
            ),
          hitHeight: hit ? parseFloat(hit.height) : undefined,
        };
      }),
    );
    const [plain, withAction, centered] = geometry;
    expect(plain!.vAlign).toBe('bottom');
    expect(withAction!.vAlign).toBe('bottom');
    expect(centered!.vAlign).toBe('middle');
    // The list's 8px gap plus the title's 1px border, with no centering slack.
    expect(plain!.labelToRow).toBeCloseTo(9, 0);
    expect(withAction!.labelToRow).toBeCloseTo(plain!.labelToRow, 0);
    // The override still centers the label in the 44px row.
    expect(centered!.labelToRow).toBeGreaterThan(plain!.labelToRow + 4);
    expect(centered!.labelTopSlack).toBeLessThan(plain!.labelTopSlack);
    // The hit layer stays a 44px target and ends on the header's bottom edge.
    expect(withAction!.hitHeight).toBeGreaterThanOrEqual(44);
    expect(withAction!.hitsInside).toBe(true);
    expect(withAction!.hitsBelow).toBe(false);

    const add = example.getByRole('button', { name: 'Add backup provider' });
    const box = (await add.boundingBox())!;
    // The top of the extended target, above the fitted square, still hits it.
    const hitPoint = { x: box.x + box.width / 2, y: box.y - 3 };
    expect(
      await add.evaluate(
        (button, point) =>
          button.contains(document.elementFromPoint(point.x, point.y)),
        hitPoint,
      ),
    ).toBe(true);
    await page.mouse.click(hitPoint.x, hitPoint.y);
    await expect(page.locator('body')).toContainText(
      'Add backup provider requested',
    );
    if (browserName === 'chromium') {
      await example.screenshot({
        path: testInfo.outputPath(`list-header-v-align-${width}.png`),
        animations: 'disabled',
      });
    }
  }
});
