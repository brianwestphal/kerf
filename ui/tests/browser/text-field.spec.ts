import { expect, type Locator, type Page, test } from '@playwright/test';

import { Grid } from '../../dist/grid.js';
import { TextField } from '../../dist/text-field.js';

// TextField is a native input or textarea inside a labeled box: its label
// names it, its hint and error describe it, the box shows the focus ring, a
// clearable field clears itself, a counted field counts, and a growing
// textarea grows up to its maximum.

async function openDemo(page: Page, width = 1100) {
  await page.setViewportSize({ width, height: 1200 });
  await page.goto('/?component=text-field');
  return page.locator('[data-demo="text-field"]');
}

test('exact-entry controls keep native editing hints on the live control', async ({
  page,
}, testInfo) => {
  const demo = await openDemo(page);
  const phrase = demo.getByRole('textbox', { name: 'Confirmation Phrase' });
  await expect(phrase).toHaveAttribute('autocapitalize', 'off');
  await expect(phrase).toHaveAttribute('autocorrect', 'off');
  await expect(phrase).toHaveAttribute('spellcheck', 'false');
  await phrase.fill('KEEP Exact Case');
  await expect(phrase).toHaveValue('KEEP Exact Case');

  const card = demo.getByRole('textbox', { name: 'Card Number' });
  await expect(card).toHaveAttribute('inputmode', 'numeric');
  await expect(card).toHaveAttribute('spellcheck', 'false');
  await card.fill('00123');
  await expect(card).toHaveValue('00123');

  const places = demo.getByRole('textbox', { name: 'Place Names' });
  await expect(places).toHaveAttribute('autocapitalize', 'words');
  await expect(places).toHaveAttribute('autocorrect', 'off');
  await expect(places).toHaveAttribute('spellcheck', 'false');
  await places.fill('São Paulo');
  await expect(places).toHaveValue('São Paulo');

  if (testInfo.project.name === 'chromium') {
    await page.screenshot({
      path: testInfo.outputPath('KF-0PXRHB-exact-entry-1100.png'),
      animations: 'disabled',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(places).toBeVisible();
    await phrase.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: testInfo.outputPath('KF-0PXRHB-exact-entry-390.png'),
      animations: 'disabled',
    });
  }
});

test('the label names the field, and the hint and error describe it', async ({
  page,
}) => {
  const demo = await openDemo(page);
  const name = demo.getByRole('textbox', { name: 'Project Name' });
  await expect(name).toHaveValue('Component library');
  await expect(name).toHaveAttribute(
    'aria-description',
    'Visible to collaborators',
  );
  await expect(name).not.toHaveAttribute('aria-invalid', /.*/);

  const email = demo.getByRole('textbox', { name: 'Email' });
  await expect(email).toHaveAttribute('type', 'email');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAttribute(
    'aria-description',
    'Used for sign-in. Enter a complete email address.',
  );
  await expect(email).toHaveJSProperty('required', true);
  // The asterisk is visual: the input already reports `required`.
  const field = demo.locator('.kui-text-field', {
    has: page.getByRole('textbox', { name: 'Email' }),
  });
  await expect(field.locator('.kui-text-field__required')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  const colors = await field.evaluate((root) => {
    const read = (selector: string) =>
      window.getComputedStyle(root.querySelector(selector)!);
    return {
      error: read('.kui-text-field__error').color,
      border: read('.kui-text-field__box').borderTopColor,
      hint: read('.kui-text-field__hint').color,
    };
  });
  expect(colors.error).not.toBe(colors.hint);
  expect(colors.border).not.toBe('rgba(0, 0, 28, 0.18)');

  await expect(demo.getByRole('textbox', { name: 'Owner' })).toHaveJSProperty(
    'readOnly',
    true,
  );
});

test('a clearable field clears itself, announces input, and keeps focus', async ({
  page,
}) => {
  const demo = await openDemo(page);
  const search = demo.getByRole('searchbox', { name: 'Search Components' });
  const field = demo.locator('.kui-text-field', {
    has: page.getByRole('searchbox', { name: 'Search Components' }),
  });
  const clear = field.getByRole('button', { name: 'Clear' });
  // An empty field offers nothing to clear.
  await expect(clear).toBeHidden();
  await search.fill('toolbar');
  await expect(clear).toBeVisible();
  // Count only what clearing announces, not the native change on blur.
  await search.blur();
  await search.evaluate((input) => {
    input.addEventListener('input', () => {
      input.dataset.inputs = String(Number(input.dataset.inputs ?? 0) + 1);
    });
    input.addEventListener('change', () => {
      input.dataset.changes = String(Number(input.dataset.changes ?? 0) + 1);
    });
  });
  await clear.click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(search).toHaveAttribute('data-inputs', '1');
  await expect(search).toHaveAttribute('data-changes', '1');
  await expect(clear).toBeHidden();

  // The clear button works from the keyboard too.
  const name = demo.getByRole('textbox', { name: 'Project Name' });
  const nameClear = demo
    .locator('.kui-text-field', {
      has: page.getByRole('textbox', { name: 'Project Name' }),
    })
    .getByRole('button', { name: 'Clear' });
  await nameClear.focus();
  await page.keyboard.press('Enter');
  await expect(name).toHaveValue('');
  await expect(name).toBeFocused();
});

test('a compact pill search keeps native editing and fits its focus ring', async ({
  page,
}, testInfo) => {
  const demo = await openDemo(page);
  const compact = demo.getByRole('region', { name: 'Compact', exact: true });
  const search = page.getByRole('searchbox', { name: 'Filter Changed Files' });
  const quantity = page.getByRole('textbox', { name: 'Quantity' });
  const field = compact.locator('.kui-text-field', { has: search });
  const box = field.locator('.kui-text-field__box');
  const roundedBox = compact
    .locator('.kui-text-field', { has: quantity })
    .locator('.kui-text-field__box');
  const clear = field.getByRole('button', { name: 'Clear' });
  await expect(search).toHaveAttribute('type', 'search');
  const capture = async (filename: string) => {
    await compact.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    const bounds = (await compact.boundingBox())!;
    await page.screenshot({
      path: testInfo.outputPath(filename),
      clip: { ...bounds, height: bounds.height + 8 },
      animations: 'disabled',
    });
  };

  for (const width of [1100, 760, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await quantity.focus();
    await page.keyboard.press('Tab');
    await expect(search).toBeFocused();
    await expect(clear).toBeHidden();
    const geometry = await box.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const style = window.getComputedStyle(node);
      const outline =
        parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      return {
        height: rect.height,
        radius: parseFloat(style.borderTopLeftRadius),
        outline: style.outlineStyle,
        leftWithOutline: rect.left - outline,
        rightWithOutline: rect.right + outline,
      };
    });
    expect(geometry.height).toBeCloseTo(
      (await roundedBox.boundingBox())!.height,
    );
    expect(geometry.radius).toBeGreaterThanOrEqual(geometry.height / 2);
    expect(geometry.outline).toBe('solid');
    expect(geometry.leftWithOutline).toBeGreaterThanOrEqual(0);
    expect(geometry.rightWithOutline).toBeLessThanOrEqual(width);

    if (testInfo.project.name === 'chromium')
      await capture(`KF-ZX3DK7-pill-focus-${width}.png`);

    await page.keyboard.type('sidebar');
    await expect(search).toHaveValue('sidebar');
    await expect(clear).toBeVisible();
    await clear.press('Enter');
    await expect(search).toHaveValue('');
    await expect(search).toBeFocused();
  }

  if (testInfo.project.name === 'chromium') {
    await search.blur();
    await capture('KF-ZX3DK7-pill-idle-390.png');
  }
});

test('a counted field counts as people type, and a growing one grows', async ({
  page,
}) => {
  const demo = await openDemo(page);
  const note = demo.getByRole('textbox', { name: 'Release Note' });
  const count = demo
    .locator('.kui-text-field', {
      has: page.getByRole('textbox', { name: 'Release Note' }),
    })
    .locator('.kui-text-field__count');
  await expect(count).toHaveText('49 / 200');
  await note.fill('Short');
  await expect(count).toHaveText('5 / 200');
  await expect(note).toHaveAttribute('maxlength', '200');

  const comment = demo.getByRole('textbox', { name: 'Comment' });
  const height = () =>
    comment.evaluate((area) => area.getBoundingClientRect().height);
  const lineHeight = await comment.evaluate((area) =>
    parseFloat(window.getComputedStyle(area).lineHeight),
  );
  const empty = await height();
  // Two rows plus the block padding.
  expect(empty).toBeCloseTo(2 * lineHeight + 8.8, 0);
  await comment.fill('one\ntwo\nthree\nfour');
  await expect.poll(height).toBeCloseTo(4 * lineHeight + 8.8, 0);
  await comment.fill('1\n2\n3\n4\n5\n6\n7\n8\n9\n10');
  // It stops at maxRows (6) and scrolls.
  await expect.poll(height).toBeCloseTo(6 * lineHeight + 8.8, 0);
  expect(
    await comment.evaluate((area) => area.scrollHeight > area.clientHeight),
  ).toBe(true);
});

test('numeric fields preserve native range and step validity', async ({
  page,
}) => {
  const demo = await openDemo(page);
  const duty = demo.getByRole('spinbutton', { name: 'Customs Duty' });
  await expect(duty).toHaveAttribute('min', '0');
  await expect(duty).toHaveAttribute('max', '100');
  await expect(duty).toHaveAttribute('step', '0.01');
  const validity = () =>
    duty.evaluate((input: HTMLInputElement) => ({
      under: input.validity.rangeUnderflow,
      over: input.validity.rangeOverflow,
      step: input.validity.stepMismatch,
      valid: input.validity.valid,
    }));
  await duty.fill('12.53');
  expect(await validity()).toEqual({
    under: false,
    over: false,
    step: false,
    valid: true,
  });
  await duty.fill('-0.01');
  expect((await validity()).under).toBe(true);
  await duty.fill('100.01');
  expect((await validity()).over).toBe(true);
  await duty.fill('12.531');
  expect((await validity()).step).toBe(true);

  const rate = demo.getByRole('spinbutton', { name: 'Exchange Rate' });
  await expect(rate).toHaveAttribute('step', 'any');
  await rate.fill('1.234567');
  expect(
    await rate.evaluate(
      (input: HTMLInputElement) => input.validity.stepMismatch,
    ),
  ).toBe(false);

  const budget = demo.getByRole('spinbutton', { name: 'AI Budget' });
  await expect(budget).toHaveAttribute('min', '0');
  await expect(budget).toHaveAttribute('step', '1');
  await budget.fill('1.5');
  expect(
    await budget.evaluate(
      (input: HTMLInputElement) => input.validity.stepMismatch,
    ),
  ).toBe(true);
});

test('date fields keep native values, picker API, events, and focus', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    const demo = await openDemo(page, width);
    const date = demo.locator('input[name="neededBy"]');
    await expect(date).toHaveAttribute('type', 'date');
    await expect(date).toHaveAttribute('aria-label', 'Needed By');
    await expect(date).toHaveValue('2026-11-12');
    await expect(date).toHaveJSProperty('required', true);
    expect(
      await date.evaluate((input: HTMLInputElement) => typeof input.showPicker),
    ).toBe('function');
    await date.evaluate((input) => {
      for (const name of ['input', 'change']) {
        input.addEventListener(name, () => {
          input.dataset[name] = String(Number(input.dataset[name] ?? 0) + 1);
        });
      }
    });
    await date.focus();
    await expect(date).toBeFocused();
    await date.fill('2026-12-01');
    await expect(date).toHaveValue('2026-12-01');
    await expect(date).toHaveAttribute('data-input', '1');
    await expect(date).toHaveAttribute('data-change', '1');
    await expect(date).toHaveJSProperty('valueAsNumber', Date.UTC(2026, 11, 1));

    const received = demo.locator('input[name="receivedOn"]');
    await expect(received).toHaveValue('2026-10-18');
    await expect(received).toHaveJSProperty('readOnly', true);
  }
});

// WebKit's date segments live in user-agent shadow DOM. Measure the first
// digits as painted, excluding the separators and the trailing picker area.
async function dateDigitContrast(page: Page, field: Locator) {
  const png = await field.screenshot({ scale: 'css' });
  return page.evaluate(
    async (source) => {
      const image = new window.Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const background = context.getImageData(0, 0, 1, 1).data[0]!;
      const digits = context.getImageData(4, 0, 14, canvas.height).data;
      let contrast = 0;
      for (let index = 0; index < digits.length; index += 4) {
        contrast = Math.max(contrast, Math.abs(digits[index]! - background));
      }
      return contrast;
    },
    `data:image/png;base64,${png.toString('base64')}`,
  );
}

test('an optional date looks empty until a date is entered', async ({
  page,
  browserName,
}, testInfo) => {
  const scheduleDates = String(
    Grid({
      columns: 2,
      gap: 's',
      children: [
        TextField({
          label: 'Starts',
          type: 'date',
          value: '2027-03-01',
          required: true,
        }),
        TextField({
          label: 'Every (days)',
          type: 'number',
          value: '1',
          required: true,
        }),
        TextField({ label: 'Ends On', type: 'date', name: 'endsOn' }),
        TextField({ label: 'After Runs', type: 'number' }),
      ],
    }),
  );
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const demo = await openDemo(page, 390);
    const example = demo.getByRole('region', { name: 'Native Date' });
    await example
      .locator('[data-component="list"]')
      .evaluate((list, markup) => {
        const fixture = document.createElement('div');
        fixture.dataset.scheduleDateFields = '';
        fixture.style.backgroundColor = 'var(--kui-color-surface)';
        fixture.style.padding = '8px';
        fixture.innerHTML = markup;
        list.replaceWith(fixture);
      }, scheduleDates);
    const fields = example.locator('[data-schedule-date-fields]');
    const endsOn = fields.locator('input[name="endsOn"]');
    await expect(endsOn).toHaveValue('');
    expect(
      await endsOn.evaluate((input: HTMLInputElement) => input.validity.valid),
    ).toBe(true);

    const emptyContrast =
      browserName === 'webkit' ? await dateDigitContrast(page, endsOn) : 0;
    if (browserName === 'webkit' || browserName === 'chromium') {
      await fields.screenshot({
        path: testInfo.outputPath(
          `ends-on-${browserName}-390-${colorScheme}.png`,
        ),
        animations: 'disabled',
      });
    }

    await endsOn.fill('2027-03-01');
    await endsOn.blur();
    await expect(endsOn).toHaveValue('2027-03-01');
    if (browserName === 'webkit') {
      expect(await dateDigitContrast(page, endsOn)).toBeGreaterThan(
        emptyContrast + 25,
      );
    }

    await endsOn.fill('');
    await endsOn.blur();
    await expect(endsOn).toHaveValue('');
    if (browserName === 'webkit') {
      expect(await dateDigitContrast(page, endsOn)).toBeCloseTo(
        emptyContrast,
        0,
      );
    }
  }
});

test('autofocus focuses a TextField input when mounted', async ({ page }) => {
  await openDemo(page);
  const markup = String(TextField({ label: 'New Title', autofocus: true }));
  await page.evaluate((html) => {
    const host = document.createElement('div');
    host.innerHTML = html;
    document.querySelector('[data-demo="text-field"]')!.prepend(host);
  }, markup);
  const input = page.getByRole('textbox', { name: 'New Title' });
  await expect(input).toHaveAttribute('autofocus', '');
  await expect(input).toBeFocused();
});

test('autofocus focuses a TextField textarea when a dialog opens', async ({
  page,
}) => {
  await openDemo(page);
  const markup = String(
    TextField({ label: 'Dialog Notes', multiline: true, autofocus: true }),
  );
  await page.evaluate((html) => {
    const dialog = document.createElement('dialog');
    dialog.innerHTML = html;
    document.body.append(dialog);
    dialog.showModal();
  }, markup);
  const area = page.getByRole('textbox', { name: 'Dialog Notes' });
  await expect(area).toHaveAttribute('autofocus', '');
  await expect(area).toBeFocused();
  await expect(page.locator('dialog')).toHaveJSProperty('open', true);
});

test('fields are 44px tall, or 33px compact, with the focus ring on the box', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    const demo = await openDemo(page, width);
    const box = (name: string) =>
      demo
        .locator('.kui-text-field', {
          has: page.getByRole('textbox', { name, exact: true }),
        })
        .locator('.kui-text-field__box');
    const height = (name: string) =>
      box(name).evaluate((element) => element.getBoundingClientRect().height);
    expect(await height('Project Name')).toBe(44);
    expect(await height('Quantity')).toBe(33);

    await demo.getByRole('textbox', { name: 'Project Name' }).focus();
    const ring = await box('Project Name').evaluate((element) => {
      const style = window.getComputedStyle(element);
      return [style.outlineStyle, style.outlineWidth, style.outlineOffset];
    });
    expect(ring).toEqual(['solid', '3px', '1px']);

    // A disabled field dims its box, not its label.
    const unit = box('Unit');
    expect(
      await unit.evaluate(
        (element) => window.getComputedStyle(element).opacity,
      ),
    ).toBe('0.5');

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});

test.describe('coarse touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('compact text has a 16px floor so focusing does not zoom', async ({
    page,
  }) => {
    await page.goto('/?component=text-field');
    const quantity = page.getByRole('textbox', { name: 'Quantity' });
    await expect(quantity).toBeVisible();
    expect(
      await quantity.evaluate((input) =>
        parseFloat(window.getComputedStyle(input).fontSize),
      ),
    ).toBeGreaterThanOrEqual(16);
  });
});
