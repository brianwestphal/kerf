import { resolve } from 'node:path';

import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { raw } from 'kerfjs';

import { Workbench } from '../../dist/workbench.js';

const clearanceFixture = build({
  entryPoints: [
    resolve(import.meta.dirname, 'fixtures/workbench-restore-clearance.tsx'),
  ],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  write: false,
});

test('keeps restore clearance and scroll position during a consumer render', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const { outputFiles } = await clearanceFixture;
  await page.setContent(
    '<!doctype html><html><body style="margin:0"><div class="kui-app-root" data-fixture-root></div></body></html>',
  );
  await page.addStyleTag({
    content: outputFiles
      .find((file) => file.path.endsWith('.css'))!
      .text.replace(
        /remify\(([\d.]+)px\)/g,
        (_, pixels: string) => `${Number(pixels) / 16}rem`,
      ),
  });
  await page.addScriptTag({
    content: outputFiles.find((file) => file.path.endsWith('.js'))!.text,
  });
  const main = page.getByRole('region', { name: 'Tickets, revision 0' });
  const property = '--_kui-workbench-restore-block-end';
  await expect
    .poll(() =>
      main.evaluate(
        (region, name) =>
          window.getComputedStyle(region).getPropertyValue(name),
        property,
      ),
    )
    .toMatch(/^[1-9]\d*px$/);
  const { before, after, label } = await main.evaluate((region, name) => {
    const list = region.querySelector<HTMLElement>('[data-ticket-list]')!;
    list.scrollTop = list.scrollHeight;
    const read = () => ({
      clearance: window.getComputedStyle(region).getPropertyValue(name),
      height: list.scrollHeight,
      top: list.scrollTop,
    });
    const before = read();
    document.querySelector<HTMLElement>('[data-rerender]')!.click();
    // Force layout in the same browser task, before observers can repair it.
    return { before, after: read(), label: region.getAttribute('aria-label') };
  }, property);
  expect(label).toBe('Tickets, revision 1');
  expect(before.top).toBeGreaterThan(0);
  expect(after).toEqual(before);
  if (testInfo.project.name === 'chromium') {
    await page.screenshot({
      path: testInfo.outputPath('KF-DS79PK-restore-clearance-390.png'),
    });
  }
  await page
    .getByRole('button', { name: 'Restore topics' })
    .evaluate((button) => {
      button.style.height = '90px';
    });
  await expect
    .poll(() =>
      page
        .getByRole('region', { name: 'Tickets, revision 1' })
        .evaluate(
          (region, name) =>
            parseFloat(window.getComputedStyle(region).getPropertyValue(name)),
          property,
        ),
    )
    .toBeGreaterThanOrEqual(parseFloat(before.clearance) + 29);
});

test('Workbench exposes its Pane scroll slot while nested app scrolling stays independent', async ({
  page,
}, testInfo) => {
  await page.goto('/?component=workbench');
  const markup = String(
    Workbench({
      id: 'scroll-hook-specimen',
      label: 'Review',
      mainHeader: raw('<div data-test-fixed-header>Review header</div>'),
      mainPane: { contentClassName: 'app-review-pane-scroll' },
      main: raw(
        '<div class="app-nested-scroll"><div>Nested content</div></div>' +
          '<div data-test-pane-filler>Pane content</div>',
      ),
    }),
  );
  await page.evaluate((html) => {
    const host = document.createElement('div');
    host.style.cssText = 'width:300px;height:220px;background:white';
    host.innerHTML = html;
    document.body.append(host);
    const inner = host.querySelector<HTMLElement>('.app-nested-scroll')!;
    inner.style.cssText = 'height:80px;overflow:auto';
    inner.firstElementChild!.setAttribute('style', 'height:400px');
    host.querySelector<HTMLElement>('[data-test-pane-filler]')!.style.cssText =
      'height:400px;min-height:400px;flex:none';
  }, markup);
  const pane = page.locator('#scroll-hook-specimen [data-component="pane"]');
  const outer = pane.locator(':scope > .app-review-pane-scroll');
  const nested = outer.locator('.app-nested-scroll');
  await expect(outer).toHaveClass(/kui-pane__content/);
  await expect(pane.locator(':scope > .kui-pane__header')).toBeVisible();
  const state = await outer.evaluate((element) => {
    const inner = element.querySelector<HTMLElement>('.app-nested-scroll')!;
    inner.scrollTop = 40;
    const outerAfterInner = element.scrollTop;
    element.scrollTop = 30;
    return {
      outerAfterInner,
      outerAfterOuter: element.scrollTop,
      innerAfterOuter: inner.scrollTop,
      outerOverflow: window.getComputedStyle(element).overflowY,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
    };
  });
  expect(state).toMatchObject({
    outerAfterInner: 0,
    outerAfterOuter: 30,
    innerAfterOuter: 40,
    outerOverflow: 'auto',
  });
  expect(state.scrollHeight).toBeGreaterThan(state.clientHeight);
  await expect(nested).toHaveCSS('overflow-y', 'auto');
  await pane.screenshot({
    path: testInfo.outputPath('workbench-scroll-region.png'),
  });
});
