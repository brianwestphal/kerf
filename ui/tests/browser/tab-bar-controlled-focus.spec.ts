import { expect, test } from '@playwright/test';

import { TabBar } from '../../dist/tab-bar.js';
import { TabBarItem } from '../../dist/tab-bar-item.js';

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a focused manual selection snaps its whole tab into view (${direction})`, async ({
    page,
    browserName,
  }, testInfo) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto('/?component=tab-bar');
    const specimen = page.getByRole('navigation', { name: 'Whole Tabs' });
    const markup = TabBar({
      id: 'focused-snap',
      label: 'Focused snap selection',
      presentation: 'rail',
      activation: 'manual',
      snapTabs: true,
      children: ['Build Logs', 'Release Runs', 'Files', 'Notes', 'Jobs'].map(
        (name, index) =>
          TabBarItem({
            id: `tab-${index}`,
            name,
            selected: index === 0,
            closable: false,
          }),
      ),
    }).toString();
    await specimen.evaluate(
      (element, { direction, markup }) => {
        element.outerHTML = markup;
        const bar = document.querySelector<HTMLElement>(
          '[data-tab-bar-id="focused-snap"]',
        )!;
        bar.dir = direction;
        bar.style.width = '220px';
        bar
          .querySelectorAll<HTMLElement>('.kui-tab-bar-item')
          .forEach((tab) => {
            tab.style.flex = '0 0 120px';
          });
        // Simulate the application's controlled selection on native activation.
        bar.addEventListener('click', (event) => {
          const selected = (event.target as Element).closest('[role="tab"]');
          if (!selected) return;
          bar.querySelectorAll<HTMLElement>('[role="tab"]').forEach((tab) => {
            const active = tab === selected;
            tab.tabIndex = active ? 0 : -1;
            tab.setAttribute('aria-selected', String(active));
            tab
              .closest('.kui-tab-bar-item')!
              .setAttribute('data-selected', String(active));
          });
        });
      },
      { direction, markup },
    );
    const bar = page.getByRole('navigation', {
      name: 'Focused snap selection',
    });
    const strip = bar.getByRole('tablist');
    const target = strip.getByRole('tab', { name: 'Release Runs' });
    const clipping = () =>
      target.evaluate((button) => {
        const strip = button.closest<HTMLElement>('[role="tablist"]')!;
        const tab = button
          .closest('.kui-tab-bar-item')!
          .getBoundingClientRect();
        const start = strip.getBoundingClientRect().left + strip.clientLeft;
        return Math.max(
          start - tab.left,
          tab.right - start - strip.clientWidth,
        );
      });
    await strip.getByRole('tab', { name: 'Build Logs' }).focus();
    await target.evaluate((button) => {
      (button as HTMLElement).focus({ preventScroll: true });
      // Hold the previous snap point, with the next tab only partly in view.
      button.closest<HTMLElement>('[role="tablist"]')!.scrollLeft = 0;
    });
    await expect(target).toBeFocused();
    await expect.poll(clipping).toBeGreaterThan(25);
    await page.keyboard.press('Enter');
    await expect(target).toHaveAttribute('aria-selected', 'true');
    await expect.poll(clipping).toBeLessThanOrEqual(1);
    await expect(target).toBeFocused();
    if (browserName === 'chromium')
      await bar.screenshot({
        path: testInfo.outputPath(`tab-selected-snap-${direction}-1024.png`),
      });
  });
}

test('automatic tab activation retains focus when a controlled consumer replaces its strip', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/?component=application-tabs');
  const bar = page.locator(
    '[data-demo="application-tabs"] [data-tab-bar-id="catalog-tabs"]',
  );
  await expect(bar.getByRole('tab')).toHaveCount(7);
  // Model a consumer whose controlled activation renders a new strip. The demo's
  // real select handler runs first and updates selection; replacement follows it.
  await page.evaluate(() => {
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest('[role="tab"]');
      const strip = button?.closest('[data-component="tab-bar"]');
      if (strip) strip.replaceWith(strip.cloneNode(true));
    });
  });
  await bar.getByRole('tab').first().focus();
  for (const [key, index] of [
    ['ArrowRight', 1],
    ['End', 6],
    ['ArrowRight', 0],
    ['ArrowLeft', 6],
    ['Home', 0],
    ['ArrowRight', 1],
  ] as const) {
    await page.keyboard.press(key);
    await expect(bar.getByRole('tab').nth(index)).toBeFocused();
    await expect(bar.getByRole('tab').nth(index)).toHaveAttribute(
      'aria-selected',
      'true',
    );
  }
  if (browserName === 'chromium')
    await bar.locator('..').screenshot({
      path: 'test-results/tab-bar-controlled-focus-wide.png',
    });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press('End');
  await expect(bar.getByRole('tab').last()).toBeFocused();
  if (browserName === 'chromium')
    await bar.locator('..').screenshot({
      path: 'test-results/tab-bar-controlled-focus-narrow.png',
    });
});

test('disposing the demo wiring cancels pending tab focus restoration', async ({
  page,
}) => {
  for (const transition of [
    'automatic-activation',
    'keyboard-reorder',
  ] as const) {
    await page.goto('/?component=application-tabs');
    // The catalog renders demos asynchronously; wait for the strip before
    // reaching into it synchronously below.
    await expect(
      page
        .locator(
          '[data-demo="application-tabs"] [data-tab-bar-id="catalog-tabs"]',
        )
        .getByRole('tab'),
    ).toHaveCount(7);
    await page.evaluate((kind) => {
      const bar = document.querySelector<HTMLElement>(
        '[data-demo="application-tabs"] [data-tab-bar-id="catalog-tabs"]',
      )!;
      if (kind === 'automatic-activation') {
        document.addEventListener('click', (event) => {
          if (!(event.target instanceof Element)) return;
          const strip = event.target.closest('[data-component="tab-bar"]');
          if (strip) strip.replaceWith(strip.cloneNode(true));
        });
      }
      const source = bar.querySelector<HTMLElement>('[role="tab"]')!;
      source.focus();
      source.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          altKey: kind === 'keyboard-reorder',
          shiftKey: kind === 'keyboard-reorder',
          bubbles: true,
        }),
      );
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      document
        .querySelector<HTMLElement>('[data-action="toggle-theme"]')!
        .focus();
    }, transition);
    await page.evaluate(() => Promise.resolve());
    await expect(
      page.locator('[data-action="toggle-theme"]').first(),
    ).toBeFocused();
  }
});

test('named disabled tabs keep their labels and panel links while keyboard focus skips them', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/?component=application-tabs');
  const bar = page.locator('[data-tab-bar-id="catalog-disabled-tabs"]');
  const tabs = bar.getByRole('tab', { includeHidden: true });
  await expect(tabs).toHaveCount(3);
  const disabled = tabs.nth(1);
  await expect(disabled).toHaveText('Preparing Report');
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveAttribute(
    'aria-controls',
    'report-loading-panel',
  );
  await expect(page.locator('#report-loading-panel')).toHaveAttribute(
    'aria-labelledby',
    'report-loading-tab',
  );
  await expect(
    bar.locator('[data-tab-id="loading"][draggable="false"]'),
  ).toHaveCount(1);
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(tabs.first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(tabs.last()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.first()).toBeFocused();
  if (browserName === 'chromium')
    await bar
      .locator('..')
      .screenshot({ path: 'test-results/tab-bar-disabled-wide.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(disabled).toBeVisible();
  if (browserName === 'chromium')
    await bar
      .locator('..')
      .screenshot({ path: 'test-results/tab-bar-disabled-narrow.png' });
  await tabs.last().click();
  await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#report-history-panel')).toBeVisible();
  await expect(page.locator('#report-overview-panel')).toBeHidden();
  await tabs.first().click();
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#report-overview-panel')).toBeVisible();
});
