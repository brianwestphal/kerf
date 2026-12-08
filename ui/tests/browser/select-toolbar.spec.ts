import { expect, type Locator, type Page, test } from '@playwright/test';

test('project option badges keep their counts, checks, and leading icons in a narrow popup', async ({
  page,
  browserName,
}, info) => {
  for (const [width, scheme] of [
    [1100, 'light'],
    [390, 'dark'],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/?component=select');
    const select = page.locator('kui-select[name="notification-project"]');
    const trigger = select.getByRole('combobox', { name: 'Choose Project' });
    const popup = select.locator('.kui-select__popup');
    await expect(trigger).toHaveAccessibleName(
      'Choose Project: Release, 2 pending notifications',
    );
    await expect(trigger.locator('.kui-select__value')).toHaveText('Release');
    await select.evaluate((element) =>
      element.scrollIntoView({ block: 'center', inline: 'nearest' }),
    );
    for (const direction of ['ltr', 'rtl']) {
      await select.evaluate((element, direction) => {
        element.setAttribute('dir', direction);
      }, direction);
      await trigger.press('ArrowDown');
      const zero = popup.getByRole('option', { name: 'Design Workspace' });
      const pending = popup.getByRole('option', {
        name: 'Release, 2 pending notifications',
        exact: true,
        selected: true,
      });
      const overflow = popup.getByRole('option', {
        name: 'Cross-Project Infrastructure and Deployment, 152 pending notifications',
        exact: true,
      });
      const pendingBadge = pending.locator('.kui-select__option-badge');
      const overflowBadge = overflow.locator('.kui-select__option-badge');
      await expect(zero.locator('.kui-select__option-badge')).toHaveCount(0);
      await expect(pending.locator('.kui-select__check')).toBeVisible();
      await expect(
        pending.locator('.kui-select__icon [data-lucide="circle-alert"]'),
      ).toBeVisible();
      await expect(
        pendingBadge.locator('[data-lucide="select-choice-badge"]'),
      ).toBeVisible();
      await expect(pending.locator('.kui-select__option-label')).toHaveText(
        'Release',
      );
      await expect(pendingBadge).toHaveText('2');
      await expect(overflowBadge).toHaveText('99+');
      const geometry = await overflow.evaluate((option, direction) => {
        const label = option.querySelector<HTMLElement>(
          '.kui-select__option-label',
        )!;
        const bounds = (selector: string) =>
          option.querySelector(selector)!.getBoundingClientRect();
        const labelBox = label.getBoundingClientRect();
        const badge = bounds('.kui-select__option-badge');
        const icon = bounds('.kui-select__icon');
        const row = option.getBoundingClientRect();
        return {
          clippedLabel: label.scrollWidth > label.clientWidth,
          ellipsis: window.getComputedStyle(label).textOverflow,
          badgeWidth: badge.width,
          badgeFits:
            direction === 'rtl'
              ? badge.left >= row.left && badge.right < labelBox.left
              : badge.right <= row.right && badge.left > labelBox.right,
          leadingIconFits:
            direction === 'rtl'
              ? icon.right <= row.right && icon.left >= labelBox.right
              : icon.left >= row.left && icon.right <= labelBox.left,
        };
      }, direction);
      expect(geometry.ellipsis).toBe('ellipsis');
      expect(geometry.badgeWidth).toBeGreaterThan(18);
      expect(geometry.badgeFits).toBe(true);
      expect(geometry.leadingIconFits).toBe(true);
      if (width === 390) expect(geometry.clippedLabel).toBe(true);
      if (browserName === 'chromium' && direction === 'ltr')
        await popup.screenshot({
          path: info.outputPath(
            `kf-x08psr-project-options-${width}-${scheme}.png`,
          ),
          animations: 'disabled',
        });
      if (direction === 'rtl') {
        await overflowBadge.click();
        await expect(select).toHaveJSProperty('value', 'infrastructure');
        await expect(trigger).toHaveAccessibleName(
          'Choose Project: Cross-Project Infrastructure and Deployment, 152 pending notifications',
        );
        await expect(trigger.locator('[data-component="badge"]')).toHaveCount(
          0,
        );
        await trigger.press('ArrowDown');
        await page.keyboard.press('d');
        await page.keyboard.press('Enter');
        await expect(trigger).toHaveAccessibleName('Choose Project');
        await expect(trigger.locator('.kui-select__value')).toHaveText(
          'Design Workspace',
        );
      } else {
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
      }
    }
  }
});

test('compact toolbar Select uses group focus geometry and spaced option icons', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=select');
  const demo = page.locator('[data-demo="select"]');
  const select = demo.locator('[name="toolbar-rendering-balance"]');
  const group = select.locator('xpath=..');

  await select.locator(':scope > .kui-select__trigger').click();
  await expect(select).toHaveAttribute('open');
  const focusGeometry = await group.evaluate((element) => {
    const style = window.getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    return {
      borderRadius: Number.parseFloat(style.borderTopLeftRadius),
      height: bounds.height,
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
      width: bounds.width,
    };
  });
  // The open listbox shows focus itself, so the group-owned ring is off.
  expect(focusGeometry).toMatchObject({
    height: 34,
    outlineStyle: 'none',
  });
  // Compact text (14px) scales the caret box and its gap with the PopupMenu
  // pill's (KF-Z8EYHT): 62px trigger plus the 1px slot overlap on each side.
  expect(focusGeometry.width).toBe(64);
  expect(focusGeometry.borderRadius).toBeGreaterThanOrEqual(17);

  const gaps = await select
    .locator('.kui-select__option')
    .evaluateAll((options) =>
      options.map((option) => {
        const icon = option.querySelector<HTMLElement>('.kui-select__icon');
        const label = option.querySelector('.kui-select__option-label');
        if (!icon || !label) return -1;
        const range = document.createRange();
        range.selectNodeContents(label);
        return (
          range.getBoundingClientRect().left -
          icon.getBoundingClientRect().right
        );
      }),
    );
  expect(gaps).toHaveLength(3);
  for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(8);

  if (browserName === 'chromium')
    await demo.screenshot({ path: 'test-results/select-toolbar-wide.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  const popupBounds = await select.evaluate((element) =>
    element
      .querySelector<HTMLElement>(':scope > .kui-select__popup')
      ?.getBoundingClientRect(),
  );
  expect(popupBounds?.left).toBeGreaterThanOrEqual(10);
  expect(popupBounds?.right).toBeLessThanOrEqual(380);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
  if (browserName === 'chromium')
    await demo.screenshot({ path: 'test-results/select-toolbar-narrow.png' });
});

// An icon-only Select shows its icon plus a visible disclosure caret, as one
// pill in the same control family as the ToolbarControlGroup PopupMenu
// trigger (an icon + caret button). The group paints the composed focus
// ring, so the ring only follows the visible control when the trigger is inset
// evenly on every side with a concentric radius; the group then sizes to the
// trigger and is wider than tall. Before, a lone default-size trigger was a
// 32px square left-aligned in a 44px group, and the caret was hidden.
type TriggerGeometry = {
  triggerWidth: number;
  triggerHeight: number;
  iconStart: number;
  iconCenter: number;
  caretCenter: number;
  caretHeight: number;
  caretVisible: boolean;
};

const round = (value: number) => Math.round(value * 100) / 100;

async function popupMenuTrigger(page: Page, size: 'default' | 'compact') {
  await page.goto('/?component=toolbar-control-group');
  const menu = page
    .locator('[data-demo="toolbar-control-group"] .kui-popup-menu')
    .first();
  await menu.evaluate(
    (element, nextSize) =>
      element.parentElement!.setAttribute('data-size', nextSize),
    size,
  );
  return menu
    .locator('.kui-popup-menu__trigger')
    .evaluate((button): TriggerGeometry => {
      const trigger = button.getBoundingClientRect();
      const icon = button.querySelector('svg')!.getBoundingClientRect();
      const caret = button.querySelector<HTMLElement>(
        '.kui-popup-menu__caret',
      )!;
      const glyphSvg = caret.querySelector('svg')!;
      const glyph = glyphSvg.getBoundingClientRect();
      return {
        triggerWidth: trigger.width,
        triggerHeight: trigger.height,
        iconStart: icon.left - trigger.left,
        iconCenter: icon.left + icon.width / 2 - trigger.left,
        caretCenter: glyph.left + glyph.width / 2 - trigger.left,
        caretHeight: Number.parseFloat(
          window.getComputedStyle(glyphSvg).height,
        ),
        caretVisible:
          window.getComputedStyle(caret).display !== 'none' && glyph.width > 0,
      };
    });
}

function selectGeometry(select: Locator) {
  return select.evaluate((host) => {
    const group = host.closest<HTMLElement>('.kui-toolbar-control-group')!;
    const resolvedRadius = (value: string, box: DOMRect) =>
      Math.min(Number.parseFloat(value), Math.min(box.width, box.height) / 2);
    const style = window.getComputedStyle(group);
    const outer = group.getBoundingClientRect();
    const combobox = host.querySelector<HTMLElement>(
      ':scope > .kui-select__trigger',
    )!;
    const inner = combobox.getBoundingClientRect();
    const icon = combobox
      .querySelector('.kui-select__icon--selected')!
      .getBoundingClientRect();
    const caret = combobox.querySelector<HTMLElement>('.kui-select__caret')!;
    const glyphSvg = caret.querySelector('svg')!;
    const glyph = glyphSvg.getBoundingClientRect();
    const trigger: TriggerGeometry = {
      triggerWidth: inner.width,
      triggerHeight: inner.height,
      iconStart: icon.left - inner.left,
      iconCenter: icon.left + icon.width / 2 - inner.left,
      caretCenter: glyph.left + glyph.width / 2 - inner.left,
      // The open caret rotates with a transition, so measure the glyph's
      // layout height times the caret's scale rather than its rotating box.
      caretHeight:
        Number.parseFloat(window.getComputedStyle(glyphSvg).height) *
        new DOMMatrix(window.getComputedStyle(caret).transform).a,
      caretVisible:
        window.getComputedStyle(caret).display !== 'none' &&
        Number(window.getComputedStyle(caret).opacity) === 1 &&
        glyph.width > 0,
    };
    return {
      trigger,
      groupWidth: outer.width,
      groupHeight: outer.height,
      groupRadius: resolvedRadius(style.borderTopLeftRadius, outer),
      innerRadius: resolvedRadius(
        window.getComputedStyle(combobox).borderTopLeftRadius,
        inner,
      ),
      insets: [
        inner.left - outer.left,
        inner.top - outer.top,
        outer.right - inner.right,
        outer.bottom - inner.bottom,
      ],
      ring:
        style.outlineStyle === 'solid'
          ? `outline ${style.outlineWidth} +${style.outlineOffset}`
          : style.boxShadow !== 'none'
            ? 'halo'
            : 'none',
    };
  });
}

function expectSameTrigger(actual: TriggerGeometry, popup: TriggerGeometry) {
  expect(actual.caretVisible).toBe(true);
  expect(popup.caretVisible).toBe(true);
  expect(round(actual.triggerHeight)).toBe(round(popup.triggerHeight));
  expect(Math.abs(actual.triggerWidth - popup.triggerWidth)).toBeLessThan(0.5);
  expect(Math.abs(actual.iconStart - popup.iconStart)).toBeLessThan(0.5);
  expect(Math.abs(actual.caretCenter - popup.caretCenter)).toBeLessThan(0.5);
  expect(Math.abs(actual.caretHeight - popup.caretHeight)).toBeLessThan(0.5);
  // Symmetric inline padding: the icon's leading gap equals the caret glyph
  // box's trailing gap, so the icon sits left of center to balance the caret.
  expect(actual.iconCenter).toBeLessThan(actual.triggerWidth / 2);
  expect(actual.caretCenter).toBeGreaterThan(actual.triggerWidth / 2);
}

test('icon-only toolbar Select is a caret pill matching the popup-menu dropdown in every size, shape, and ring state', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  const popup = {
    default: await popupMenuTrigger(page, 'default'),
    compact: await popupMenuTrigger(page, 'compact'),
  };
  expect(popup.default.triggerHeight).toBe(40);
  expect(popup.compact.triggerHeight).toBe(32);

  await page.goto('/?component=select');
  const demo = page.locator('[data-demo="select"]');
  const expectPill = (
    geometry: Awaited<ReturnType<typeof selectGeometry>>,
    size: 'default' | 'compact',
    ring: string,
  ) => {
    const inset = size === 'compact' ? 1 : 2;
    expect(geometry.ring).toBe(ring);
    expectSameTrigger(geometry.trigger, popup[size]);
    expect(geometry.groupHeight).toBe(size === 'compact' ? 34 : 44);
    expect(geometry.groupWidth).toBeGreaterThan(geometry.groupHeight);
    expect(geometry.insets.map(round)).toEqual([inset, inset, inset, inset]);
    expect(geometry.innerRadius).toBeCloseTo(geometry.groupRadius - inset, 1);
  };

  // The catalog shows both sizes: a default-size group (the reported case)
  // and a compact one. Walk keyboard focus-visible and the open listbox with a
  // focused option for each.
  for (const [name, size] of [
    ['toolbar-default-rendering-balance', 'default'],
    ['toolbar-rendering-balance', 'compact'],
  ] as const) {
    const select = demo.locator(`[name="${name}"]`);
    await page.keyboard.press('Shift');
    await select.getByRole('combobox').focus();
    await expect(select.getByRole('combobox')).toBeFocused();
    expectPill(await selectGeometry(select), size, 'outline 3px +1px');
    await page.keyboard.press('Enter');
    await expect(select).toHaveAttribute('open');
    await page.keyboard.press('ArrowDown');
    // The open listbox shows focus, so the group-owned ring is off.
    expectPill(await selectGeometry(select), size, 'none');
    await page.keyboard.press('Escape');
    await expect(select).not.toHaveAttribute('open');
    // It returns once the listbox closes with focus still on the trigger.
    expectPill(await selectGeometry(select), size, 'outline 3px +1px');
  }

  // The rounded shape, both sizes, and the halo ring follow the group's typed
  // data attributes.
  const select = demo.locator('[name="toolbar-rendering-balance"]');
  const group = select.locator('xpath=..');
  for (const [size, shape, ring] of [
    ['compact', 'rounded', 'outline'],
    ['compact', 'pill', 'halo'],
    ['default', 'pill', 'halo'],
    ['default', 'rounded', 'outline'],
    ['default', 'rounded', 'halo'],
  ] as const) {
    await group.evaluate(
      (element, [nextSize, nextShape, nextRing]) => {
        element.setAttribute('data-size', nextSize);
        element.setAttribute('data-shape', nextShape);
        element.setAttribute('data-focus-ring', nextRing);
        element
          .querySelector('kui-select')!
          .setAttribute('data-size', nextSize);
      },
      [size, shape, ring] as const,
    );
    const expected = ring === 'halo' ? 'halo' : 'outline 3px +1px';
    await select.getByRole('combobox').focus();
    expectPill(await selectGeometry(select), size, expected);
    await select.getByRole('combobox').click();
    await expect(select).toHaveAttribute('open');
    await page.keyboard.press('ArrowDown');
    expectPill(await selectGeometry(select), size, 'none');
    await page.keyboard.press('Escape');
    await expect(select).not.toHaveAttribute('open');
    expectPill(await selectGeometry(select), size, expected);
  }
});

test('caret-free icon-only Select is a round value trigger with keyboard access', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/?component=select');
    const select = page.locator(
      '[data-demo="select"] [name="toolbar-round-rendering-balance"]',
    );
    const group = select.locator('xpath=..');
    await expect(select).toHaveAttribute('data-caret', 'false');
    const geometry = await select.evaluate((host) => {
      const combobox = host.querySelector<HTMLElement>(
        ':scope > .kui-select__trigger',
      )!;
      const icon = combobox.querySelector('.kui-select__icon--selected')!;
      const glyph = icon.querySelector('svg')!;
      const box = combobox.getBoundingClientRect();
      const iconBox = icon.getBoundingClientRect();
      const glyphBox = glyph.getBoundingClientRect();
      return {
        width: box.width,
        height: box.height,
        iconOffset:
          iconBox.left + iconBox.width / 2 - (box.left + box.width / 2),
        glyphOffset:
          glyphBox.left + glyphBox.width / 2 - (box.left + box.width / 2),
        // A caret-free trigger renders no caret at all.
        carets: combobox.querySelectorAll('.kui-select__caret').length,
      };
    });
    expect(geometry.carets).toBe(0);
    expect(geometry.width).toBe(geometry.height);
    expect(Math.abs(geometry.iconOffset)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.glyphOffset)).toBeLessThanOrEqual(1);
    const groupShape = await group.evaluate((element) => ({
      size: element.getBoundingClientRect().width,
      radius: Number.parseFloat(
        window.getComputedStyle(element).borderTopLeftRadius,
      ),
    }));
    expect(groupShape.size).toBe(44);
    expect(groupShape.radius).toBeGreaterThanOrEqual(21);
    await group.screenshot({
      path: testInfo.outputPath(`select-round-${width}.png`),
    });

    await select.getByRole('combobox').hover();
    // Help tags live in the shared body-level layer.
    await expect(
      page.locator('.kui-help-tag-layer > .kui-help-tag:popover-open'),
    ).toHaveText('Workspace Sort: Balanced');
    await select.getByRole('combobox').focus();
    await page.keyboard.press('Enter');
    await expect(select).toHaveAttribute('open');
    await page.keyboard.press('Escape');
    await expect(select).not.toHaveAttribute('open');

    const custom = page.locator(
      '[data-demo="select"] [name="toolbar-round-custom-rendering-balance"]',
    );
    const customGeometry = await custom.evaluate((host) => {
      const combobox = host.querySelector<HTMLElement>(
        ':scope > .kui-select__trigger',
      )!;
      const icon = host.querySelector('.kui-select__custom-selected svg')!;
      const trigger = combobox.getBoundingClientRect();
      const glyph = icon.getBoundingClientRect();
      return {
        triggerSize: [trigger.width, trigger.height],
        glyphOffset:
          glyph.left + glyph.width / 2 - (trigger.left + trigger.width / 2),
      };
    });
    expect(customGeometry.triggerSize[0]).toBe(customGeometry.triggerSize[1]);
    expect(Math.abs(customGeometry.glyphOffset)).toBeLessThanOrEqual(1);
    await custom.locator('xpath=..').screenshot({
      path: testInfo.outputPath(`select-round-custom-${width}.png`),
    });
  }
});

// A choice icon colored with a foreground token must stay legible in the open
// menu. The demo's Quiet icon was colored with the success *fill* alias (a 14%
// tint of the surface), which rendered at about 1.2:1 against the listbox.
test('Select option icon colors keep non-text contrast in light and dark themes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=select');
  const select = page.locator(
    '[data-demo="select"] [name="rendering-balance"]',
  );
  const iconContrast = () =>
    select.evaluate((element) => {
      const channels = (color: string) => {
        const probe = document.createElement('canvas').getContext('2d')!;
        probe.fillStyle = color;
        probe.fillRect(0, 0, 1, 1);
        return [...probe.getImageData(0, 0, 1, 1).data];
      };
      const luminance = (color: string) => {
        const [red, green, blue] = channels(color)
          .slice(0, 3)
          .map((channel) => {
            const value = channel / 255;
            return value <= 0.04045
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
      };
      const icon = element.querySelector<HTMLElement>(
        '.kui-select__option[data-value="quiet"] .kui-select__icon',
      )!;
      const listbox = element.querySelector<HTMLElement>(
        ':scope > .kui-select__popup',
      )!;
      const iconColor = window.getComputedStyle(icon).color;
      const foreground = luminance(iconColor);
      const background = luminance(
        window.getComputedStyle(listbox).backgroundColor,
      );
      const lighter = Math.max(foreground, background);
      const darker = Math.min(foreground, background);
      return {
        alpha: channels(iconColor)[3],
        contrast: (lighter + 0.05) / (darker + 0.05),
        opacity: Number(window.getComputedStyle(icon).opacity),
      };
    });

  for (const theme of ['initial', 'toggled']) {
    if (theme === 'toggled')
      await page.locator('[data-action="toggle-theme"]').click();
    await select.getByRole('combobox').click();
    await expect(select).toHaveAttribute('open');
    const measured = await iconContrast();
    expect(measured.opacity).toBe(1);
    expect(measured.alpha).toBe(255);
    expect(measured.contrast).toBeGreaterThanOrEqual(3);
    await page.keyboard.press('Escape');
    await expect(select).not.toHaveAttribute('open');
  }
});

// A Select whose enclosing ToolbarControlGroup owns the focus ring paints no
// ring of its own on keyboard focus: only the group's pill ring shows. Before,
// the trigger's focus-within ring outranked the owner rule, so a group-owned
// trigger drew a second ring inside the group's. A select-owned trigger still
// draws its own ring.
test('group-owned Select trigger draws no ring of its own; the group draws the pill ring', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=select');
  const demo = page.locator('[data-demo="select"]');
  const outlineOf = (target: Locator) =>
    target.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return `${style.outlineStyle} ${style.outlineWidth}`;
    });

  const owned = demo.locator('[name="ticket-label-filter"]');
  await expect(owned).toHaveAttribute('data-focus-ring-owner', 'group');
  const group = owned.locator('xpath=..');
  await expect(group).toHaveAttribute('data-focus-ring', 'outline');
  await page.keyboard.press('Shift');
  await owned.getByRole('combobox').focus();
  await expect(owned.getByRole('combobox')).toBeFocused();
  await expect
    .poll(() => outlineOf(owned.locator(':scope > .kui-select__trigger')))
    .toMatch(/^none /);
  await expect.poll(() => outlineOf(group)).toBe('solid 3px');

  const own = demo
    .locator('.kui-select[data-focus-ring-owner="select"]')
    .first();
  await own.getByRole('combobox').focus();
  await expect(own.getByRole('combobox')).toBeFocused();
  await expect
    .poll(() => outlineOf(own.locator(':scope > .kui-select__trigger')))
    .toBe('solid 3px');
});
