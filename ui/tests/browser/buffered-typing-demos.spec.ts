import { expect, test } from '@playwright/test';

// KF-AQ4Z5K: the catalog's Buffered Draft and Coalesced Edits examples work
// through the real catalog wiring, at a wide and a narrow width.
for (const width of [1280, 390]) {
  test(`MessageComposer Buffered Draft commits on the first key and sends at ${String(width)}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=message-composer');
    const example = page.locator('[data-catalog-example]', {
      hasText: 'Buffered Draft',
    });
    const field = example.getByRole('textbox', { name: 'Reply' });
    const send = example.getByRole('button', { name: 'Send' });
    await expect(send).toBeDisabled();
    await expect(example).toContainText('No draft yet');
    await field.click();
    await page.keyboard.type('Thanks, looks good');
    await expect(send).toBeEnabled();
    await expect(example).toContainText('Draft committed: 1 character');
    await example.screenshot({
      path: testInfo.outputPath(
        `kf-aq4z5k-composer-typing-${String(width)}.png`,
      ),
      animations: 'disabled',
    });
    await expect(example).toContainText('Draft committed: 18 characters');
    await expect(field).toBeFocused();
    await example.screenshot({
      path: testInfo.outputPath(
        `kf-aq4z5k-composer-committed-${String(width)}.png`,
      ),
      animations: 'disabled',
    });
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue('');
    await expect(send).toBeDisabled();
    await expect(example).toContainText('No draft yet');
  });

  test(`SearchField Coalesced Edits reports once per pause at ${String(width)}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=search-field');
    const example = page.locator('[data-catalog-example]', {
      hasText: 'Coalesced Edits',
    });
    const editor = example.locator('[data-demo-coalesced-search]');
    const readout = example.locator('[data-demo-coalesced-readout]');
    await expect(readout).toHaveText('No edits reported yet');
    await editor.click();
    await page.keyboard.type('error timeout', { delay: 20 });
    await expect(readout).toHaveText('No edits reported yet');
    await example.screenshot({
      path: testInfo.outputPath(`kf-aq4z5k-search-typing-${String(width)}.png`),
      animations: 'disabled',
    });
    await expect(readout).toHaveText('1 report · "error timeout"');
    await expect(editor).toBeFocused();
    await example.screenshot({
      path: testInfo.outputPath(
        `kf-aq4z5k-search-reported-${String(width)}.png`,
      ),
      animations: 'disabled',
    });
    await page.keyboard.type('s');
    await page.keyboard.press('Enter');
    await expect(readout).toHaveText('2 reports · "error timeouts"');
  });
}
