import { expect, test } from '@playwright/test';

// Options in a listbox: clicking selects (app state), titles clip to their
// line budget, list rows round only at the section edges, cards are rounded,
// and a dimmed row restores on selection.
test('SummaryRow selects, clamps, and rounds by presentation', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto('/?component=summary-row');
    const list = page.getByRole('listbox', { name: 'Tickets' });
    const options = list.getByRole('option');
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    await options.nth(1).click();
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');

    const geometry = await list.evaluate((node) =>
      [...node.querySelectorAll<HTMLElement>('[role="option"]')].map((row) => {
        const style = window.getComputedStyle(row);
        const title = row.querySelector('.kui-summary-row__title')!;
        const titleStyle = window.getComputedStyle(title);
        const lineHeight = parseFloat(titleStyle.lineHeight);
        // The clamp box carries ring room as padding; count the text lines.
        const textHeight =
          title.getBoundingClientRect().height -
          parseFloat(titleStyle.paddingTop) -
          parseFloat(titleStyle.paddingBottom);
        return {
          top: parseFloat(style.borderTopLeftRadius),
          bottom: parseFloat(style.borderBottomLeftRadius),
          lines: Math.round(textHeight / lineHeight),
          opacity: style.opacity,
        };
      }),
    );
    expect(geometry[0]!.top).toBeGreaterThan(0);
    expect(geometry[0]!.bottom).toBe(0);
    expect(geometry[1]!.top + geometry[1]!.bottom).toBe(0);
    expect(geometry[2]!.bottom).toBeGreaterThan(0);
    for (const row of geometry) expect(row.lines).toBeLessThanOrEqual(2);
    expect(geometry[2]!.opacity).toBe('0.55');

    const card = page
      .getByRole('listbox', { name: 'Board Column' })
      .getByRole('option')
      .first();
    expect(
      await card.evaluate((node) =>
        parseFloat(window.getComputedStyle(node).borderBottomLeftRadius),
      ),
    ).toBeGreaterThan(0);
  }
});

test('SummaryRow compacts at 24rem without creating a query container', async ({
  page,
  browserName,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?component=summary-row');
    const list = page.getByRole('listbox', { name: 'Tickets', exact: true });
    const rows = list.getByRole('option');
    for (const row of await rows.all()) {
      await expect(row).toHaveCSS('container-type', 'normal');
      await expect(row.locator('.kui-summary-row__body')).toHaveCSS(
        'padding-inline-start',
        width > 390 ? '12px' : '8px',
      );
    }
    if (browserName === 'chromium') {
      await list.screenshot({
        path: testInfo.outputPath(`kf-5gwrvh-summary-rows-${width}.png`),
      });
    }

    if (width === 1100) {
      const row = rows.first();
      const body = row.locator('.kui-summary-row__body');
      // The row has a 1px border on each inline side.
      await row.evaluate((node: HTMLElement) => {
        node.style.inlineSize = 'calc(24rem + 2px)';
      });
      await expect(body).toHaveCSS('padding-inline-start', '8px');
      await row.evaluate((node: HTMLElement) => {
        node.style.inlineSize = 'calc(24rem + 3px)';
      });
      await expect(body).toHaveCSS('padding-inline-start', '12px');
    }
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`${colorScheme}: selection paint can move to the group while options stay selected`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?component=summary-row');

      const all = page.getByRole('region', { name: 'Ready for Review' });
      const some = page.getByRole('region', { name: 'Backlog' });
      await expect(all).toHaveAccessibleDescription('2 of 2 tickets selected');
      await expect(some).toHaveAccessibleDescription('1 of 3 tickets selected');
      await expect(all).not.toHaveAttribute('aria-selected');
      await expect(some).not.toHaveAttribute('aria-selected');
      const grouped = all.getByRole('listbox', { name: 'Review Queue' });
      await expect(grouped).toHaveAttribute('aria-multiselectable', 'true');
      await expect(grouped.getByRole('option', { selected: true })).toHaveCount(
        2,
      );
      const standard = page.getByRole('listbox', {
        name: 'Tickets',
        exact: true,
      });
      const unselectedPaint = await standard
        .getByRole('option', { selected: false })
        .first()
        .evaluate((node) => window.getComputedStyle(node).backgroundColor);
      const selectedPaint = await standard
        .getByRole('option', { selected: true })
        .evaluate((node) => window.getComputedStyle(node).backgroundColor);
      expect(unselectedPaint).not.toBe(selectedPaint);
      await expect(all).toHaveCSS('background-color', selectedPaint);
      const option = grouped.getByRole('option').first();
      await expect(option).toHaveCSS('background-color', unselectedPaint);
      await option.focus();
      await expect(option).toBeFocused();
      for (const [panel, border] of [
        [all, 'solid'],
        [some, 'dashed'],
      ] as const) {
        const style = await panel.evaluate((node) => {
          const edge = window.getComputedStyle(node, '::before');
          return {
            style: edge.borderTopStyle,
            width: edge.borderTopWidth,
            radius: edge.borderTopLeftRadius,
          };
        });
        expect(style.style).toBe(border);
        expect(style.width).toBe('1px');
        expect(parseFloat(style.radius)).toBeGreaterThan(0);
      }
    }
  });
}

test('a static diagnostic group keeps visual state while its nested action owns focus', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=summary-row');
    const group = page.getByRole('group', {
      name: 'Unreadable ticket diagnostic',
    });
    await expect(group).toHaveAttribute('data-selected', 'true');
    await expect(group).toHaveAttribute('data-rail', 'danger');
    await expect(group).toHaveAttribute('data-list-edge', 'only');
    await expect(group).not.toHaveAttribute('tabindex');
    await expect(group).not.toHaveAttribute('aria-selected');
    const open = group.getByRole('button', { name: 'Open' });
    await open.focus();
    await expect(open).toBeFocused();
    await expect(group).not.toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.catalog-log')).toHaveText(
      'More actions requested',
    );
    if (testInfo.project.name === 'chromium') {
      await group.screenshot({
        path: testInfo.outputPath(`summary-row-diagnostic-${width}.png`),
      });
    }
  }
});

test('row and card options keep native dragstart after a selection rerender', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto('/?component=summary-row');
    await page.evaluate(() => {
      document.addEventListener('dragstart', (event) => {
        document.body.dataset.dragSource =
          (event.target as HTMLElement)
            .closest('[data-item-id]')
            ?.getAttribute('data-item-id') ?? '';
      });
    });
    for (const [name, presentation] of [
      ['Tickets', 'row'],
      ['Board Column', 'card'],
    ] as const) {
      const options = page.getByRole('listbox', { name }).getByRole('option');
      const first = options.first();
      const second = options.nth(1);
      await expect(first).toHaveAttribute('data-presentation', presentation);
      await expect(first).toHaveAttribute('draggable', 'true');
      // wireSummaryRows keeps one Tab stop per listbox, on the selected row.
      await expect(
        page
          .getByRole('listbox', { name })
          .locator('[role="option"][tabindex="0"]'),
      ).toHaveCount(1);
      await expect(first).toHaveAttribute('data-item-id', 'KF-12');
      await second.click();
      await expect(second).toHaveAttribute('aria-selected', 'true');
      await expect(first).toHaveAttribute('draggable', 'true');
      await page.locator('body').evaluate((element) => {
        delete element.dataset.dragSource;
      });
      await first.dragTo(second);
      await expect(page.locator('body')).toHaveAttribute(
        'data-drag-source',
        'KF-12',
      );
      if (testInfo.project.name === 'chromium')
        await first.screenshot({
          path: testInfo.outputPath(
            `summary-row-draggable-${presentation}-${width}.png`,
          ),
        });
    }
  }
});

// KF-KZNNT2: a title past its line budget clamps with an ellipsis (a line
// clamp, not a bare max-height clip) in row and card form, the trailing meta
// still floats at the first line's end, and a short title is not clamped.
test('a long title clamps with an ellipsis while the trailing meta stays on its first line', async ({
  page,
}, testInfo) => {
  const long =
    ' Toolbar search overflows the trailing zone on narrow rails when the window is resized from wide to narrow and back again, clipping the final control and hiding its label behind the overflow menu for good';
  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto('/?component=summary-row');
    for (const [name, lines] of [
      ['Tickets', 2],
      ['Board Column', 4],
    ] as const) {
      const list = page.getByRole('listbox', { name });
      await expect(list.getByRole('option')).toHaveCount(3);
      const measured = await list.evaluate((node, text) => {
        const [first, second] =
          node.querySelectorAll<HTMLElement>('[role="option"]');
        const spans = first!.querySelectorAll(
          '.kui-summary-row__title-text > .kui-text',
        );
        spans[spans.length - 1]!.textContent = text;
        const measure = (row: HTMLElement) => {
          const title = row.querySelector<HTMLElement>(
            '.kui-summary-row__title',
          )!;
          const style = window.getComputedStyle(title);
          const lineHeight = parseFloat(style.lineHeight);
          // The text box: the clamp's border box less its ring-room padding.
          const outer = title.getBoundingClientRect();
          const box = {
            top: outer.top + parseFloat(style.paddingTop),
            right: outer.right - parseFloat(style.paddingRight),
            height:
              outer.height -
              parseFloat(style.paddingTop) -
              parseFloat(style.paddingBottom),
          };
          const trailing = row
            .querySelector('.kui-summary-row__trailing')!
            .getBoundingClientRect();
          return {
            clamp: style.webkitLineClamp,
            lines: Math.round(box.height / lineHeight),
            clipped: title.scrollHeight > title.clientHeight + 1,
            trailingTop: trailing.top - box.top,
            trailingEnd: box.right - trailing.right,
          };
        };
        return { long: measure(first!), short: measure(second!) };
      }, long);
      for (const row of [measured.long, measured.short]) {
        expect(row.clamp).toBe(String(lines));
        expect(Math.abs(row.trailingTop)).toBeLessThanOrEqual(2);
        expect(Math.abs(row.trailingEnd)).toBeLessThanOrEqual(1);
      }
      expect(measured.long.lines).toBe(lines);
      expect(measured.long.clipped).toBe(true);
      expect(measured.short.clipped).toBe(false);
    }
    if (testInfo.project.name !== 'firefox')
      await page.locator('[data-demo="summary-row"]').screenshot({
        path: testInfo.outputPath(
          `summary-row-clamp-${testInfo.project.name}-${width}.png`,
        ),
      });
  }
});

// KF-3WS7RR: a SummaryRow listbox is one Tab stop; Up/Down/Home/End move the
// focus ring without selecting, Enter and Space select, and an app keydown
// listener that calls preventDefault() first overrides Kerf's handling.
test('a SummaryRow listbox roves one Tab stop with arrow keys and selects with Enter and Space', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto('/?component=summary-row');
    const list = page.getByRole('listbox', { name: 'Tickets' });
    const options = list.getByRole('option');
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    await expect(list.locator('[role="option"][tabindex="0"]')).toHaveCount(1);
    await expect(options.nth(0)).toHaveAttribute('tabindex', '0');

    // Tab enters the listbox once, on the selected option, and leaves it on
    // the next Tab.
    await page.getByRole('listbox', { name: 'Tickets' }).evaluate((node) => {
      const before = document.createElement('button');
      before.id = 'before-tickets';
      before.textContent = 'Before';
      node.before(before);
    });
    await page.locator('#before-tickets').focus();
    await page.keyboard.press('Tab');
    await expect(options.nth(0)).toBeFocused();
    expect(
      await options
        .nth(0)
        .evaluate(
          (row) => window.getComputedStyle(row, '::after').outlineStyle,
        ),
    ).toBe('solid');
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(1)).toBeFocused();
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'false');
    await expect(options.nth(1)).toHaveAttribute('tabindex', '0');
    await expect(options.nth(0)).toHaveAttribute('tabindex', '-1');
    // The keyboard focus ring follows the arrow keys.
    expect(
      await options
        .nth(1)
        .evaluate(
          (row) => window.getComputedStyle(row, '::after').outlineStyle,
        ),
    ).toBe('solid');
    if (testInfo.project.name !== 'firefox')
      await list.screenshot({
        path: testInfo.outputPath(
          `summary-row-listbox-focus-${testInfo.project.name}-${width}.png`,
        ),
      });
    await page.keyboard.press('End');
    await expect(options.nth(2)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(options.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(options.nth(2)).toBeFocused();
    // Shift+Tab leaves the listbox in one step (no other option is a Tab
    // stop), and Tab comes back to the option last focused.
    await page.keyboard.press('Shift+Tab');
    expect(
      await list.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(false);
    await page.keyboard.press('Tab');
    await expect(options.nth(2)).toBeFocused();

    // An app listener on the option that prevents ArrowUp and Enter wins.
    await options.nth(2).evaluate((node: HTMLElement) => {
      node.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowUp' || event.key === 'Enter')
          event.preventDefault();
      });
    });
    await page.keyboard.press('ArrowUp');
    await expect(options.nth(2)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(options.nth(0)).toBeFocused();
  }
});

// KF-Q1F3FH: a focused SummaryRow draws its keyboard ring inside its own box
// (a solid outline at a negative offset on an overlay drawn after the rail),
// so a middle list row's neighbors, the section's rounded clip, and the
// leading rail never cover it, in row and card presentations.
test('a focused SummaryRow draws a solid focus ring inside its own box', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto('/?component=summary-row');
    for (const [name, presentation] of [
      ['Tickets', 'row'],
      ['Board Column', 'card'],
    ] as const) {
      const list = page.getByRole('listbox', { name });
      const options = list.getByRole('option');
      await expect(options).toHaveCount(3);
      await options.first().focus();
      await page.keyboard.press('ArrowDown');
      const middle = options.nth(1);
      await expect(middle).toBeFocused();
      await expect(middle).toHaveAttribute('data-presentation', presentation);
      const ring = await middle.evaluate((row) => {
        const style = window.getComputedStyle(row, '::after');
        return {
          position: style.position,
          inset: [style.top, style.right, style.bottom, style.left],
          style: style.outlineStyle,
          width: parseFloat(style.outlineWidth),
          offset: parseFloat(style.outlineOffset),
          pointer: style.pointerEvents,
        };
      });
      expect(ring.position).toBe('absolute');
      expect(ring.inset).toEqual(['0px', '0px', '0px', '0px']);
      expect(ring.style).toBe('solid');
      expect(ring.width).toBeGreaterThanOrEqual(2);
      // The ring's outer edge (offset + width) stays at or inside the
      // overlay's edge, so nothing outside the row can paint over or clip it.
      expect(ring.offset + ring.width).toBeLessThanOrEqual(0);
      expect(ring.pointer).toBe('none');
      // A blurred row draws no ring.
      await page.keyboard.press('Shift+Tab');
      expect(
        await middle.evaluate(
          (row) => window.getComputedStyle(row, '::after').content,
        ),
      ).toBe('none');
      await middle.focus();
      if (testInfo.project.name !== 'firefox')
        await list.screenshot({
          path: testInfo.outputPath(
            `summary-row-focus-ring-${presentation}-${testInfo.project.name}-${width}.png`,
          ),
        });
    }
  }
});

// KF-ETTYMK: a nested action inside the clamped title keeps its whole focus
// ring: the ring's rect (the button grown by outline width + offset) lies
// inside the title's clip rect (its padding box) in every engine.
test('a nested action in a SummaryRow title shows its whole focus ring', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=summary-row');
    const group = page.getByRole('group', {
      name: 'Unreadable ticket diagnostic',
    });
    const open = group.getByRole('button', { name: 'Open' });
    // Focus with no pointer interaction matches :focus-visible, so the ring
    // draws (WebKit's Tab skips buttons by default, so focus directly).
    await page.keyboard.press('Shift');
    await open.focus();
    await expect(open).toBeFocused();
    await expect(open).toHaveCSS('outline-style', 'solid');
    const fit = await open.evaluate((button) => {
      const style = window.getComputedStyle(button);
      const reach =
        parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      const b = button.getBoundingClientRect();
      const title = button.closest<HTMLElement>('.kui-summary-row__title')!;
      const t = title.getBoundingClientRect();
      const ts = window.getComputedStyle(title);
      // overflow: hidden clips at the padding box (inside the border).
      const clip = {
        top: t.top + parseFloat(ts.borderTopWidth),
        bottom: t.bottom - parseFloat(ts.borderBottomWidth),
        left: t.left + parseFloat(ts.borderLeftWidth),
        right: t.right - parseFloat(ts.borderRightWidth),
      };
      return {
        overflow: ts.overflowY,
        reach,
        top: b.top - reach - clip.top,
        bottom: clip.bottom - (b.bottom + reach),
        left: b.left - reach - clip.left,
        right: clip.right - (b.right + reach),
      };
    });
    expect(fit.overflow).toBe('hidden');
    expect(fit.reach).toBeGreaterThan(0);
    for (const side of [fit.top, fit.bottom, fit.left, fit.right])
      expect(side).toBeGreaterThanOrEqual(-0.5);
    if (testInfo.project.name !== 'firefox')
      await group.screenshot({
        path: testInfo.outputPath(
          `summary-row-nested-ring-${testInfo.project.name}-${width}.png`,
        ),
      });
  }
});

// KF-WC3YC4: titleLines={{ default, narrow }} follows the row's own inline
// size (a container query owned by Kerf), not the viewport.
test('SummaryRow uses its narrow title budget at 260px and follows a resize', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 1100 });
  await page.goto('/?component=summary-row');
  const measure = (row: Element) => {
    const title = row.querySelector('.kui-summary-row__title')!;
    const style = window.getComputedStyle(title);
    const text =
      title.getBoundingClientRect().height -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom);
    const inner = title.querySelector('.kui-summary-row__title-text')!;
    const lines = Math.round(text / parseFloat(style.lineHeight));
    const box = title.getBoundingClientRect();
    return {
      width: row.getBoundingClientRect().width,
      lines,
      clipped: inner.scrollHeight > text + 1,
      // KF-80F5MD: overflow clips at the padding box; it must end on the
      // last visible line, or the next line's top shows under the ellipsis.
      // (+ 0 folds a -0 rounding into 0.)
      clipBelowText:
        0 +
        Math.round(
          box.bottom -
            (box.top +
              parseFloat(style.paddingTop) +
              lines * parseFloat(style.lineHeight)),
        ),
    };
  };
  const example = (width: string) =>
    page.locator(`[data-demo-summary-row-lines="${width}"]`);
  const narrow = example('sidebar').getByRole('option');
  const wide = example('compact').getByRole('option');

  const narrowGeometry = await narrow.evaluate(measure);
  expect(narrowGeometry.width).toBeLessThanOrEqual(260);
  expect(narrowGeometry).toMatchObject({
    lines: 3,
    clipped: true,
    clipBelowText: 0,
  });
  const wideGeometry = await wide.evaluate(measure);
  expect(wideGeometry.width).toBeGreaterThan(260);
  expect(wideGeometry).toMatchObject({
    lines: 2,
    clipped: true,
    clipBelowText: 0,
  });
  for (const width of ['sidebar', 'compact'])
    await example(width).screenshot({
      path: testInfo.outputPath(`KF-WC3YC4-${width}.png`),
      animations: 'disabled',
    });

  // Narrow the wider list's frame in place: the same row switches budgets.
  await wide.evaluate((row) => {
    (row as HTMLElement & { kfIdentity?: boolean }).kfIdentity = true;
  });
  const frame = example('compact').locator('.kui-catalog-example__viewport');
  await frame.evaluate((node) => {
    (node as HTMLElement).style.width = '240px';
  });
  await expect.poll(() => wide.evaluate(measure)).toMatchObject({ lines: 3 });
  await frame.evaluate((node) => {
    (node as HTMLElement).style.width = '';
  });
  await expect.poll(() => wide.evaluate(measure)).toMatchObject({ lines: 2 });
  expect(
    await wide.evaluate(
      (row) => (row as HTMLElement & { kfIdentity?: boolean }).kfIdentity,
    ),
  ).toBe(true);
});
