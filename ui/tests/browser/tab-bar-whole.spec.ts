import { expect, type Locator, test } from '@playwright/test';

async function tabVisibility(strip: Locator) {
  return strip.evaluate((element) => {
    const left = element.getBoundingClientRect().left + element.clientLeft;
    const right = left + element.clientWidth;
    return [...element.querySelectorAll(':scope > .kui-tab-bar-item')].map(
      (tab) => {
        const box = tab.getBoundingClientRect();
        const { opacity, pointerEvents } = window.getComputedStyle(tab);
        const button = tab.querySelector('button')!;
        return {
          partial:
            box.right > left &&
            box.left < right &&
            (box.left < left - 0.5 || box.right > right + 0.5),
          painted: opacity !== '0',
          clickable:
            pointerEvents !== 'none' ||
            window.getComputedStyle(button).pointerEvents !== 'none',
        };
      },
    );
  });
}

test('whole-tab mode hides clipped tabs and still reveals keyboard focus', async ({
  page,
  browserName,
}, testInfo) => {
  for (const width of [1100, 390]) {
    for (const direction of ['ltr', 'rtl'] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?component=tab-bar');
      await page.addStyleTag({
        content: '.kui-tab-bar-item__select { pointer-events: auto; }',
      });
      const bar = page.getByRole('navigation', { name: 'Whole Tabs' });
      const strip = bar.getByRole('tablist');
      await bar.evaluate(
        (element, dir) => element.setAttribute('dir', dir),
        direction,
      );
      // A direction change neither scrolls nor resizes the strip, so nothing
      // re-measures its overflow edges (KF-CKRP1A: wireScrollDividers keeps
      // the stale edge). Native snapping used to re-snap and scroll here.
      await strip.evaluate((element) =>
        element.dispatchEvent(new Event('scroll')),
      );
      await bar.scrollIntoViewIfNeeded();
      const leadingOverflow = direction === 'ltr' ? 'r' : 'l';
      const trailingOverflow = direction === 'ltr' ? 'l' : 'r';
      await expect(strip).toHaveAttribute(
        'data-scroll-overflow',
        leadingOverflow,
      );
      await expect
        .poll(async () => {
          const tabs = await tabVisibility(strip);
          return (
            tabs.some((tab) => tab.partial && !tab.painted && !tab.clickable) &&
            tabs.every(
              (tab) => !tab.partial || (!tab.painted && !tab.clickable),
            )
          );
        })
        .toBe(true);
      if (browserName === 'chromium') {
        await bar.screenshot({
          path: testInfo.outputPath(`whole-tabs-${width}-${direction}.png`),
          animations: 'disabled',
        });
      }
      const first = strip.getByRole('tab', { name: 'Home' });
      const last = strip.getByRole('tab', { name: 'Jobs' });
      await first.focus();
      await first.press('End');
      await expect(last).toBeFocused();
      await expect(last.locator('..')).toHaveCSS('opacity', '1');
      await expect(strip).toHaveAttribute(
        'data-scroll-overflow',
        trailingOverflow,
      );
      await last.press('Home');
      await expect(first).toBeFocused();
      await expect(first.locator('..')).toHaveCSS('opacity', '1');
      await expect(strip).toHaveAttribute(
        'data-scroll-overflow',
        leadingOverflow,
      );
    }
  }
});
