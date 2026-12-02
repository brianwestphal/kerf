import { platform } from 'node:os';

import { expect, test } from '@playwright/test';

test('centers five full-sized actions on every line of a filled group', async ({
  browserName,
  page,
}, testInfo) => {
  await page.goto('/?component=toolbar-control-group');
  // macOS WebKit can skip buttons on plain Tab. Option+Tab includes them.
  const tabKey =
    browserName === 'webkit' && platform() === 'darwin' ? 'Alt+Tab' : 'Tab';
  const names = ['Pin', 'Star', 'Share', 'Compare', 'Settings'];
  const controlWidths: number[][] = [];
  const example = page.getByRole('region', { name: 'Centered Actions' });
  const viewport = example.locator('[data-catalog-example-viewport]');
  const rail = example.getByRole('group', { name: 'File Actions' });
  const buttons = rail.getByRole('button');
  await expect(buttons).toHaveCount(names.length);

  for (const [width, rowCount] of [
    [272, 1],
    [180, 2],
  ] as const) {
    if (width === 180)
      await viewport.evaluate((element) => {
        element.style.width = '180px';
      });

    const geometry = await rail.evaluate((group) => ({
      frame: group.getBoundingClientRect().toJSON(),
      controls: [...group.querySelectorAll('button')].map((button) =>
        button.getBoundingClientRect().toJSON(),
      ),
    }));
    const expectedCenter = geometry.frame.x + geometry.frame.width / 2;
    expect(geometry.frame.width).toBeCloseTo(width, 0);
    const rowOffsets = new Set(
      geometry.controls.map((box) => Math.round(box.y)),
    );
    expect(rowOffsets.size).toBe(rowCount);
    for (const offset of rowOffsets) {
      const row = geometry.controls.filter(
        (box) => Math.round(box.y) === offset,
      );
      const leading = Math.min(...row.map((box) => box.left));
      const trailing = Math.max(...row.map((box) => box.right));
      expect((leading + trailing) / 2).toBeCloseTo(expectedCenter, 0);
    }
    controlWidths.push(geometry.controls.map((box) => box.width));
    await expect(buttons.first()).toHaveAccessibleName(names[0]);
    await buttons.first().focus();
    for (const [index, name] of names.entries()) {
      const button = buttons.nth(index);
      await expect(button).toHaveAccessibleName(name);
      await expect(button).toBeFocused();
      if (index < names.length - 1) await page.keyboard.press(tabKey);
    }
    await rail.screenshot({
      path: testInfo.outputPath(`toolbar-${width}.png`),
    });
  }

  expect(controlWidths[1]).toEqual(controlWidths[0]);
});
