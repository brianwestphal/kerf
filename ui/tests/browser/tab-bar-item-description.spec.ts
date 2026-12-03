import { expect, test } from '@playwright/test';

test('a mixed tab strip keeps the existing heights and aligns both label lines', async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=tabs');
    const bar = page.getByRole('tablist', { name: 'Mixed Project Tabs' });
    const remote = bar.getByRole('tab', { name: 'Remote Docs', exact: true });
    await expect(remote).toHaveAccessibleDescription('Build Mac Workspace');
    await expect(
      bar.getByRole('tab', { name: 'Local Project' }),
    ).not.toHaveAttribute('aria-description');
    const tabs = await bar.locator('.kui-tab-bar-item').evaluateAll((items) =>
      items.map((item) => {
        const frame = item.getBoundingClientRect();
        const name = item.querySelector('.kui-tab-bar-item__name')!;
        const detail = item.querySelector<HTMLElement>(
          '.kui-tab-bar-item__description-text',
        );
        const box = detail?.getBoundingClientRect();
        return {
          height: frame.height,
          center: (frame.top + frame.bottom) / 2,
          aligned:
            box === undefined ||
            Math.abs(box.left - name.getBoundingClientRect().left) < 1,
          contained:
            box === undefined ||
            (box.top >= frame.top && box.bottom <= frame.bottom),
          quieter:
            !detail ||
            parseFloat(window.getComputedStyle(detail).fontSize) <
              parseFloat(window.getComputedStyle(name).fontSize),
          clipped: !!detail && detail.scrollWidth > detail.clientWidth,
        };
      }),
    );
    expect(tabs.map((tab) => tab.height)).toEqual([40, 40, 32]);
    for (const tab of tabs) {
      expect(Math.abs(tab.center - tabs[0]!.center)).toBeLessThan(1);
      expect(tab.aligned && tab.contained && tab.quieter).toBe(true);
    }
    if (width === 1280) expect(tabs[1]!.clipped).toBe(false);
    expect(tabs[2]!.clipped).toBe(true);
  }
});

test('hover titles both complete lines when just the description clips', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/?component=tabs');
  const bar = page.getByRole('tablist', { name: 'Mixed Project Tabs' });
  const tab = bar.getByRole('tab', { name: 'Atlas', exact: true });
  await expect(tab).toHaveAccessibleDescription('Remote Integration Workspace');
  expect(
    await tab
      .locator('.kui-tab-bar-item__name')
      .evaluate((name) => name.scrollWidth <= name.clientWidth),
  ).toBe(true);
  await tab.hover();
  await expect(tab).toHaveAttribute(
    'title',
    'Atlas\nRemote Integration Workspace',
  );
  await tab.evaluate((node) =>
    node.parentElement!.style.removeProperty(
      '--kui-tab-bar-item-label-max-width',
    ),
  );
  await page.mouse.move(0, 0);
  await tab.hover();
  await expect(tab).not.toHaveAttribute('title');
});

test('dragging from a description reorders the same controlled tab', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/?component=application-tabs');
  const bar = page.getByRole('tablist', { name: 'Open Catalog Pages' });
  const original = bar.getByRole('tab', { name: 'Components', exact: true });
  await expect(original).toHaveAccessibleDescription('Local');
  const target = bar.getByRole('tab', { name: 'Design Guidance', exact: true });
  const targetBox = (await target.boundingBox())!;
  await original.locator('.kui-tab-bar-item__description-text').dragTo(target, {
    targetPosition: {
      x: Math.floor(targetBox.width * 0.8),
      y: Math.floor(targetBox.height / 2),
    },
  });
  await expect(bar.getByRole('tab').nth(1)).toHaveAccessibleName('Components');
  await expect(original).toHaveAccessibleDescription('Local');
  await expect(original).toHaveAttribute('aria-selected', 'true');
  await expect(original).toBeFocused();
});
