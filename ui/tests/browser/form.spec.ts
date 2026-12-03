import { expect, test } from '@playwright/test';

test('field label accessories operate independently at desktop and phone widths', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=form');
    const example = page.locator('[data-demo-field-accessories]');
    const select = example.getByRole('combobox', {
      name: 'Visibility',
      exact: true,
    });
    const on = example.getByRole('switch', {
      name: 'Email Notifications',
      exact: true,
    });
    const end = example.getByRole('switch', {
      name: 'Compact Layout',
      exact: true,
    });
    const checkbox = example.getByRole('checkbox', {
      name: 'Subscribe to Summaries',
      exact: true,
    });
    const text = example.getByRole('textbox', {
      name: 'Display Name',
      exact: true,
    });
    const notes = example.getByRole('textbox', {
      name: 'Project Notes',
      exact: true,
    });
    await expect(notes).toBeVisible();
    for (const button of await example
      .getByRole('button', { name: /^Change scope:/ })
      .all()) {
      await button.click();
      await expect(page.locator('.catalog-log')).toHaveText(
        'More actions requested',
      );
    }
    await expect(select).toHaveAttribute('aria-expanded', 'false');
    for (const input of [on, end, checkbox])
      await expect(input).not.toBeChecked();
    await example.getByText('Email Notifications', { exact: true }).click();
    await expect(on).toBeChecked();
    await example.getByText('Compact Layout', { exact: true }).click();
    await expect(end).toBeChecked();
    await example.getByText('Subscribe to Summaries', { exact: true }).click();
    await expect(checkbox).toBeChecked();
    await example.getByText('Display Name', { exact: true }).click();
    await expect(text).toBeFocused();
    await example.getByText('Visibility', { exact: true }).click();
    await expect(select).toBeFocused();
    await select.click();
    await expect(select).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(select).toHaveAttribute('aria-expanded', 'false');
    expect(
      await example.evaluate(
        (node) => node.scrollWidth <= node.clientWidth + 1,
      ),
    ).toBe(true);
  }
});

// KF-XX4Y95: a Form submits by Enter or its submit Button, runs native
// validation first unless noValidate is set, and never navigates the page.
test('Form submits to its action without navigating', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=form');
  const url = page.url();
  const log = page.locator('.catalog-log');
  const examples = page.locator('[data-demo="form"] [data-catalog-example]');

  const native = examples.nth(0);
  const nativeForm = native.locator('form.kui-form');
  // display: contents — the Form generates no box of its own.
  await expect
    .poll(() =>
      nativeForm.evaluate((form) => globalThis.getComputedStyle(form).display),
    )
    .toBe('contents');
  const field = native.getByRole('textbox', { name: 'Project Name' });

  // The required field blocks an empty submission before submit fires.
  await native.getByRole('button', { name: 'Save' }).click();
  await expect(log).not.toHaveText(/Saved project|Add a project name/);
  expect(
    await field.evaluate((input) => (input as HTMLInputElement).validity.valid),
  ).toBe(false);

  // Enter in the field submits it (implicit submission).
  await field.fill('Atlas');
  await field.press('Enter');
  await expect(log).toHaveText('Saved project: Atlas');
  expect(page.url()).toBe(url);
  if (browserName === 'chromium')
    await native.screenshot({ path: 'test-results/form-native-wide.png' });

  // noValidate: the submit handler validates and reports the result.
  const app = examples.nth(1);
  await app.getByRole('button', { name: 'Save' }).click();
  await expect(log).toHaveText('Add a project name');
  await app.getByRole('textbox', { name: 'Project Name' }).fill('Beacon');
  await app.getByRole('button', { name: 'Save' }).click();
  await expect(log).toHaveText('Saved project: Beacon');
  expect(page.url()).toBe(url);

  await page.setViewportSize({ width: 390, height: 844 });
  if (browserName === 'chromium')
    await page
      .locator('[data-demo="form"]')
      .screenshot({ path: 'test-results/form-narrow.png' });
});
