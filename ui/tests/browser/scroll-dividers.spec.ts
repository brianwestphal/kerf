import { resolve } from 'node:path';

import { expect, type Locator, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

// Scroll dividers: the line between pinned chrome and scrolling content shows
// only while content is scrolled away from that edge — the near edge hides at
// the scroll start, the far edge at the scroll end and whenever nothing
// overflows. wireScrollDividers reports the state; each component draws its
// own line, and no state moves the chrome, the content, or a tab.

const fixtureBundle = build({
  entryPoints: [resolve(import.meta.dirname, 'fixtures/scroll-dividers.tsx')],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  write: false,
});

async function mountFixture(page: Page, width = 1100): Promise<void> {
  const result = await fixtureBundle;
  const javascript = result.outputFiles.find((file) =>
    file.path.endsWith('.js'),
  );
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'));
  if (!javascript || !css)
    throw new Error('Scroll-divider fixture emitted no JS');
  await page.setViewportSize({ width, height: 900 });
  await page.setContent(
    '<!doctype html><html><body><div class="kui-app-root" data-fixture-root></div></body></html>',
  );
  await page.addStyleTag({
    content: css.text.replace(
      /remify\(([\d.]+)px\)/g,
      (_, pixels: string) => `${String(Number(pixels) / 16)}rem`,
    ),
  });
  await page.addScriptTag({ content: javascript.text });
  await page.locator('[data-case="targets"] [data-component="list"]').waitFor();
}

/** Whether an inset-shadow divider (or a pseudo-element's fill) is showing. */
async function shows(locator: Locator, pseudo?: '::before' | '::after') {
  return locator.evaluate((element, which) => {
    const style = window.getComputedStyle(element, which ?? null);
    const paint = which ? style.backgroundColor : style.boxShadow;
    // A multi-sided divider is several inset shadows: any opaque one shows.
    return (
      paint.match(/rgba?\([^)]*\)|color\([^)]*\)|oklch\([^)]*\)/g) ?? []
    ).some((color) => !/^rgba\([^)]*,\s*0\)$|\/\s*0\)$/.test(color));
  }, pseudo);
}

async function scroll(
  scroller: Locator,
  to: 'start' | 'middle' | 'end',
  axis: 'block' | 'inline' = 'block',
) {
  await scroller.evaluate(
    (element, [position, direction]) => {
      const vertical = direction === 'block';
      const max = vertical
        ? element.scrollHeight - element.clientHeight
        : element.scrollWidth - element.clientWidth;
      const rtl = window.getComputedStyle(element).direction === 'rtl';
      const amount =
        position === 'start' ? 0 : position === 'middle' ? max / 2 : max;
      if (vertical) element.scrollTop = amount;
      else element.scrollLeft = rtl ? -amount : amount;
    },
    [to, axis] as const,
  );
  // Scroll events are dispatched with the next rendering update.
  await scroller.evaluate(
    () =>
      new Promise((done) =>
        window.requestAnimationFrame(() => done(undefined)),
      ),
  );
}

/**
 * Whether a TabBar shows its overflow divider on the strip's left or right
 * edge: a rail draws a line with the bar's pseudo-element on that edge; a
 * bordered (segmented or inspector) track colors that side of its border.
 */
async function stripEdge(bar: Locator, side: 'left' | 'right') {
  const presentation = await bar.getAttribute('data-presentation');
  if (presentation !== 'rail') {
    return bar.locator('.kui-tab-bar__tabs').evaluate((strip, which) => {
      const style = window.getComputedStyle(strip);
      return (
        (which === 'left' ? style.borderLeftColor : style.borderRightColor) !==
        style.borderTopColor
      );
    }, side);
  }
  const rtl =
    (await bar.getAttribute('dir')) === 'rtl' ||
    (await bar.evaluate(
      (element) => window.getComputedStyle(element).direction,
    )) === 'rtl';
  const pseudo = (side === 'left') !== rtl ? '::before' : '::after';
  return shows(bar, pseudo);
}

/** Whether a top border is drawn in an opaque color (a scroll divider). */
const edge = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return (
      style.borderTopWidth !== '0px' &&
      !/^rgba\([^)]*,\s*0\)$|^transparent$/.test(style.borderTopColor)
    );
  });

const rects = (locator: Locator, selectors: string[]) =>
  locator.evaluate(
    (element, list) =>
      list.map((selector) => {
        const box = element.querySelector(selector)!.getBoundingClientRect();
        return [box.left, box.top, box.width, box.height].map(Math.round);
      }),
    selectors,
  );

test.describe('scroll dividers', () => {
  test('Pane chrome follows the selected PagedView page and preserves its offset', async ({
    page,
    browserName,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [1100, 390]) {
      await mountFixture(page, width);
      const region = page.locator('[data-case="pane-paged"]');
      const header = region.locator('.kui-pane__header');
      const footer = region.locator('.kui-pane__footer');
      const paged = region.locator('#sidebar-pages');
      const project = paged.locator('[data-paged-view-page="project"]');
      const stats = paged.locator('[data-paged-view-page="stats"]');
      const statsDot = paged.getByRole('tab', { name: /Host Stats/ });
      await region.scrollIntoViewIfNeeded();
      await expect(header).not.toHaveAttribute('data-scroll-divider');
      await expect(footer).toHaveAttribute('data-scroll-divider', 't');
      await scroll(project, 'middle');
      await expect(header).toHaveAttribute('data-scroll-divider', 'b');
      await expect(footer).toHaveAttribute('data-scroll-divider', 't');
      const saved = await project.evaluate((node) => node.scrollTop);
      if (browserName === 'chromium') {
        await expect.poll(() => shows(header)).toBe(true);
        await expect.poll(() => shows(footer)).toBe(true);
        await region.screenshot({
          path: testInfo.outputPath(`pane-paged-dividers-${width}.png`),
        });
      }

      await statsDot.click();
      await expect(paged).toHaveAttribute('data-page', 'stats');
      await expect(header).not.toHaveAttribute('data-scroll-divider');
      await expect(footer).toHaveAttribute('data-scroll-divider', 't');
      await expect(project).not.toHaveAttribute('data-scroll-overflow');
      await scroll(stats, 'end');
      await expect(header).toHaveAttribute('data-scroll-divider', 'b');
      await expect(footer).not.toHaveAttribute('data-scroll-divider');

      await statsDot.press('ArrowLeft');
      await expect(paged).toHaveAttribute('data-page', 'project');
      await expect(footer).toHaveAttribute('data-scroll-divider', 't');
      expect(await project.evaluate((node) => node.scrollTop)).toBe(saved);
      const viewport = paged.locator('.kui-paged-view__viewport');
      await viewport.hover();
      await page.mouse.wheel(width, 0);
      await expect(paged).toHaveAttribute('data-page', 'stats');
      await expect(header).toHaveAttribute('data-scroll-divider', 'b');
      await expect(footer).not.toHaveAttribute('data-scroll-divider');
    }
  });

  test('duplicate registration keeps the page responsive and survives either disposer', async ({
    page,
  }) => {
    await mountFixture(page);
    const content = page.locator(
      '[data-case="pane-scroll"] .kui-pane__content',
    );
    const header = page.locator('[data-case="pane-scroll"] .kui-pane__header');
    await page.evaluate(() => {
      (window as unknown as { stopDuplicate: () => void }).stopDuplicate = (
        window as unknown as {
          installDuplicateScrollDividers: () => () => void;
        }
      ).installDuplicateScrollDividers();
    });
    await scroll(content, 'middle');
    expect(await header.getAttribute('data-scroll-divider')).toBe('b');
    await page.evaluate(() =>
      (
        window as unknown as { disposeScrollDividers: () => void }
      ).disposeScrollDividers(),
    );
    await scroll(content, 'start');
    await scroll(content, 'middle');
    expect(await header.getAttribute('data-scroll-divider')).toBe('b');
    await page.evaluate(() =>
      (window as unknown as { stopDuplicate: () => void }).stopDuplicate(),
    );
    expect(await header.getAttribute('data-scroll-divider')).toBeNull();
  });

  test('a Pane shows each chrome divider only while content hides beyond it, without moving anything', async ({
    page,
  }) => {
    await mountFixture(page);
    const pane = page.locator(
      '[data-case="pane-scroll"] [data-component="pane"]',
    );
    const header = pane.locator(':scope > .kui-pane__header');
    const footer = pane.locator(':scope > .kui-pane__footer');
    const content = pane.locator(':scope > .kui-pane__content');
    const parts = [
      ':scope > .kui-pane__header',
      ':scope > .kui-pane__content',
      ':scope > .kui-pane__footer',
    ];
    const geometry = await rects(pane, parts);

    expect(await shows(header)).toBe(false);
    expect(await shows(footer)).toBe(true);

    await scroll(content, 'middle');
    expect(await content.getAttribute('data-scroll-overflow')).toBe('tb');
    expect(await shows(header)).toBe(true);
    expect(await shows(footer)).toBe(true);
    expect(await rects(pane, parts)).toEqual(geometry);

    await scroll(content, 'end');
    expect(await shows(header)).toBe(true);
    expect(await shows(footer)).toBe(false);
    expect(await rects(pane, parts)).toEqual(geometry);

    await scroll(content, 'start');
    expect(await shows(header)).toBe(false);
    expect(await shows(footer)).toBe(true);
  });

  test('content that grows deep inside a scroller is measured without a structural refresh', async ({
    page,
  }) => {
    await mountFixture(page);
    const content = page.locator('[data-case="pane-fits"] .kui-pane__content');
    const footer = page.locator('[data-case="pane-fits"] .kui-pane__footer');
    expect(await content.getAttribute('data-scroll-overflow')).toBeNull();
    // Grow the first item's own subtree (no child-list change of the
    // scroller), as a row morph would: the ResizeObserver reports it.
    await content.evaluate((element) => {
      const item = element.firstElementChild!;
      for (let line = 0; line < 30; line += 1) {
        const row = document.createElement('div');
        row.textContent = `Line ${String(line)}`;
        item.append(row);
      }
      item.classList.add('selected');
    });
    await expect
      .poll(() => content.getAttribute('data-scroll-overflow'))
      .toBe('b');
    expect(await footer.getAttribute('data-scroll-divider')).toBe('t');
    await content.evaluate((element) => {
      element.firstElementChild!.replaceChildren('Item 1');
    });
    await expect
      .poll(() => content.getAttribute('data-scroll-overflow'))
      .toBeNull();
    expect(await footer.getAttribute('data-scroll-divider')).toBeNull();
  });

  test('an absolutely positioned descendant that extends the scroll area is measured in the next frame', async ({
    page,
  }) => {
    await mountFixture(page);
    const content = page.locator('[data-case="pane-fits"] .kui-pane__content');
    const footer = page.locator('[data-case="pane-fits"] .kui-pane__footer');
    expect(await content.getAttribute('data-scroll-overflow')).toBeNull();
    // Like an anchored popup: no direct child of the scroller changes size,
    // so only the frame re-measure after the mutation can see it.
    await content.evaluate((element) => {
      const item = element.firstElementChild as HTMLElement;
      item.style.position = 'relative';
      const popup = document.createElement('div');
      popup.dataset.testPopup = '';
      popup.style.cssText =
        'position:absolute;inset-block-start:0;block-size:2000px;inline-size:1px';
      item.append(popup);
    });
    await expect
      .poll(() => content.getAttribute('data-scroll-overflow'))
      .toBe('b');
    expect(await footer.getAttribute('data-scroll-divider')).toBe('t');
    await content.evaluate((element) => {
      element.querySelector('[data-test-popup]')!.remove();
    });
    await expect
      .poll(() => content.getAttribute('data-scroll-overflow'))
      .toBeNull();
  });

  test('a content or structural render is measured after the frame lays out, not in the mutation callback', async ({
    page,
  }) => {
    await mountFixture(page);
    const content = page.locator('[data-case="pane-fits"] .kui-pane__content');
    const footer = page.locator('[data-case="pane-fits"] .kui-pane__footer');
    expect(await content.getAttribute('data-scroll-overflow')).toBeNull();
    for (const structural of [false, true]) {
      // Count this scroller's extent reads, then render into it and let the
      // mutation callbacks run: nothing may read layout yet.
      const result = await content.evaluate(async (element, nested) => {
        let reads = 0;
        const native = Object.getOwnPropertyDescriptor(
          Element.prototype,
          'scrollHeight',
        )!.get!;
        Object.defineProperty(element, 'scrollHeight', {
          configurable: true,
          get() {
            reads++;
            return native.call(this);
          },
        });
        const item = element.firstElementChild as HTMLElement;
        const added = document.createElement('div');
        added.dataset.testGrowth = '';
        // A nested element with a structural class makes the render re-read
        // the pairings too.
        if (nested) added.className = 'kui-pane';
        added.style.blockSize = '2000px';
        item.append(added);
        // The mutation callbacks run as microtasks, before any frame, and an
        // animation frame callback runs before the frame's layout: neither
        // may read the extent of the freshly rendered tree.
        for (let turn = 0; turn < 5; turn++) await Promise.resolve();
        const afterCallbacks = reads;
        const beforeLayout = await new Promise<number>((resolve) =>
          globalThis.requestAnimationFrame(() => resolve(reads)),
        );
        await new Promise((resolve) =>
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(resolve),
          ),
        );
        Reflect.deleteProperty(element, 'scrollHeight');
        return {
          beforeFrame: afterCallbacks + beforeLayout,
          afterFrame: reads,
          overflow: element.getAttribute('data-scroll-overflow'),
        };
      }, structural);
      expect(result.beforeFrame).toBe(0);
      expect(result.afterFrame).toBeGreaterThan(0);
      expect(result.overflow).toBe('b');
      expect(await footer.getAttribute('data-scroll-divider')).toBe('t');
      await content.evaluate((element) => {
        element.querySelector('[data-test-growth]')!.remove();
      });
      await expect
        .poll(() => content.getAttribute('data-scroll-overflow'))
        .toBeNull();
    }
  });

  test('content that fits shows no divider; always and none override the scroll state', async ({
    page,
  }) => {
    await mountFixture(page);
    const chrome = (name: string, slot: 'header' | 'footer') =>
      page.locator(
        `[data-case="${name}"] [data-component="pane"] > .kui-pane__${slot}`,
      );
    expect(await shows(chrome('pane-fits', 'header'))).toBe(false);
    expect(await shows(chrome('pane-fits', 'footer'))).toBe(false);
    expect(await shows(chrome('pane-always', 'header'))).toBe(true);
    expect(await shows(chrome('pane-always', 'footer'))).toBe(true);
    const none = page.locator(
      '[data-case="pane-none"] [data-component="pane"] > .kui-pane__content',
    );
    await scroll(none, 'middle');
    expect(await none.getAttribute('data-scroll-overflow')).toBe('tb');
    expect(await shows(chrome('pane-none', 'header'))).toBe(false);
    expect(await shows(chrome('pane-none', 'footer'))).toBe(false);
  });

  test('a Workbench draws one divider under its header chrome and over its footer chrome, and rails follow their own scroll', async ({
    page,
  }) => {
    await mountFixture(page);
    const bench = page.locator('[data-case="workbench"]');
    const main = bench.locator(
      '[data-workbench-main] > [data-component="pane"]',
    );
    const mainContent = main.locator(':scope > .kui-pane__content');
    const mainHeader = main.locator(':scope > .kui-pane__header');
    const mainFooter = main.locator(':scope > .kui-pane__footer');
    // No toolbar or header list draws a divider of its own any more.
    for (const toolbar of await main
      .locator('[data-component="toolbar"], [data-component="list"]')
      .all())
      expect(await toolbar.getAttribute('divider-sides')).toBeNull();
    expect(await shows(mainHeader)).toBe(false);
    expect(await shows(mainFooter)).toBe(true);
    await scroll(mainContent, 'end');
    expect(await shows(mainHeader)).toBe(true);
    expect(await shows(mainFooter)).toBe(false);

    const rail = bench.locator('#bench-left-rail [data-component="pane"]');
    const railHeader = rail.locator(':scope > .kui-pane__header');
    expect(await shows(railHeader)).toBe(false);
    await scroll(rail.locator(':scope > .kui-pane__content'), 'middle');
    expect(await shows(railHeader)).toBe(true);
  });

  for (const presentation of ['rail', 'segmented', 'inspector'] as const) {
    test(`a ${presentation} TabBar marks each side of its strip with tabs out of view, without moving a tab`, async ({
      page,
    }) => {
      await mountFixture(page);
      const bar = page.locator(
        `[data-case="tabs-${presentation}"] .kui-tab-bar`,
      );
      const strip = bar.locator('.kui-tab-bar__tabs');
      const parts = [
        '.kui-tab-bar__leading',
        '.kui-tab-bar__tabs',
        '.kui-tab-bar__trailing',
      ];
      const geometry = await rects(bar, parts);
      const gap = await bar.evaluate((element) => {
        const leading = element
          .querySelector('.kui-tab-bar__leading')!
          .getBoundingClientRect();
        const tabs = element
          .querySelector('.kui-tab-bar__tabs')!
          .getBoundingClientRect();
        const trailing = element
          .querySelector('.kui-tab-bar__trailing')!
          .getBoundingClientRect();
        return [tabs.left - leading.right, trailing.left - tabs.right].map(
          Math.round,
        );
      });
      // The divider pseudo-elements take no room: zones keep the 8px gap.
      expect(gap).toEqual([8, 8]);

      expect(await strip.getAttribute('data-scroll-overflow')).toBe('r');
      expect(await stripEdge(bar, 'left')).toBe(false);
      expect(await stripEdge(bar, 'right')).toBe(true);

      await scroll(strip, 'middle', 'inline');
      expect(await stripEdge(bar, 'left')).toBe(true);
      expect(await stripEdge(bar, 'right')).toBe(true);
      expect(await rects(bar, parts)).toEqual(geometry);

      await scroll(strip, 'end', 'inline');
      expect(await stripEdge(bar, 'left')).toBe(true);
      expect(await stripEdge(bar, 'right')).toBe(false);

      // The strip itself never moves or resizes.
      const edges = await bar.evaluate((element) => {
        const tabs = element
          .querySelector('.kui-tab-bar__tabs')!
          .getBoundingClientRect();
        return { left: Math.round(tabs.left), right: Math.round(tabs.right) };
      });
      expect(edges.left).toBe(geometry[1]![0]);
      expect(edges.right).toBe(geometry[1]![0]! + geometry[1]![2]!);

      // Wide enough for every tab: no divider on either side.
      await bar.evaluate((element) => {
        element.parentElement!.style.width = '1600px';
      });
      await expect(strip).not.toHaveAttribute('data-scroll-overflow');
      expect(await stripEdge(bar, 'left')).toBe(false);
      expect(await stripEdge(bar, 'right')).toBe(false);
    });
  }

  test('a right-to-left strip draws the divider on the side with hidden tabs', async ({
    page,
  }) => {
    await mountFixture(page);
    const bar = page.locator('[data-case="tabs-rtl"] .kui-tab-bar');
    const strip = bar.locator('.kui-tab-bar__tabs');
    // At the start (the right edge) tabs are hidden on the left, which is the
    // strip's inline end: the ::after line, drawn on the left.
    expect(await strip.getAttribute('data-scroll-overflow')).toBe('l');
    expect(await shows(bar, '::before')).toBe(false);
    expect(await shows(bar, '::after')).toBe(true);
    expect(await stripEdge(bar, 'left')).toBe(true);
    await scroll(strip, 'end', 'inline');
    expect(await strip.getAttribute('data-scroll-overflow')).toBe('r');
    expect(await shows(bar, '::before')).toBe(true);
    expect(await shows(bar, '::after')).toBe(false);
    expect(await stripEdge(bar, 'right')).toBe(true);
  });

  test('a NavStack draws its chrome and bottom-toolbar dividers from the active view, across push and pop, without moving anything', async ({
    page,
  }) => {
    await mountFixture(page);
    const stack = page.locator('[data-case="nav-stack"] .kui-nav-stack');
    const chrome = stack.locator(':scope > .kui-nav-stack__chrome');
    const bottom = stack.locator(':scope > .kui-nav-stack__bottom');
    const list = stack.locator('[data-nav-key="list"]');
    const parts = [
      ':scope > .kui-nav-stack__chrome',
      ':scope > .kui-nav-stack__viewport',
      ':scope > .kui-nav-stack__bottom',
    ];
    const geometry = await rects(stack, parts);

    expect(await shows(chrome, '::after')).toBe(false);
    expect(await edge(bottom)).toBe(true);

    await scroll(list, 'middle');
    expect(await list.getAttribute('data-scroll-overflow')).toBe('tb');
    expect(await shows(chrome, '::after')).toBe(true);
    expect(await edge(bottom)).toBe(true);
    expect(await rects(stack, parts)).toEqual(geometry);

    await scroll(list, 'end');
    expect(await shows(chrome, '::after')).toBe(true);
    expect(await edge(bottom)).toBe(false);
    expect(await rects(stack, parts)).toEqual(geometry);

    // Push a detail that fits: the chrome keys on it, not the list beneath.
    await page.evaluate(() =>
      (window as unknown as { pushDetail: () => void }).pushDetail(),
    );
    const detail = stack.locator('[data-nav-key="detail"]');
    await expect(detail).toHaveAttribute('data-nav-active', 'true');
    await expect(list).not.toHaveAttribute('data-scroll-overflow');
    expect(await shows(chrome, '::after')).toBe(false);
    expect(await edge(bottom)).toBe(false);

    // Pop: the list is back, still scrolled to its end.
    await stack.locator('[data-nav-back]').click();
    await expect(detail).toHaveCount(0);
    await expect(list).toHaveAttribute('data-scroll-overflow', 't');
    expect(await shows(chrome, '::after')).toBe(true);
    expect(await edge(bottom)).toBe(false);
    await scroll(list, 'start');
    expect(await shows(chrome, '::after')).toBe(false);
    expect(await edge(bottom)).toBe(true);

    // The live chrome positions its line; a cross-fade copy stays absolute.
    expect(
      await stack.evaluate((element) => {
        const copy = element.ownerDocument.createElement('div');
        copy.className = 'kui-nav-stack__chrome kui-nav-stack__chrome-copy';
        element.append(copy);
        const positions = [
          window.getComputedStyle(
            element.querySelector('.kui-nav-stack__chrome')!,
          ).position,
          window.getComputedStyle(copy).position,
        ];
        copy.remove();
        return positions;
      }),
    ).toEqual(['relative', 'absolute']);
  });

  test('a NavStack view composes pinned header and footer around its Pane scroller', async ({
    page,
  }) => {
    await mountFixture(page);
    const stack = page.locator('[data-case="nav-stack-pane"] .kui-nav-stack');
    const chrome = stack.locator(':scope > .kui-nav-stack__chrome');
    const bottom = stack.locator(':scope > .kui-nav-stack__bottom');
    const view = stack.locator('[data-nav-key="pane"]');
    const pane = view.locator(':scope > [data-component="pane"]');
    const content = pane.locator(':scope > .kui-pane__content');
    const header = pane.locator(':scope > .kui-pane__header');
    const footer = pane.locator(':scope > .kui-pane__footer');
    const parts = [
      ':scope > .kui-nav-stack__chrome',
      '[data-nav-key="pane"] > [data-component="pane"] > .kui-pane__header',
      '[data-nav-key="pane"] > [data-component="pane"] > .kui-pane__content',
      '[data-nav-key="pane"] > [data-component="pane"] > .kui-pane__footer',
      ':scope > .kui-nav-stack__bottom',
    ];

    // The sole Pane fills the view: the view never scrolls, the Pane's
    // content does, and its bottom reaches the bottom toolbar.
    const [viewBox, paneBox] = await Promise.all(
      [view, pane].map((locator) =>
        locator.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return [box.top, box.bottom].map(Math.round);
        }),
      ),
    );
    expect(paneBox).toEqual(viewBox);
    await expect(view).not.toHaveAttribute('data-scroll-overflow');
    await expect(content).toHaveAttribute('data-scroll-overflow', 'b');
    await expect(content).toHaveAttribute('aria-label', 'Pane Items');
    expect(await edge(bottom)).toBe(false);
    expect(await shows(header)).toBe(false);
    expect(await shows(footer)).toBe(true);
    const geometry = await rects(stack, parts);

    // Scrolling the content keeps the header pinned: the header draws the
    // line under itself, the stack's chrome does not double it, and the
    // Pane Footer draws the lower line, so the stack does not double it.
    await scroll(content, 'middle');
    expect(await shows(header)).toBe(true);
    expect(await shows(chrome, '::after')).toBe(false);
    expect(await edge(bottom)).toBe(false);
    expect(await shows(footer)).toBe(true);
    expect(await rects(stack, parts)).toEqual(geometry);
    await scroll(content, 'end');
    expect(await edge(bottom)).toBe(false);
    expect(await shows(footer)).toBe(false);
    expect(await rects(stack, parts)).toEqual(geometry);
    await stack.screenshot({ path: 'test-results/nav-pane-wide.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await stack.screenshot({ path: 'test-results/nav-pane-narrow.png' });
  });

  test('NavStack automatic separators follow the active sunken Pane and hidden suppresses both edges', async ({
    page,
  }) => {
    for (const width of [1100, 390]) {
      await mountFixture(page, width);
      const stack = page.locator(
        '[data-case="nav-stack-separator"] .kui-nav-stack',
      );
      const chrome = stack.locator(':scope > .kui-nav-stack__chrome');
      const bottom = stack.locator(':scope > .kui-nav-stack__bottom');
      const parts = [
        ':scope > .kui-nav-stack__chrome',
        ':scope > .kui-nav-stack__viewport',
        ':scope > .kui-nav-stack__bottom',
      ];
      const layout = async () => {
        const boxes = await rects(stack, parts);
        return boxes.map(([x, y, width, height]) => [
          x,
          y - boxes[0][1],
          width,
          height,
        ]);
      };
      const geometry = await layout();
      await expect(stack).toHaveAttribute('data-separator', 'auto');
      expect(await shows(chrome, '::after')).toBe(false);
      expect(await edge(bottom)).toBe(false);

      await page.evaluate(() =>
        (
          window as unknown as { pushSunkenSeparatorView: () => void }
        ).pushSunkenSeparatorView(),
      );
      await expect(stack.locator('[data-nav-key="sunken"]')).toHaveAttribute(
        'data-nav-active',
        'true',
      );
      await expect(
        stack.locator('[data-nav-key="sunken"] > [data-component="pane"]'),
      ).toHaveAttribute('data-appearance', 'sunken');
      expect(await shows(chrome, '::after')).toBe(true);
      expect(await edge(bottom)).toBe(true);
      expect(await layout()).toEqual(geometry);
      await stack.screenshot({
        path: `test-results/nav-stack-separator-sunken-${width}.png`,
      });

      await stack.locator('[data-nav-back]').click();
      await expect(stack.locator('[data-nav-key="sunken"]')).toHaveCount(0);
      expect(await shows(chrome, '::after')).toBe(false);
      expect(await edge(bottom)).toBe(false);
      expect(await layout()).toEqual(geometry);

      const hidden = page.locator(
        '[data-case="nav-stack-separator-hidden"] .kui-nav-stack',
      );
      await expect(hidden).toHaveAttribute('data-separator', 'hidden');
      expect(
        await shows(
          hidden.locator(':scope > .kui-nav-stack__chrome'),
          '::after',
        ),
      ).toBe(false);
      expect(
        await edge(hidden.locator(':scope > .kui-nav-stack__bottom')),
      ).toBe(false);
      if (width === 390)
        await hidden.screenshot({
          path: 'test-results/nav-stack-separator-hidden-390.png',
        });
    }
  });

  test('a TabScaffold scene that is a Pane is filled by it, so the bar keys on the Pane content under a pinned header', async ({
    page,
  }) => {
    await mountFixture(page);
    const scaffold = page.locator('[data-case="tab-scaffold-pane"]');
    const bar = scaffold.locator('.kui-tab-scaffold__bar');
    const scene = scaffold.locator('[data-tab-scaffold-scene="pane"]');
    const pane = scene.locator(':scope > [data-component="pane"]');
    const content = pane.locator(':scope > .kui-pane__content');
    const header = pane.locator(':scope > .kui-pane__header');
    const parts = [
      '[data-tab-scaffold-scene="pane"] > [data-component="pane"] > .kui-pane__header',
      '[data-tab-scaffold-scene="pane"] > [data-component="pane"] > .kui-pane__content',
      '.kui-tab-scaffold__bar',
    ];

    const [sceneBox, paneBox] = await Promise.all(
      [scene, pane].map((locator) =>
        locator.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return [box.top, box.bottom].map(Math.round);
        }),
      ),
    );
    expect(paneBox).toEqual(sceneBox);
    await expect(scene).not.toHaveAttribute('data-scroll-overflow');
    await expect(content).toHaveAttribute('data-scroll-overflow', 'b');
    expect(await edge(bar)).toBe(true);
    expect(await shows(header)).toBe(false);
    const geometry = await rects(scaffold, parts);

    await scroll(content, 'middle');
    expect(await shows(header)).toBe(true);
    expect(await edge(bar)).toBe(true);
    expect(await rects(scaffold, parts)).toEqual(geometry);
    await scroll(content, 'end');
    expect(await edge(bar)).toBe(false);
    expect(await rects(scaffold, parts)).toEqual(geometry);
  });

  test("a TabScaffold bar shows its divider only while the active scene's content continues below it", async ({
    page,
  }) => {
    await mountFixture(page);
    const scaffold = page.locator('[data-case="tab-scaffold"]');
    const bar = scaffold.locator('.kui-tab-scaffold__bar');
    const view = scaffold.locator('[data-nav-key="feed"]');
    const nestedChrome = scaffold.locator('.kui-nav-stack__chrome');
    const box = () =>
      bar.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return [rect.top, rect.height].map(Math.round);
      });
    const barGeometry = await box();

    expect(await edge(bar)).toBe(true);
    expect(await shows(nestedChrome, '::after')).toBe(false);
    await scroll(view, 'middle');
    expect(await edge(bar)).toBe(true);
    expect(await shows(nestedChrome, '::after')).toBe(true);
    await scroll(view, 'end');
    expect(await edge(bar)).toBe(false);
    expect(await box()).toEqual(barGeometry);

    // The About scene fits; the Feed scene keeps its scroll state.
    await bar.locator('[data-tab-scaffold-tab="about"]').click();
    await expect(
      scaffold.locator('[data-tab-scaffold-scene="about"]'),
    ).toHaveAttribute('data-active', 'true');
    expect(await edge(bar)).toBe(false);
    await bar.locator('[data-tab-scaffold-tab="feed"]').click();
    await expect(view).toHaveAttribute('data-scroll-overflow', 't');
    expect(await edge(bar)).toBe(false);
    await scroll(view, 'start');
    expect(await edge(bar)).toBe(true);
  });

  test('NavStack and TabScaffold chromeDividers: always draws without scroll state or wiring, none never draws', async ({
    page,
  }) => {
    await mountFixture(page);
    const stack = (value: string) =>
      page.locator(`[data-case="nav-stack-${value}"] .kui-nav-stack`);
    const bar = (value: string) =>
      page.locator(
        `[data-case="tab-scaffold-${value}"] .kui-tab-scaffold__bar`,
      );
    const chrome = (value: string) =>
      stack(value).locator(':scope > .kui-nav-stack__chrome');
    const bottom = (value: string) =>
      stack(value).locator(':scope > .kui-nav-stack__bottom');

    // always: the content fits, so the wiring reports nothing, yet every line
    // shows.
    await expect(
      stack('always').locator('.kui-nav-stack__view'),
    ).not.toHaveAttribute('data-scroll-overflow');
    expect(await shows(chrome('always'), '::after')).toBe(true);
    expect(await edge(bottom('always'))).toBe(true);
    expect(await edge(bar('always'))).toBe(true);

    // none: the content is scrolled to the middle and the wiring reports
    // dividers on both sides, yet no line shows and nothing moves.
    const view = stack('none').locator('.kui-nav-stack__view');
    const scene = page.locator(
      '[data-case="tab-scaffold-none"] .kui-tab-scaffold__scene',
    );
    const parts = [
      ':scope > .kui-nav-stack__chrome',
      ':scope > .kui-nav-stack__viewport',
      ':scope > .kui-nav-stack__bottom',
    ];
    const geometry = await rects(stack('none'), parts);
    await scroll(view, 'middle');
    await scroll(scene, 'middle');
    await expect(chrome('none')).toHaveAttribute('data-scroll-divider', 'b');
    await expect(bottom('none')).toHaveAttribute('data-scroll-divider', 't');
    await expect(bar('none')).toHaveAttribute('data-scroll-divider', 't');
    expect(await shows(chrome('none'), '::after')).toBe(false);
    expect(await edge(bottom('none'))).toBe(false);
    expect(await edge(bar('none'))).toBe(false);
    expect(await rects(stack('none'), parts)).toEqual(geometry);

    // always needs no wiring at all.
    await page.evaluate(() =>
      (
        window as unknown as { disposeScrollDividers: () => void }
      ).disposeScrollDividers(),
    );
    await expect(chrome('always')).not.toHaveAttribute('data-scroll-divider');
    expect(await shows(chrome('always'), '::after')).toBe(true);
    expect(await edge(bottom('always'))).toBe(true);
    expect(await edge(bar('always'))).toBe(true);
    expect(await shows(chrome('none'), '::after')).toBe(false);
    expect(await edge(bar('none'))).toBe(false);
  });

  test('a hidden TabNavigator separator suppresses sunken and always-on lines', async ({
    page,
  }) => {
    await mountFixture(page);
    const scaffold = page.locator('[data-case="tab-scaffold-hidden"]');
    const bar = scaffold.locator('.kui-tab-scaffold__bar');
    await expect(scaffold.locator('.kui-tab-scaffold__scene')).toHaveAttribute(
      'data-appearance',
      'sunken',
    );
    await expect(scaffold.locator('.kui-tab-scaffold')).toHaveAttribute(
      'data-chrome-dividers',
      'always',
    );
    expect(await edge(bar)).toBe(false);
    await bar.screenshot({ path: 'test-results/tab-navigator-hidden-bar.png' });
  });

  test('an automatic separator follows a sole sunken Pane even when its content fits', async ({
    page,
  }) => {
    await mountFixture(page);
    const scaffold = page.locator('[data-case="tab-scaffold-sunken-pane"]');
    await expect(scaffold.locator('[data-component="pane"]')).toHaveAttribute(
      'data-appearance',
      'sunken',
    );
    await expect(
      scaffold.locator('[data-component="pane"]'),
    ).not.toHaveAttribute('data-scroll-overflow');
    expect(await edge(scaffold.locator('.kui-tab-scaffold__bar'))).toBe(true);
  });

  test('app-owned targets let a Toolbar and a List draw their facing divider, and disposal clears it', async ({
    page,
  }) => {
    await mountFixture(page);
    const top = page.locator('#target-top');
    const bottom = page.locator('#target-bottom');
    const scroller = page.locator('#target-scroller');
    expect(await shows(top)).toBe(false);
    expect(await shows(bottom)).toBe(true);
    await scroll(scroller, 'middle');
    expect(await shows(top)).toBe(true);
    await scroll(scroller, 'end');
    expect(await shows(bottom)).toBe(false);
    await page.evaluate(() =>
      (
        window as unknown as { disposeScrollDividers: () => void }
      ).disposeScrollDividers(),
    );
    expect(await shows(top)).toBe(false);
    expect(await page.locator('[data-scroll-overflow]').count()).toBe(0);
    expect(await page.locator('[data-scroll-divider]').count()).toBe(0);
  });
});
