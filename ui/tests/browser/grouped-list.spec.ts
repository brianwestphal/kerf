// KF-CQYM8J: List presentation="grouped" draws one rounded inset card of
// ListItem/ListActionRow rows. Row content starts 9px from the card's outer
// edge (1px border + 8px row padding), separators start on the label column
// past a leading icon (auto) or on the content edge (inset), a pressed row
// hides the separators on both sides, and focus rings stay inside the card.
import { expect, type Page, test } from '@playwright/test';

type RowGeometry = {
  contentFromCard: number;
  labelLeft: number;
  separatorLeft: number | null;
  separatorRight: number | null;
  separatorVisible: boolean;
  pressed: boolean;
};

async function measure(page: Page, marker: string) {
  return page.locator(`[${marker}] .kui-list`).evaluate((list) => {
    const card = list.getBoundingClientRect();
    const rows = [...list.children] as HTMLElement[];
    return {
      cardBorder: parseFloat(window.getComputedStyle(list).borderTopWidth),
      cardRadius: parseFloat(window.getComputedStyle(list).borderTopLeftRadius),
      rows: rows.map((row, index): RowGeometry => {
        const box = row.getBoundingClientRect();
        const first = (
          row.querySelector(
            '.kui-list-item__icon, .kui-list-action-row__icon, .kui-list-item__label, .kui-list-action-row__label',
          ) ?? row
        ).getBoundingClientRect();
        const label = (
          row.querySelector(
            '.kui-list-item__label, .kui-list-action-row__label',
          ) ?? row
        ).getBoundingClientRect();
        const before = window.getComputedStyle(row, '::before');
        const drawn =
          index > 0 &&
          before.content !== 'none' &&
          parseFloat(before.borderTopWidth) > 0;
        return {
          contentFromCard: first.left - card.left,
          labelLeft: label.left,
          separatorLeft: drawn ? box.left + parseFloat(before.left) : null,
          separatorRight: drawn ? box.right - parseFloat(before.right) : null,
          separatorVisible: drawn && before.visibility === 'visible',
          pressed:
            row.getAttribute('aria-pressed') === 'true' ||
            row.querySelector('[aria-pressed="true"]') !== null,
        };
      }),
      cardLeft: card.left,
      cardRight: card.right,
    };
  });
}

test('a grouped List seats its rows and separators on the card', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=list');

    const collection = await measure(page, 'data-demo-grouped-collection');
    expect(collection.cardBorder).toBe(1);
    expect(collection.cardRadius).toBeGreaterThan(0);
    expect(collection.rows.length).toBeGreaterThan(2);
    for (const [index, row] of collection.rows.entries()) {
      // 1px card border + 8px row padding.
      expect(row.contentFromCard, `row ${index}`).toBeCloseTo(9, 0);
      if (index === 0) continue;
      // auto with leading icons: the separator starts on the label column
      // and runs to the card's inner edge.
      expect(row.separatorLeft!, `row ${index}`).toBeCloseTo(row.labelLeft, 0);
      expect(row.separatorRight!).toBeCloseTo(collection.cardRight - 1, 0);
      const previous = collection.rows[index - 1]!;
      expect(row.separatorVisible, `row ${index}`).toBe(
        !row.pressed && !previous.pressed,
      );
    }

    // inset with no leading media: every separator starts on the content
    // edge, past the card border and the row padding.
    const settings = await measure(page, 'data-demo-grouped-settings');
    for (const [index, row] of settings.rows.entries()) {
      expect(row.contentFromCard, `settings row ${index}`).toBeCloseTo(9, 0);
      if (index === 0) continue;
      expect(row.separatorLeft!).toBeCloseTo(settings.cardLeft + 9, 0);
      expect(row.separatorVisible).toBe(true);
    }
  }
});

test('a grouped row reports its selection and keeps its focus ring inside the card', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=list');
  const list = page.locator('[data-demo-grouped-choice] .kui-list');
  const rows = list.locator(':scope > .kui-list-item');
  const second = rows.nth(1);
  // Before any pointer input, programmatic focus after a key press shows
  // the ring in every engine (WebKit does not Tab to buttons on macOS).
  await page.keyboard.press('Shift');
  await second.focus();
  await expect(second).toBeFocused();
  expect(await second.evaluate((row) => row.matches(':focus-visible'))).toBe(
    true,
  );
  const ring = await second.evaluate((row) => {
    const style = window.getComputedStyle(row);
    return {
      offset: parseFloat(style.outlineOffset),
      width: parseFloat(style.outlineWidth),
    };
  });
  // The ring is drawn inside the row (offset + width <= 0), so the card's
  // clip never cuts it.
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.offset + ring.width).toBeLessThanOrEqual(0);

  await second.click();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.nth(0)).toHaveAttribute('aria-pressed', 'false');

  const last = rows.last();
  const corners = await last.evaluate((row) => {
    const style = window.getComputedStyle(row);
    return parseFloat(style.borderBottomLeftRadius);
  });
  expect(corners).toBeGreaterThan(0);
});

test('a grouped List draws a single separator per row in forced colors', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'forced colors emulation is Chromium-only',
  );
  await page.emulateMedia({ forcedColors: 'active' });
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=list');
  const styles = await page
    .locator('[data-demo-grouped-collection] .kui-list')
    .evaluate((list) =>
      [...list.children].map((row) => {
        const style = window.getComputedStyle(row);
        return {
          border: parseFloat(style.borderTopWidth),
          pressed: row.getAttribute('aria-pressed') === 'true',
          outline: style.outlineStyle,
        };
      }),
    );
  for (const row of styles) {
    expect(row.border).toBe(0);
    if (row.pressed) expect(row.outline).toBe('solid');
  }
});

test('grouped List captures', async ({ page }, testInfo) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    for (const width of [1100, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?component=list');
      for (const name of ['collection', 'choice', 'settings']) {
        const example = page.locator(`[data-demo-grouped-${name}]`);
        await example.scrollIntoViewIfNeeded();
        await example.screenshot({
          path: testInfo.outputPath(
            `KF-CQYM8J-grouped-${name}-${colorScheme}-${width}.png`,
          ),
        });
      }
    }
  }
});

// KF-JN5PSE: static rows that hold live switches reorder as whole rows; the
// switches keep their own keys and the highlight follows the first row.
test('static grouped rows reorder by keyboard while their switches keep their keys', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=list');
  const example = page.locator('[data-demo-grouped-reorder]');
  await example.scrollIntoViewIfNeeded();
  const rows = example.locator('.kui-list > .kui-list-item');
  const order = () =>
    rows.evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).dataset.itemId),
    );
  await expect.poll(order).toEqual(['mentions', 'assignments', 'status']);
  await expect(rows.first()).toHaveAttribute('data-highlighted', 'true');

  // The row itself is the focus stop that moves.
  const mentions = example.locator('[data-item-id="mentions"]');
  await page.keyboard.press('Shift');
  await mentions.focus();
  await page.keyboard.press('Alt+Shift+ArrowDown');
  await expect.poll(order).toEqual(['assignments', 'mentions', 'status']);
  await expect(mentions).toBeFocused();
  await expect(rows.first()).toHaveAttribute('data-highlighted', 'true');
  await expect(mentions).not.toHaveAttribute('data-highlighted', 'true');

  // The switch keeps its own keys: Alt+Shift+Arrow on it moves nothing, and
  // Space toggles it.
  const toggle = mentions.getByRole('switch', { name: 'Mentions' });
  await toggle.focus();
  await page.keyboard.press('Alt+Shift+ArrowDown');
  await expect.poll(order).toEqual(['assignments', 'mentions', 'status']);
  await expect(toggle).toBeChecked();
  await page.keyboard.press('Space');
  await expect(toggle).not.toBeChecked();
  await expect.poll(order).toEqual(['assignments', 'mentions', 'status']);

  // A pointer drag from the row surface (not its switch) moves it too.
  const status = example.locator('[data-item-id="status"]');
  await status.dragTo(rows.first(), {
    sourcePosition: { x: 24, y: 12 },
    targetPosition: { x: 24, y: 4 },
  });
  await expect.poll(order).toEqual(['status', 'assignments', 'mentions']);
  await expect(toggle).not.toBeChecked();

  await example.screenshot({
    path: testInfo.outputPath('KF-JN5PSE-grouped-reorder-1100.png'),
  });
});
