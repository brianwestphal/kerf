import { expect, type Page, test } from '@playwright/test';

test('EditorFrame keeps one scroll owner below a fixed toolbar in source and preview modes', async ({
  page,
  browserName,
}, testInfo) => {
  await page.goto('/?component=editor-frame');
  const demo = page.locator('[data-demo="editor-frame"]');
  const source = demo.getByRole('region', {
    name: 'Markdown Editor',
    exact: true,
  });
  const preview = demo.getByRole('region', { name: 'Markdown Preview' });
  const embedded = demo.getByRole('region', {
    name: 'Embedded Markdown Editor',
  });
  const restored = demo.getByRole('region', {
    name: 'Restored Markdown Editor',
  });

  for (const width of [2560, 1100, 390]) {
    await page.setViewportSize({ width, height: width === 2560 ? 1410 : 800 });
    await source.scrollIntoViewIfNeeded();
    const field = source.getByRole('textbox', { name: 'Markdown Source' });
    await expect(field).toHaveValue(/Project Notes/);
    const sourceGeometry = await source.evaluate((frame) => {
      const surface = frame.querySelector<HTMLElement>(
        '.kui-editor-frame__surface',
      )!;
      const textarea = surface.querySelector('textarea')!;
      const toolbar = frame.querySelector<HTMLElement>(
        '.kui-editor-frame__toolbar',
      )!;
      return {
        width: frame.getBoundingClientRect().width,
        height: frame.getBoundingClientRect().height,
        frameBottom: frame.getBoundingClientRect().bottom,
        surfaceBottom: surface.getBoundingClientRect().bottom,
        fieldBottom: textarea.getBoundingClientRect().bottom,
        fieldPadding: globalThis.getComputedStyle(textarea).paddingLeft,
        surfaceOverflow: globalThis.getComputedStyle(surface).overflowY,
        fieldOverflow: globalThis.getComputedStyle(textarea).overflowY,
        fieldScrollable: textarea.scrollHeight > textarea.clientHeight,
        toolbarBottom: toolbar.getBoundingClientRect().bottom,
        fieldTop: textarea.getBoundingClientRect().top,
      };
    });
    expect(sourceGeometry.width).toBeLessThanOrEqual(672);
    expect(sourceGeometry.height).toBeCloseTo(320, 0);
    expect(sourceGeometry.surfaceBottom).toBeCloseTo(
      sourceGeometry.frameBottom - 1,
      0,
    );
    expect(sourceGeometry.fieldBottom).toBeCloseTo(
      sourceGeometry.surfaceBottom,
      0,
    );
    expect(sourceGeometry.fieldPadding).toBe('16px');
    expect(sourceGeometry.surfaceOverflow).toBe('hidden');
    expect(sourceGeometry.fieldOverflow).toBe('auto');
    expect(sourceGeometry.fieldScrollable).toBe(true);
    // Firefox can round the two adjacent rect edges by a fraction of a pixel.
    expect(sourceGeometry.fieldTop).toBeGreaterThanOrEqual(
      sourceGeometry.toolbarBottom - 0.5,
    );
    const toolbarTopBefore = await source
      .locator('.kui-editor-frame__toolbar')
      .evaluate((node) => node.getBoundingClientRect().top);
    await field.evaluate((node: HTMLTextAreaElement) => {
      node.scrollTop = node.scrollHeight;
    });
    expect(
      await field.evaluate((node: HTMLTextAreaElement) => node.scrollTop),
    ).toBeGreaterThan(0);
    expect(
      await source
        .locator('.kui-editor-frame__toolbar')
        .evaluate((node) => node.getBoundingClientRect().top),
    ).toBeCloseTo(toolbarTopBefore, 0);
    const previewSurface = preview.locator('.kui-editor-frame__surface');
    await preview.scrollIntoViewIfNeeded();
    const previewScroll = await previewSurface.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
      return {
        overflow: globalThis.getComputedStyle(node).overflowY,
        scrollTop: node.scrollTop,
        toolbarTop: node.previousElementSibling!.getBoundingClientRect().top,
      };
    });
    expect(previewScroll.overflow).toBe('auto');
    expect(previewScroll.scrollTop).toBeGreaterThan(0);
    expect(
      await preview
        .locator('.kui-editor-frame__toolbar')
        .evaluate((node) => node.getBoundingClientRect().top),
    ).toBeCloseTo(previewScroll.toolbarTop, 0);

    const embeddedStyle = await embedded.evaluate((node) => {
      const surface = node.querySelector<HTMLElement>(
        '.kui-editor-frame__surface',
      )!;
      const frame = globalThis.getComputedStyle(node);
      return {
        border: frame.borderTopWidth,
        background: frame.backgroundColor,
        padding: globalThis.getComputedStyle(surface).paddingLeft,
        value: surface.querySelector('textarea')?.value,
      };
    });
    expect(embeddedStyle.border).toBe('0px');
    expect(embeddedStyle.background).toBe('rgba(0, 0, 0, 0)');
    expect(embeddedStyle.padding).toBe('0px');
    expect(embeddedStyle.value).toContain('A recovered draft');
    const restoredStyle = await restored.evaluate((node) => {
      const textarea = node.querySelector('textarea')!;
      return {
        height: textarea.getBoundingClientRect().height,
        resize: globalThis.getComputedStyle(textarea).resize,
      };
    });
    expect(restoredStyle.height).toBeCloseTo(160, 0);
    expect(restoredStyle.resize).toBe('vertical');

    if (browserName === 'chromium') {
      await field.evaluate((node: HTMLTextAreaElement) => {
        node.scrollTop = Math.round(node.scrollHeight / 2);
      });
      await source.screenshot({
        path: testInfo.outputPath(
          `editor-frame-source-mid-scroll-${width}.png`,
        ),
      });
      if (width === 2560)
        await page.screenshot({
          path: testInfo.outputPath('editor-frame-catalog-2560.png'),
        });
      await preview.screenshot({
        path: testInfo.outputPath(`editor-frame-preview-${width}.png`),
      });
      await embedded.screenshot({
        path: testInfo.outputPath(`editor-frame-embedded-${width}.png`),
      });
      await restored.screenshot({
        path: testInfo.outputPath(`editor-frame-restored-${width}.png`),
      });
    }
  }

  const field = source.getByRole('textbox', { name: 'Markdown Source' });
  await field.fill('');
  await field.fill('Recovered draft edited in the native textarea.');
  await expect(field).toHaveValue(
    'Recovered draft edited in the native textarea.',
  );
  await page.setViewportSize({ width: 1100, height: 800 });
  await source.evaluate((node) => node.setAttribute('data-expanded', 'true'));
  const expanded = await source.boundingBox();
  expect(expanded?.x).toBeCloseTo(32, 0);
  expect(expanded?.y).toBeCloseTo(32, 0);
  expect(expanded?.width).toBeCloseTo(1036, 0);
  expect(expanded?.height).toBeCloseTo(736, 0);
});

async function openEmbeddedSources(page: Page) {
  await page.goto('/?component=editor-frame');
  return {
    automatic: page.getByRole('textbox', { name: 'Embedded Markdown Source' }),
    restored: page.getByRole('textbox', { name: 'Restored Markdown Source' }),
  };
}

const longDraft = Array.from(
  { length: 14 },
  (_, i) => `Draft line ${i + 1}.`,
).join('\n');

test('embedded source grows on desktop and a restored height stays fixed', async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 880 });
  const { automatic, restored } = await openEmbeddedSources(page);
  await expect(automatic).toHaveCSS('resize', 'vertical');
  await expect(restored).toHaveCSS('resize', 'vertical');
  const nativeSizing = await page.evaluate(() =>
    CSS.supports('field-sizing: content'),
  );
  await restored.fill(longDraft);
  await expect(restored).toHaveCSS('height', '160px');
  expect(
    await restored.evaluate(
      (node: HTMLTextAreaElement) => node.scrollHeight > node.clientHeight,
    ),
  ).toBe(true);

  if (nativeSizing) {
    await expect(automatic).toHaveCSS('field-sizing', 'content');
    await expect(restored).toHaveCSS('field-sizing', 'fixed');
    const initial = (await automatic.boundingBox())!.height;
    await automatic.fill(longDraft);
    expect((await automatic.boundingBox())!.height).toBeGreaterThan(
      initial + 100,
    );
    await automatic.fill('A shorter draft.');
    expect((await automatic.boundingBox())!.height).toBeLessThanOrEqual(
      initial,
    );
  }

  if (browserName === 'chromium') {
    await automatic.fill(
      'Recovered project notes\nCheck the deployment status.\nShare the remaining follow-ups.',
    );
    await automatic
      .locator('..')
      .locator('..')
      .screenshot({
        path: testInfo.outputPath('editor-frame-fine-pointer-1100.png'),
      });
    const grip = (await automatic.boundingBox())!;
    await page.mouse.move(grip.x + grip.width - 4, grip.y + grip.height - 4);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width - 4, grip.y + grip.height + 44, {
      steps: 6,
    });
    await page.mouse.up();
    expect((await automatic.boundingBox())!.height).toBeGreaterThan(
      grip.height + 30,
    );
  }
});

test('source uses the code font and follows the desktop reading size', async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 880 });
  const { automatic } = await openEmbeddedSources(page);
  await expect(automatic).toHaveCSS('font-family', /Menlo.*Consolas/);
  await expect(automatic).toHaveCSS('font-size', '13px');
  if (browserName === 'chromium') {
    await page
      .getByRole('region', { name: 'Embedded Source', exact: true })
      .screenshot({
        path: testInfo.outputPath('editor-frame-source-type-1100.png'),
      });
  }
  await page
    .locator('[data-demo="editor-frame"]')
    .evaluate((node: HTMLElement) => {
      node.style.setProperty('--demo-editor-source-size', '20px');
    });
  await expect(automatic).toHaveCSS('font-size', '20px');
});

test.describe('embedded source with a coarse pointer', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('grows without a grip and keeps any restored height', async ({
    page,
    browserName,
  }, testInfo) => {
    const { automatic, restored } = await openEmbeddedSources(page);
    expect(
      await page.evaluate(() => window.matchMedia('(pointer: coarse)').matches),
    ).toBe(true);
    await expect(automatic).toHaveCSS('resize', 'none');
    await expect(restored).toHaveCSS('resize', 'none');
    await restored.fill(longDraft);
    await expect(restored).toHaveCSS('height', '160px');

    if (await page.evaluate(() => CSS.supports('field-sizing: content'))) {
      const initial = (await automatic.boundingBox())!.height;
      await automatic.fill(longDraft);
      expect((await automatic.boundingBox())!.height).toBeGreaterThan(
        initial + 100,
      );
    }

    if (browserName === 'chromium') {
      await automatic.fill(
        'Recovered project notes\nCheck the deployment status.\nShare the remaining follow-ups.',
      );
      await automatic
        .locator('..')
        .locator('..')
        .screenshot({
          path: testInfo.outputPath('editor-frame-coarse-pointer-390.png'),
        });
    }
  });

  test('source text clamps to 16px and honors a larger reading size', async ({
    page,
    browserName,
  }, testInfo) => {
    const { automatic } = await openEmbeddedSources(page);
    await expect(automatic).toHaveCSS('font-family', /Menlo.*Consolas/);
    await expect(automatic).toHaveCSS('font-size', '16px');
    const defaultSource = page.getByRole('textbox', {
      name: 'Markdown Source',
      exact: true,
    });
    await page
      .getByRole('region', { name: 'Markdown Editor', exact: true })
      .evaluate((node: HTMLElement) => {
        node.style.fontSize = '12px';
      });
    await expect(defaultSource).toHaveCSS('font-size', '16px');

    if (browserName === 'chromium') {
      await page
        .getByRole('region', { name: 'Embedded Source', exact: true })
        .screenshot({
          path: testInfo.outputPath('editor-frame-source-type-390.png'),
        });
    }

    await page
      .locator('[data-demo="editor-frame"]')
      .evaluate((node: HTMLElement) => {
        node.style.setProperty('--demo-editor-source-size', '20px');
      });
    await expect(automatic).toHaveCSS('font-size', '20px');
  });
});
