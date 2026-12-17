import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

// KF-6YXHHD: a non-snap, content-allocation strip revealed a clipped selected
// tab against its border box, so a revealed tab stopped under the strip's
// border and the strip's inline padding scrolled away (scrollLeft 5, not 0,
// after returning to the first tab). Reveal now measures the padded
// scrollport, so the end tabs land at the ends of the scroll range.

const fixtureBundle = build({
  entryPoints: [
    resolve(import.meta.dirname, 'fixtures/tab-bar-padded-reveal.tsx'),
  ],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  write: false,
});

async function mountFixture(page: Page, direction: 'ltr' | 'rtl') {
  const result = await fixtureBundle;
  const javascript = result.outputFiles.find((file) =>
    file.path.endsWith('.js'),
  );
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'));
  if (!javascript || !css) throw new Error('Reveal fixture emitted no JS/CSS');
  await page.setViewportSize({ width: 800, height: 600 });
  await page.setContent(
    `<!doctype html><html dir="${direction}"><body style="margin:0"><div data-reveal-host style="width:320px"></div></body></html>`,
  );
  await page.addStyleTag({
    content: css.text.replace(
      /remify\(([\d.]+)px\)/g,
      (_, pixels: string) => `${String(Number(pixels) / 16)}rem`,
    ),
  });
  // The consumer's strip chrome from the report: a 1px border and 4px
  // inline padding around the tabs.
  await page.addStyleTag({
    content:
      '[data-reveal-host] .kui-tab-bar__tabs { border: 1px solid; padding-inline: 4px; }',
  });
  await page.addScriptTag({ content: javascript.text });
}

const select = (page: Page, name: string) =>
  // A scripted click selects without Playwright scrolling the tab into view
  // first, so only the TabBar's own reveal moves the strip.
  page
    .getByRole('tab', { name })
    .evaluate((button: HTMLElement) => button.click());

const measure = (page: Page, name: string) =>
  page.getByRole('tab', { name }).evaluate((button) => {
    const item = button.closest<HTMLElement>('.kui-tab-bar-item')!;
    const strip = item.parentElement!;
    const style = window.getComputedStyle(strip);
    const port = strip.getBoundingClientRect().left + strip.clientLeft;
    const box = item.getBoundingClientRect();
    return {
      scroll: Math.abs(strip.scrollLeft),
      max: strip.scrollWidth - strip.clientWidth,
      contentWidth:
        strip.clientWidth -
        Number.parseFloat(style.paddingLeft) -
        Number.parseFloat(style.paddingRight),
      tabWidth: box.width,
      // Distance from each padded scrollport edge to the tab; negative
      // means the tab sits in the padding or under the border. The scroll
      // range rounds to whole pixels, so an end tab can sit under a pixel
      // into the padding at the range's end.
      start: box.left - (port + Number.parseFloat(style.paddingLeft)),
      end:
        port +
        strip.clientWidth -
        Number.parseFloat(style.paddingRight) -
        box.right,
    };
  });

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a non-snap content strip reveals end tabs inside its padding (${direction})`, async ({
    page,
  }) => {
    await mountFixture(page, direction);
    const first = 'First terminal session';
    const last = 'Third terminal session';
    await expect(page.getByRole('tab', { name: first })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const initial = await measure(page, first);
    expect(initial.max).toBeGreaterThan(20);
    expect(initial.tabWidth).toBeLessThan(initial.contentWidth);
    expect(initial.scroll).toBe(0);

    await select(page, last);
    await expect(page.getByRole('tab', { name: last })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect
      .poll(async () => {
        const { scroll, max } = await measure(page, last);
        return Math.abs(max - scroll);
      })
      .toBeLessThanOrEqual(1);
    const end = await measure(page, last);
    expect(direction === 'ltr' ? end.end : end.start).toBeGreaterThanOrEqual(
      -1,
    );

    await select(page, first);
    await expect(page.getByRole('tab', { name: first })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect
      .poll(async () => (await measure(page, first)).scroll)
      .toBeLessThanOrEqual(0.5);
    const start = await measure(page, first);
    expect(
      direction === 'ltr' ? start.start : start.end,
    ).toBeGreaterThanOrEqual(-1);
  });
}
