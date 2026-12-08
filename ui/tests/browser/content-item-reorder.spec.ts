import { expect, test } from '@playwright/test';

test('moves selected milestone cards by keyboard while preserving nested actions', async ({
  page,
}) => {
  await page.goto('/?component=content-item');
  const grid = page.getByRole('grid', { name: 'Milestones', exact: true });
  const rows = grid.getByRole('row');
  const review = grid.getByRole('row', { name: 'Accessibility Review' });
  const docs = grid.getByRole('row', { name: 'Documentation' });
  const locked = grid.getByRole('row', { name: 'API Freeze' });
  const action = review.getByRole('button', { name: 'Open Milestone' });
  await expect(locked).toBeDisabled();
  await expect(locked).toHaveAttribute('draggable', 'false');
  await expect(locked).not.toHaveAttribute('aria-keyshortcuts');
  await expect(review).toHaveAttribute(
    'aria-keyshortcuts',
    'Alt+Shift+ArrowUp Alt+Shift+ArrowDown',
  );

  await review.press('Enter');
  await docs.press('Shift+Enter');
  await expect(review).toHaveAttribute('aria-selected', 'true');
  await expect(docs).toHaveAttribute('aria-selected', 'true');

  await action.press('Alt+Shift+ArrowUp');
  await expect(rows).toHaveText([
    /Release Candidate/,
    /Accessibility Review/,
    /Documentation/,
    /API Freeze/,
  ]);
  await action.press('Enter');
  await expect(page.locator('.catalog-log')).toHaveText('Milestone opened');
  await expect(review).toHaveAttribute('aria-selected', 'true');
  await expect(docs).toHaveAttribute('aria-selected', 'true');

  await review.press('Alt+Shift+ArrowUp');
  await expect(rows).toHaveText([
    /Accessibility Review/,
    /Documentation/,
    /Release Candidate/,
    /API Freeze/,
  ]);
  await expect(review).toBeFocused();
  await expect(docs).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Moved review, docs before release',
  );
});

for (const width of [1280, 390]) {
  test(`drags selected milestone cards and paints the insertion at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=content-item');
    const grid = page.getByRole('grid', { name: 'Milestones', exact: true });
    const rows = grid.getByRole('row');
    const release = grid.getByRole('row', { name: 'Release Candidate' });
    const review = grid.getByRole('row', { name: 'Accessibility Review' });
    const docs = grid.getByRole('row', { name: 'Documentation' });

    await release.press('Enter');
    await review.press('Shift+Enter');
    await expect(release).toHaveAttribute('aria-selected', 'true');
    await expect(review).toHaveAttribute('aria-selected', 'true');
    await grid.scrollIntoViewIfNeeded();
    const from = (await release.boundingBox())!;
    const to = (await docs.boundingBox())!;
    const start = { x: from.x + from.width / 2, y: from.y + 6 };
    const end = { x: to.x + to.width / 2, y: to.y + to.height - 6 };

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.move(end.x + 1, end.y);
    await expect(release).toHaveCSS('opacity', '0.55');
    await expect(review).toHaveCSS('opacity', '0.55');
    await expect(docs).toHaveAttribute('data-drop-position', 'after');
    const line = await docs.evaluate((card) => {
      const style = globalThis.getComputedStyle(card, '::after');
      return { height: style.height, color: style.backgroundColor };
    });
    expect(line.height).toBe('2px');
    expect(line.color).not.toBe('rgba(0, 0, 0, 0)');
    if (testInfo.project.name === 'chromium') {
      await grid.screenshot({
        animations: 'disabled',
        path: testInfo.outputPath(`KF-74KN6X-card-drag-${width}.png`),
      });
    }

    await page.mouse.up();
    await expect(rows).toHaveText([
      /Documentation/,
      /Release Candidate/,
      /Accessibility Review/,
      /API Freeze/,
    ]);
    await expect(
      grid.locator('[data-dragging], [data-drop-position]'),
    ).toHaveCount(0);
    await expect(page.locator('.catalog-log')).toHaveText(
      'Dragged release, review after docs',
    );
  });
}
