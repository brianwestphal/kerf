import { expect, test } from '@playwright/test';

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a prioritized final tab uses the strip and preserves its chrome in ${direction}`, async ({
    page,
    browserName,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 840 });
    await page.goto('/?component=tab-bar');
    const bar = page.getByRole('navigation', { name: 'Terminal Drawer Tabs' });
    const selected = bar.getByRole('tab', { name: /Codex Chat/ });
    const size = (barWidth: number, stripWidth: number) =>
      bar.evaluate(
        (element, { direction, barWidth, stripWidth }) => {
          element.setAttribute('dir', direction);
          const bar = element as HTMLElement;
          const strip = bar.querySelector<HTMLElement>('[role="tablist"]')!;
          const end = bar.querySelector<HTMLElement>('.kui-tab-bar__end')!;
          bar.style.width = `${barWidth}px`;
          // Preserve the demo's real controls while reserving the same fixed
          // zone space as the reported drawer layout.
          const reserve = barWidth - stripWidth - 96;
          end.style.width = `${reserve}px`;
          end.style.width = `${reserve + strip.clientWidth - stripWidth}px`;
          (
            strip.lastElementChild!.querySelector('[role="tab"]') as HTMLElement
          ).focus();
        },
        { direction, barWidth, stripWidth },
      );
    const measure = () =>
      bar.evaluate((element) => {
        const strip = element.querySelector<HTMLElement>('[role="tablist"]')!;
        const tab = strip.lastElementChild!;
        const name = tab.querySelector<HTMLElement>('.kui-tab-bar-item__name')!;
        const close = tab.querySelector('.kui-tab-bar-item__close')!;
        const leading = tab.querySelector('.kui-tab-bar-item__select > svg')!;
        const trailing = tab.querySelector('.kui-tab-bar-item__trailing svg')!;
        const left = strip.getBoundingClientRect().left + strip.clientLeft;
        const right = left + strip.clientWidth;
        const inside = (node: Element) => {
          const box = node.getBoundingClientRect();
          return (
            box.left >= left - 1.5 && box.right <= right + 1.5 && box.width > 0
          );
        };
        const bounds = tab.getBoundingClientRect();
        return {
          overflowing: strip.scrollWidth > strip.clientWidth,
          clientWidth: strip.clientWidth,
          flushAtEnd:
            Math.abs(
              window.getComputedStyle(strip).direction === 'rtl'
                ? bounds.left - left
                : right - bounds.right,
            ) <= 3,
          chromeVisible: inside(close) && inside(leading) && inside(trailing),
          nameClipped: name.scrollWidth > name.clientWidth + 1,
          extra:
            Number.parseFloat(
              strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
            ) || 0,
        };
      });

    await size(648, 306);
    await expect(selected).toBeFocused();
    await expect.poll(measure).toMatchObject({
      overflowing: true,
      clientWidth: 306,
      chromeVisible: true,
      nameClipped: false,
      flushAtEnd: true,
      extra: 0,
    });
    if (browserName === 'chromium')
      await bar.screenshot({
        path: testInfo.outputPath(`kf-gaph7n-${direction}-1280.png`),
      });

    await page.setViewportSize({ width: 390, height: 840 });
    await size(382, 62);
    await bar.scrollIntoViewIfNeeded();
    await expect.poll(measure).toMatchObject({
      overflowing: true,
      clientWidth: 62,
      chromeVisible: true,
      nameClipped: true,
      flushAtEnd: true,
      extra: 0,
    });
    if (browserName === 'chromium')
      await bar.screenshot({
        path: testInfo.outputPath(`kf-gaph7n-${direction}-390.png`),
      });
  });
}
