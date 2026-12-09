import { resolve } from 'node:path';
import { env } from 'node:process';

import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

const bundle = build({
  entryPoints: [
    resolve(import.meta.dirname, 'fixtures/workbench-column-drag.tsx'),
  ],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  platform: 'browser',
  write: false,
});

async function openBoard(page: Page, cardsPerColumn: number) {
  await page.setViewportSize({ width: 1720, height: 1000 });
  await page.setContent(
    `<!doctype html><body style="margin:0"><div class="kui-app-root" style="height:100vh" data-fixture-root data-cards-per-column="${cardsPerColumn}"></div>`,
  );
  const { outputFiles } = await bundle;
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
  const handle = page.getByRole('separator', { name: 'Resize topics' });
  const root = page.locator('[data-fixture-root]');
  const board = page.locator('[data-component="column-track"]');
  const sizes = () =>
    board.evaluate((track) => ({
      viewport: track.getBoundingClientRect().width,
      columns: [...track.firstElementChild!.children].map(
        (child) => child.getBoundingClientRect().width,
      ),
    }));
  const press = async () => {
    const box = (await handle.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    return { x, y };
  };
  return { handle, root, sizes, press };
}

test('scrolling board columns hold their width through a rail drag', async ({
  page,
}, testInfo) => {
  const { handle, root, sizes, press } = await openBoard(page, 12);
  const start = await sizes();
  const { x, y } = await press();
  await page.mouse.move(x + 80, y);
  await root.dispatchEvent('fixture-refresh');
  const preview = await sizes();
  await page.mouse.move(x + 160, y);
  const end = await sizes();
  if (testInfo.project.name === 'webkit') {
    await page.screenshot({
      clip: { x: 0, y: 0, width: 1040, height: 490 },
      path: testInfo.outputPath('KF-BXFXTS-column-drag-preview.png'),
    });
  }
  await page.mouse.up();
  expect(preview.viewport).toBeLessThan(start.viewport - 60);
  expect(end.viewport).toBeLessThan(preview.viewport - 60);
  expect(preview.columns).toEqual(start.columns);
  expect(end.columns).toEqual(start.columns);
  const settled = await sizes();
  expect(settled.viewport).toBe(end.viewport);
  expect(settled.columns[0]).toBeLessThan(start.columns[0]! - 20);
  expect(settled.columns.reduce((a, b) => a + b, 0)).toBeCloseTo(
    settled.viewport,
    0,
  );
  if (testInfo.project.name === 'webkit') {
    await page.screenshot({
      clip: { x: 0, y: 0, width: 1040, height: 490 },
      path: testInfo.outputPath('KF-BXFXTS-column-drag-settled.png'),
    });
  }
  await handle.press('ArrowRight');
  const keyed = await sizes();
  expect(keyed.columns[0]).toBeLessThan(settled.columns[0]!);
  const next = await press();
  await page.mouse.move(next.x - 80, next.y);
  expect((await sizes()).columns).toEqual(keyed.columns);
  await root.dispatchEvent('fixture-dispose');
  expect((await sizes()).columns[0]).toBeGreaterThan(keyed.columns[0]!);
  await page.mouse.up();
});

for (const layout of ['live wrapping', 'held widths'] as const) {
  test(`profiles a 400-card rail drag with ${layout}`, async ({
    page,
  }, testInfo) => {
    test.skip(!env.KERF_PROFILE_COLUMN_DRAG, 'Opt-in frame measurement');
    const { press, handle } = await openBoard(page, 100);
    if (layout === 'live wrapping') {
      // Isolate the width hold so the comparison uses the same board and browser.
      await page.locator('.kui-column-track__columns').evaluate((grid) => {
        Object.defineProperty(grid, 'animate', {
          value: () => ({ currentTime: null, cancel: () => undefined }),
        });
      });
    }
    const { x, y } = await press();
    const { frames, layouts, movement } = await handle.evaluate(
      async (separator, point) => {
        const board = document.querySelector(
          '[data-component="column-track"]',
        )!;
        const frame = () =>
          new Promise<number>((resolve) =>
            window.requestAnimationFrame(resolve),
          );
        const frames: number[] = [];
        const layouts: number[] = [];
        const startingWidth = board.getBoundingClientRect().width;
        let previous = await frame();
        for (let step = 1; step <= 60; step++) {
          const start = window.performance.now();
          separator.dispatchEvent(
            new PointerEvent('pointermove', {
              bubbles: true,
              clientX: point.x + step * 3,
              clientY: point.y,
            }),
          );
          board.getBoundingClientRect();
          layouts.push(window.performance.now() - start);
          const now = await frame();
          frames.push(now - previous);
          previous = now;
        }
        return {
          frames,
          layouts,
          movement: startingWidth - board.getBoundingClientRect().width,
        };
      },
      { x, y },
    );
    await page.mouse.up();
    expect(movement).toBeGreaterThan(150);
    frames.sort((a, b) => a - b);
    layouts.sort((a, b) => a - b);
    console.log(
      `${testInfo.project.name} ${layout} 400 cards, 60 moves: p50 ${frames[30]!.toFixed(1)} ms, p95 ${frames[56]!.toFixed(1)} ms, forced layout p50 ${layouts[30]!.toFixed(1)} ms`,
    );
  });
}
