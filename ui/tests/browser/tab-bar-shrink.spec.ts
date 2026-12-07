import { expect, type Locator, type Page, test } from '@playwright/test';

import { TabBarItem } from '../../dist/tab-bar-item.js';

// KF-VQ1Z8H: in intrinsic allocation a tab gives up width by ellipsizing its
// name down to a floor (its chrome plus a few characters) before the strip
// scrolls. The action zones never shrink, and a wide bar where everything
// fits lays out exactly as before.

const FLOOR_PX = 48;

interface Geometry {
  stripOverflow: boolean;
  zones: number[];
  tabs: {
    width: number;
    nameWidth: number;
    nameScrollWidth: number;
    textWidth: number;
    textOverflow: string;
  }[];
}

const geometry = (bar: Locator) =>
  bar.evaluate((element): Geometry => {
    // Layout widths are fractional, and engines can report the same box a
    // few hundred-thousandths apart between reads (Firefox did in CI), so
    // compare them at a hundredth of a pixel.
    const px = (value: number) => Math.round(value * 100) / 100;
    const strip = element.querySelector<HTMLElement>('.kui-tab-bar__tabs')!;
    const zones = [
      ...element.querySelectorAll<HTMLElement>(
        ':scope > :is(.kui-tab-bar__leading, .kui-tab-bar__trailing, .kui-tab-bar__end)',
      ),
    ].map((zone) => px(zone.getBoundingClientRect().width));
    const tabs = [
      ...strip.querySelectorAll<HTMLElement>(':scope > .kui-tab-bar-item'),
    ].map((tab) => {
      const name = tab.querySelector<HTMLElement>('.kui-tab-bar-item__name')!;
      const range = document.createRange();
      range.selectNodeContents(name);
      return {
        width: px(tab.getBoundingClientRect().width),
        nameWidth: name.clientWidth,
        nameScrollWidth: name.scrollWidth,
        textWidth: px(range.getBoundingClientRect().width),
        textOverflow: window.getComputedStyle(name).textOverflow,
      };
    });
    return {
      stripOverflow: strip.scrollWidth > strip.clientWidth + 1,
      zones,
      tabs,
    };
  });

const setBarWidth = async (bar: Locator, width: number | undefined) => {
  await bar.evaluate((element, value) => {
    element.style.width = value === undefined ? '' : `${value}px`;
  }, width);
  // Two frames: let layout and any ResizeObserver work settle.
  await bar
    .page()
    .evaluate(
      () =>
        new Promise<void>((resolve) =>
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(() => resolve()),
          ),
        ),
    );
};

const truncated = (tab: Geometry['tabs'][number]) =>
  tab.nameScrollWidth > tab.nameWidth;
/** At its floor: the name is no wider than the floor, or is short and whole. */
const atFloor = (tab: Geometry['tabs'][number]) =>
  tab.nameWidth <= Math.min(tab.textWidth, FLOOR_PX) + 1;

const open = async (page: Page, id: string) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=tab-bar');
  const bar = page.locator(`[data-tab-bar-id="${id}"]`);
  await bar.scrollIntoViewIfNeeded();
  return bar;
};

test('a single tab ellipsizes its name before its strip scrolls, and restores', async ({
  page,
}, testInfo) => {
  const bar = await open(page, 'shrinking-tab-bar');
  const tab = bar.getByRole('tab', { name: 'Terminal feedback', exact: true });
  await expect(tab).toBeVisible();

  const wide = await geometry(bar);
  expect(wide.stripOverflow).toBe(false);
  expect(truncated(wide.tabs[0]!)).toBe(false);
  // Wide is unchanged: the name is exactly as wide as its text.
  expect(
    Math.abs(wide.tabs[0]!.nameWidth - wide.tabs[0]!.textWidth),
  ).toBeLessThanOrEqual(1);
  const zones = wide.zones;
  expect(zones).toHaveLength(3);
  const natural = wide.tabs[0]!.width;
  const barWidth = await bar.evaluate(
    (element) => element.getBoundingClientRect().width,
  );

  // Narrow below the tab's intrinsic width: the name ellipsizes and the strip
  // still fits; then down to the floor, past which the strip scrolls.
  const sweep: Geometry[] = [];
  const widths: number[] = [];
  for (let width = barWidth; width >= 300; width -= 12) {
    await setBarWidth(bar, width);
    sweep.push(await geometry(bar));
    widths.push(width);
  }
  for (const step of sweep) {
    // The zones never shrink.
    expect(step.zones).toEqual(zones);
    // The strip overflows only once the tab is at its floor.
    if (step.stripOverflow) expect(atFloor(step.tabs[0]!)).toBe(true);
  }
  const ellipsized = sweep.find(
    (step) => !step.stripOverflow && truncated(step.tabs[0]!),
  );
  expect(ellipsized, 'an ellipsized, non-scrolling step').toBeDefined();
  expect(ellipsized!.tabs[0]!.textOverflow).toBe('ellipsis');
  expect(ellipsized!.tabs[0]!.width).toBeLessThan(natural);
  expect(sweep.at(-1)!.stripOverflow).toBe(true);
  expect(sweep.at(-1)!.tabs[0]!.nameWidth).toBeGreaterThanOrEqual(FLOOR_PX - 1);

  // A truncated tab keeps its full accessible name and gains a title.
  await setBarWidth(bar, widths[sweep.indexOf(ellipsized!)]);
  await expect(tab).toHaveAccessibleName('Terminal feedback');
  await tab.hover();
  await expect(tab).toHaveAttribute('title', 'Terminal feedback');
  if (testInfo.project.name === 'chromium')
    await bar.screenshot({ path: testInfo.outputPath('shrink-narrow.png') });

  // Back to wide: the original geometry returns and the title goes.
  await setBarWidth(bar, undefined);
  const restored = await geometry(bar);
  expect(restored).toEqual(wide);
  await page.mouse.move(0, 0);
  await tab.hover();
  await expect(tab).not.toHaveAttribute('title', /.*/);
});

test('many tabs ellipsize before the strip scrolls; short names never widen', async ({
  page,
}) => {
  const bar = await open(page, 'overflow-tab-bar');
  // Lengthen some names and shorten one, through the rendered sizing copy.
  await bar.evaluate((element) => {
    const rename = (index: number, name: string) => {
      const tab = element.querySelectorAll('.kui-tab-bar-item')[index]!;
      tab
        .querySelector('.kui-tab-bar-item__label')!
        .setAttribute('data-kui-tab-name', name);
      tab.querySelector('.kui-tab-bar-item__name')!.textContent = name;
    };
    rename(1, 'A considerably longer backlog name');
    rename(3, 'Automations for every workspace');
    rename(5, 'All');
  });
  // Wide enough for every tab at its full width.
  await setBarWidth(bar, 2000);
  const wide = await geometry(bar);
  expect(wide.stripOverflow).toBe(false);
  for (const tab of wide.tabs) {
    expect(truncated(tab)).toBe(false);
    expect(Math.abs(tab.nameWidth - tab.textWidth)).toBeLessThanOrEqual(1);
  }
  const barWidth = 2000;

  const sweep: Geometry[] = [];
  for (let width = barWidth; width >= 240; width -= 24) {
    await setBarWidth(bar, width);
    sweep.push(await geometry(bar));
  }
  for (const step of sweep) {
    expect(step.zones).toEqual(wide.zones);
    // Scrolling starts only when every tab is at its floor.
    if (step.stripOverflow)
      for (const tab of step.tabs) expect(atFloor(tab)).toBe(true);
    // The short name is never ellipsized or widened.
    expect(truncated(step.tabs[5]!)).toBe(false);
    expect(step.tabs[5]!.width).toBe(wide.tabs[5]!.width);
  }
  const ellipsized = sweep.find(
    (step) => !step.stripOverflow && step.tabs.filter(truncated).length >= 2,
  );
  expect(ellipsized, 'several tabs ellipsized before scrolling').toBeDefined();
  for (const tab of ellipsized!.tabs.filter(truncated))
    expect(tab.textOverflow).toBe('ellipsis');
  expect(sweep.at(-1)!.stripOverflow).toBe(true);

  // Wide again: unchanged.
  await setBarWidth(bar, barWidth);
  expect(await geometry(bar)).toEqual(wide);
});

test('an intrinsic strip preserves a visible name beside an ellipsizing tab', async ({
  page,
}) => {
  await page.goto('/?component=tabs');
  const bar = page.getByRole('navigation', { name: 'Mixed Project Tabs' });
  const renderTabs = (nameOverflow?: 'visible') =>
    String(
      TabBarItem({
        id: 'project',
        name: 'Project tab',
        selected: true,
        nameOverflow,
      }),
    ) + String(TabBarItem({ id: 'terminal', name: 'Terminal tab' }));
  const render = (nameOverflow?: 'visible') =>
    bar.getByRole('tablist').evaluate((strip, markup) => {
      strip.innerHTML = markup;
    }, renderTabs(nameOverflow));

  await render('visible');
  await setBarWidth(bar, 650);
  const wide = await geometry(bar);
  const narrowWidth = Math.ceil(wide.tabs[0]!.width) + 30;
  await setBarWidth(bar, narrowWidth);
  const mixed = await geometry(bar);
  expect(mixed.stripOverflow).toBe(true);
  expect(mixed.tabs[0]!.nameWidth).toBe(wide.tabs[0]!.nameWidth);
  expect(atFloor(mixed.tabs[1]!)).toBe(true);

  await render();
  const ellipsizing = await geometry(bar);
  expect(ellipsizing.stripOverflow).toBe(true);
  expect(ellipsizing.tabs.every(atFloor)).toBe(true);
});

// KF-SDNA0Z: start and middle ellipses keep a name's distinguishing tail
// visible at a capped width; the full name stays the accessible name and
// becomes the title on hover.
test('tail-preserving tab names show their ends and title their full names', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=tab-bar');
  const bar = page.locator('[data-tab-bar-id="tail-name-tab-bar"]');
  await expect(bar).toBeVisible();
  const visibleTail = (id: string) =>
    bar
      .locator(`[data-tab-id="${id}"]`)
      .first()
      .evaluate((tab) => {
        const name = tab.querySelector<HTMLElement>('.kui-tab-bar-item__name')!;
        const box = name.getBoundingClientRect();
        // The name's last visible glyph (before a trailing direction mark).
        const walker = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
        let text: Text | undefined;
        while (walker.nextNode()) text = walker.currentNode as Text;
        const end = text!.data.replace(/\u200E+$/, '').length;
        const range = document.createRange();
        range.setStart(text!, end - 1);
        range.setEnd(text!, end);
        const glyph = range.getBoundingClientRect();
        return {
          inside:
            glyph.left >= box.left - 0.5 && glyph.right <= box.right + 0.5,
          clipped:
            name.scrollWidth > name.clientWidth ||
            [...name.children].some(
              (part) =>
                (part as HTMLElement).scrollWidth >
                (part as HTMLElement).clientWidth,
            ),
        };
      });
  for (const id of ['tail-run-q69', 'tail-run-q6a', 'tail-path'])
    expect(await visibleTail(id)).toEqual({ inside: true, clipped: true });
  await expect(
    bar.getByRole('tab', { name: 'Release train: run Q6A1C2D3', exact: true }),
  ).toBeVisible();
  const path = bar.getByRole('tab', {
    name: 'ui/src/components/navigation/tab-bar.tsx',
    exact: true,
  });
  await path.hover();
  await expect(path).toHaveAttribute(
    'title',
    'ui/src/components/navigation/tab-bar.tsx',
  );
});

test('middle-truncated tab can keep its identity suffix whole', async ({
  page,
}, testInfo) => {
  await page.goto('/?component=tab-bar');
  const render = (nameTruncatePriority?: 'suffix') =>
    String(
      TabBarItem({
        id: nameTruncatePriority ?? 'default',
        name: 'Release train: run Q69G5FB0',
        nameTruncate: 'middle',
        nameTruncateKeep: 12,
        nameTruncatePriority,
        closable: false,
      }),
    );
  await page.evaluate(
    ([headFirst, suffixFirst]) => {
      const fixture = document.createElement('div');
      fixture.dataset.testTabSuffixPriority = '';
      fixture.style.cssText =
        'display:flex;flex-direction:column;align-items:flex-start;width:max-content;padding:12px;background:white';
      fixture.innerHTML = `${headFirst}${suffixFirst}`;
      document.body.append(fixture);
    },
    [render(), render('suffix')],
  );
  const pair = page.locator('[data-test-tab-suffix-priority]');
  const nameWidth = await pair.evaluate((element) => {
    const suffix = element.querySelector<HTMLElement>(
      '[data-name-truncate-priority="suffix"] .kui-tab-bar-item__name-tail',
    )!;
    // Leave less than 1em for the head, but room for the whole tail.
    const width = Math.ceil(suffix.getBoundingClientRect().width) + 4;
    for (const item of element.querySelectorAll<HTMLElement>(
      '.kui-tab-bar-item',
    ))
      item.style.setProperty(
        '--kui-tab-bar-item-label-max-width',
        `${width}px`,
      );
    return width;
  });
  expect(nameWidth).toBeLessThan(110);
  const geometry = await pair.evaluate((element) =>
    [...element.querySelectorAll<HTMLElement>('.kui-tab-bar-item')].map(
      (item) => {
        const head = item.querySelector<HTMLElement>(
          '.kui-tab-bar-item__name-head',
        )!;
        const tail = item.querySelector<HTMLElement>(
          '.kui-tab-bar-item__name-tail',
        )!;
        const name = item.querySelector<HTMLElement>(
          '.kui-tab-bar-item__name',
        )!;
        return {
          headWidth: head.getBoundingClientRect().width,
          headContentOpacity: window.getComputedStyle(
            head.querySelector<HTMLElement>(
              '.kui-tab-bar-item__name-head-content',
            ) ?? head,
          ).opacity,
          tailClipped: tail.scrollWidth > tail.clientWidth + 1,
          tailOverflow: window.getComputedStyle(tail).textOverflow,
          tailInside:
            tail.getBoundingClientRect().right <=
            name.getBoundingClientRect().right + 1,
        };
      },
    ),
  );
  expect(geometry).toHaveLength(2);
  expect(geometry[0]!.tailClipped).toBe(true);
  expect(geometry[1]!.headWidth).toBeLessThan(geometry[0]!.headWidth);
  expect(geometry[1]!.headContentOpacity).toBe('0');
  expect(geometry[1]!.tailClipped).toBe(false);
  expect(geometry[1]!.tailOverflow).toBe('clip');
  expect(geometry[1]!.tailInside).toBe(true);
  await pair.scrollIntoViewIfNeeded();
  await pair.screenshot({
    path: testInfo.outputPath('tab-suffix-priority.png'),
  });
  const wide = await pair.evaluate(async (element) => {
    const item = element.querySelector<HTMLElement>(
      '[data-name-truncate-priority="suffix"]',
    )!;
    item.style.setProperty('--kui-tab-bar-item-label-max-width', '320px');
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => resolve()),
      ),
    );
    const head = item.querySelector<HTMLElement>(
      '.kui-tab-bar-item__name-head',
    )!;
    return {
      opacity: window.getComputedStyle(
        head.querySelector<HTMLElement>(
          '.kui-tab-bar-item__name-head-content',
        )!,
      ).opacity,
      clipped: head.scrollWidth > head.clientWidth + 1,
    };
  });
  expect(wide).toEqual({ opacity: '1', clipped: false });
});
