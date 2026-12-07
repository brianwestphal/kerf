import { expect, type Locator, type Page, test } from '@playwright/test';

import { TabBarItem } from '../../dist/tab-bar-item.js';

// The snap mode reserves end room so the last tab can settle at the strip's
// start. That room must stay inside the scroll container: it may lengthen the
// scrollable overflow, never the strip's own box, or an adjacent trailing
// action and the end zone are pushed out of the bar (the twelve-tab drawer
// report this spec reproduces).

// Each case first settles the snap measurement on a wide bar, then narrows it:
// a drawer that opens or loses room to a sibling panel after its tabs were
// measured. `width` narrows the bar inside the wide catalog; `undefined`
// narrows the viewport to a phone and leaves the bar at its natural width.
const setUp = async (page: Page, tabCount: number) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=tab-bar');
  const bar = page.locator('[data-tab-bar-id="raw-action-tab-bar"]');
  await bar.scrollIntoViewIfNeeded();
  const strip = bar.locator('.kui-tab-bar__tabs');
  await bar.evaluate((element, tabCount) => {
    // Wide, but narrow enough that twelve tabs already sit at their shrink
    // floor and scroll (KF-VQ1Z8H: tabs ellipsize before the strip scrolls).
    element.style.width = '960px';
    const strip = element.querySelector<HTMLElement>('.kui-tab-bar__tabs')!;
    const tabs = [
      ...strip.querySelectorAll<HTMLElement>(':scope > .kui-tab-bar-item'),
    ];
    for (const tab of tabs.slice(tabCount)) tab.remove();
    for (let index = tabs.length; index < tabCount; index += 1) {
      const clone = tabs[index % tabs.length]!.cloneNode(true) as HTMLElement;
      clone.querySelectorAll<HTMLElement>('[id]').forEach((node) => {
        node.id = `${node.id}-copy-${index}`;
      });
      clone
        .querySelectorAll<HTMLElement>('[aria-selected]')
        .forEach((node) => node.setAttribute('aria-selected', 'false'));
      strip.append(clone);
    }
    strip.dataset.snapTabs = 'true';
  }, tabCount);
  await expect(strip).toHaveAttribute('data-snap-tabs', 'true');
  await expect(strip.locator(':scope > .kui-tab-bar-item')).toHaveCount(
    tabCount,
  );
  await settle(page);
  return { bar, strip };
};

const narrow = async (page: Page, bar: Locator, width: number | undefined) => {
  if (width === undefined) {
    await page.setViewportSize({ width: 390, height: 900 });
    await bar.evaluate((element) => element.style.removeProperty('width'));
  } else
    await bar.evaluate((element, width) => {
      element.style.width = `${width}px`;
    }, width);
  await bar.scrollIntoViewIfNeeded();
  await settle(page);
};

const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 6;
        const tick = () =>
          frames-- > 0 ? window.requestAnimationFrame(tick) : resolve();
        tick();
      }),
  );

const geometry = (bar: Locator) =>
  bar.evaluate((element) => {
    const box = (selector: string) =>
      element.querySelector(selector)!.getBoundingClientRect();
    const reachable = (selector: string) => {
      const target = element.querySelector<HTMLElement>(selector)!;
      const bounds = target.getBoundingClientRect();
      const hit = document.elementFromPoint(
        bounds.left + bounds.width / 2,
        bounds.top + bounds.height / 2,
      );
      return hit !== null && (target === hit || target.contains(hit));
    };
    const strip = element.querySelector<HTMLElement>('.kui-tab-bar__tabs')!;
    return {
      bar: element.getBoundingClientRect().toJSON() as DOMRect,
      strip: box('.kui-tab-bar__tabs').toJSON() as DOMRect,
      trailing: box('.kui-tab-bar__trailing').toJSON() as DOMRect,
      end: box('.kui-tab-bar__end').toJSON() as DOMRect,
      trailingReachable: reachable('.kui-tab-bar__trailing > .kui-button'),
      endReachable: reachable('.kui-tab-bar__end > .kui-button'),
      extra:
        Number.parseFloat(
          strip.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
        ) || 0,
      scrollWidth: strip.scrollWidth,
      clientWidth: strip.clientWidth,
    };
  });

const expectAllocated = async (bar: Locator) => {
  const measured = await geometry(bar);
  expect(measured.strip.right).toBeLessThanOrEqual(measured.trailing.left + 1);
  expect(measured.trailing.right).toBeLessThanOrEqual(measured.end.left + 1);
  expect(measured.end.right).toBeLessThanOrEqual(measured.bar.right + 1);
  expect(measured.trailingReachable).toBe(true);
  expect(measured.endReachable).toBe(true);
  return measured;
};

for (const [label, width] of [
  ['an 816px bar', 816],
  ['a 390px viewport', undefined],
] as const) {
  test(`snap end room stays inside the strip with twelve tabs in ${label}`, async ({
    page,
  }, testInfo) => {
    const { bar, strip } = await setUp(page, 12);
    expect((await geometry(bar)).extra).toBeGreaterThan(0);
    await narrow(page, bar, width);
    // The measurement must be stable: the extra cannot keep feeding back into
    // a larger strip on later frames. A slow or loaded runner may still be
    // settling at the first samples, so sample (six frames apart) until two
    // consecutive readings agree, bounded by time rather than a sample count;
    // a feedback loop never agrees, and fails at the timeout.
    let previous = (await geometry(bar)).extra;
    await expect
      .poll(
        async () => {
          await settle(page);
          const next = (await geometry(bar)).extra;
          const steady = Math.abs(next - previous) < 0.5;
          previous = next;
          return steady;
        },
        { timeout: 10_000, intervals: [0] },
      )
      .toBe(true);
    const measured = await expectAllocated(bar);
    expect(measured.scrollWidth).toBeGreaterThan(measured.clientWidth);

    // An 816px strip still reserves room so the last tab can settle at the
    // strip's start; a phone strip narrower than the last tab needs none.
    if (width !== undefined) expect(measured.extra).toBeGreaterThan(0);
    if (measured.extra > 0) {
      await strip.evaluate((element) => {
        element.scrollTo({ left: element.scrollWidth, behavior: 'instant' });
      });
      await expect
        .poll(() =>
          strip.evaluate((element) => {
            const last = element
              .querySelectorAll<HTMLElement>(':scope > .kui-tab-bar-item')
              .item(11);
            return Math.abs(
              last.getBoundingClientRect().left -
                element.getBoundingClientRect().left,
            );
          }),
        )
        .toBeLessThan(2);
    }
    await expectAllocated(bar);

    await bar.locator('.kui-tab-bar__trailing > .kui-button').click();
    await bar.locator('.kui-tab-bar__end > .kui-button').click();
    if (testInfo.project.name === 'chromium')
      await bar.screenshot({
        path: testInfo.outputPath(`snap-twelve-${width ?? 'phone'}.png`),
      });
  });
}

test('snap mode reserves no end room when a few tabs fit', async ({ page }) => {
  const { bar } = await setUp(page, 3);
  await narrow(page, bar, 816);
  const measured = await expectAllocated(bar);
  expect(measured.extra).toBe(0);
  expect(measured.scrollWidth).toBeLessThanOrEqual(measured.clientWidth);
});

test('snap end room stops at the padded last tab without a false overflow edge', async ({
  page,
  browserName,
}, testInfo) => {
  for (const dir of ['ltr', 'rtl'] as const) {
    for (const padding of ['4px', 'calc(1% + 4px)']) {
      await page.setViewportSize({ width: 1024, height: 900 });
      await page.goto('/?component=tab-bar');
      const bar = page.locator('[data-tab-bar-id="overflow-tab-bar"]');
      const strip = bar.locator('[data-kui-tab-list]');
      await bar.evaluate(
        (element, { dir, padding, lastTab }) => {
          element.setAttribute('dir', dir);
          element.style.width = '500px';
          element.style.backgroundColor = 'var(--kui-color-surface)';
          element.style.setProperty(
            '--kui-tab-bar-strip-scroll-padding-inline',
            padding,
          );
          const strip = element.querySelector<HTMLElement>(
            '[data-kui-tab-list]',
          )!;
          strip.querySelector('.kui-tab-bar-item:last-child')!.outerHTML =
            lastTab;
          strip.dataset.snapTabs = 'true';
        },
        {
          dir,
          padding,
          lastTab: TabBarItem({
            id: 'last',
            name: 'Files',
            closable: false,
          }).toString(),
        },
      );
      await bar.scrollIntoViewIfNeeded();
      await settle(page);
      await expect(strip).toHaveAttribute(
        'data-scroll-overflow',
        dir === 'ltr' ? 'r' : 'l',
      );
      await strip.evaluate((element, direction) => {
        element.scrollTo({
          left:
            direction === 'rtl' ? -element.scrollWidth : element.scrollWidth,
          behavior: 'instant',
        });
      }, dir);
      await expect(strip).toHaveAttribute(
        'data-scroll-overflow',
        dir === 'ltr' ? 'l' : 'r',
      );
      const end = await strip.evaluate(
        (element, { dir, padding }) => {
          const last = element
            .querySelector('.kui-tab-bar-item:last-child')!
            .getBoundingClientRect();
          const left =
            element.getBoundingClientRect().left + element.clientLeft;
          const right = left + element.clientWidth;
          const expectedPadding =
            4 + (padding === '4px' ? 0 : element.clientWidth / 100);
          return {
            remaining:
              element.scrollWidth -
              element.clientWidth -
              Math.abs(element.scrollLeft),
            paddingDelta:
              (dir === 'rtl' ? right - last.right : last.left - left) -
              expectedPadding,
          };
        },
        { dir, padding },
      );
      expect(Math.abs(end.remaining)).toBeLessThanOrEqual(1);
      // Scroll extents are integer CSS pixels while the tab bounds and
      // percentage padding can be fractional.
      expect(Math.abs(end.paddingDelta)).toBeLessThanOrEqual(1.5);
      if (browserName === 'chromium' && padding === '4px')
        await bar.screenshot({
          path: testInfo.outputPath(`tab-bar-padded-end-${dir}.png`),
        });
    }
  }
});

// KF-NNSAT8: an application re-render morphs the strip and removes its inline
// style, end room included. When layout runs before the wiring notices, the
// shorter content clamps a strip scrolled into the room. The wiring puts the
// room back and returns the strip to where it was, so the tabs never jump.
test('snap end room and scroll position survive a morph that drops the strip style', async ({
  page,
}) => {
  const { bar, strip } = await setUp(page, 12);
  await narrow(page, bar, 816);
  // Settle the last tab at the strip's start: the scroll that needs the room.
  await strip.evaluate((element) => {
    element.scrollLeft = element.scrollWidth - element.clientWidth;
  });
  await settle(page);
  const before = await strip.evaluate((element) => ({
    extra: element.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
    scrollLeft: element.scrollLeft,
  }));
  expect(Number.parseFloat(before.extra)).toBeGreaterThan(0);

  const clamped = await strip.evaluate((element) => {
    // What kerf's morph does to an attribute the template does not render,
    // followed by a synchronous layout read in the same task.
    element.removeAttribute('style');
    return element.scrollLeft;
  });
  expect(clamped).toBeLessThan(before.scrollLeft - 1);
  await settle(page);
  const after = await strip.evaluate((element) => ({
    extra: element.style.getPropertyValue('--kui-tab-bar-snap-end-extra'),
    scrollLeft: element.scrollLeft,
  }));
  expect(after.extra).toBe(before.extra);
  expect(Math.abs(after.scrollLeft - before.scrollLeft)).toBeLessThan(1);
  await expectAllocated(bar);
});
