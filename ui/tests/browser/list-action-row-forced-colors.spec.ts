// KF-36Q389: in forced colors a selected or pressed ListActionRow paints its
// own Highlight band and opts out of forced adjustment, so Chromium draws no
// Canvas readability backplate behind its HighlightText label (which read as
// a white box on the band). Every part of the row reads HighlightText.
import { expect, test } from '@playwright/test';

test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'forced colors emulation is Chromium-only',
);

for (const [route, selector] of [
  ['list-action-row', '[data-demo-action-row="selected"]'],
  ['list', '[data-demo-grouped-settings] .kui-list-action-row'],
] as const) {
  test(`a selected row's label reads on its band in forced colors (${route})`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto(`/?component=${route}`);
    const row = page.locator(selector).first();
    await row.scrollIntoViewIfNeeded();
    if (route === 'list')
      await row.evaluate((element) => {
        element.dataset.selected = 'true';
      });
    const read = () =>
      row.evaluate((element) => {
        const probe = document.createElement('span');
        probe.style.color = 'HighlightText';
        document.body.append(probe);
        const highlightText = window.getComputedStyle(probe).color;
        probe.remove();
        return {
          highlightText,
          parts: [
            element,
            ...element.querySelectorAll<HTMLElement>(
              '.kui-list-action-row__label, .kui-list-action-row__primary-label, .kui-list-action-row__icon, .kui-list-action-row__trailing-action',
            ),
          ].map((part) => {
            const style = window.getComputedStyle(part);
            return {
              name: part.className,
              color: style.color,
              adjust: style.forcedColorAdjust,
            };
          }),
        };
      });
    // Selecting a row in place runs its color transition; wait for it.
    await expect
      .poll(async () => {
        const { highlightText, parts } = await read();
        return parts.length > 2 &&
          parts.every(
            (part) => part.color === highlightText && part.adjust === 'none',
          )
          ? 'settled'
          : JSON.stringify(parts);
      })
      .toBe('settled');
    await row.screenshot({
      path: testInfo.outputPath(`KF-36Q389-${route}-forced.png`),
    });
  });
}
