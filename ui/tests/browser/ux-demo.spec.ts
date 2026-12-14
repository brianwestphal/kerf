import { expect, type Locator, type Page, test } from '@playwright/test';

import {
  catalog,
  catalogRepositoryHref,
  catalogSections,
  isDiscouragedWebAwesome,
  kerfCatalog,
} from '../../ux-demo/catalog.js';
import { animationsSettled } from '../helpers/animations-settled.js';
import { minPaintedTextContrast } from './painted-contrast.js';

async function activateWithKeyboard(page: Page, locator: Locator) {
  await locator.evaluate((element) => (element as HTMLElement).focus());
  await page.keyboard.press('Space');
}

test('UX Review capture follows the selected demo and local project', async ({
  page,
  request,
}, testInfo) => {
  // Served by the published `@kerfjs/ui/vite-ux-review` plugin.
  const projectResponse = await request.get('/__ux-review/project.json');
  expect(projectResponse.ok()).toBe(true);
  const { projectDirectory } = (await projectResponse.json()) as {
    projectDirectory: string;
  };
  expect(projectDirectory).toMatch(/^\//);

  await page.goto('/?component=badge');
  const link = page.getByRole('link', {
    name: 'Capture Badge in UX Review',
  });
  await expect(link).toBeVisible();
  let capture = new URL((await link.getAttribute('href'))!);
  expect(capture.protocol).toBe('uxreview:');
  expect(capture.host).toBe('capture');
  expect(capture.searchParams.get('project')).toBe(projectDirectory);
  expect(capture.searchParams.get('target')).toBe('region');
  expect(capture.searchParams.get('kind')).toBe('screenshot');
  expect(capture.searchParams.get('title')).toBe('Kerf UI: Badge');
  expect(capture.searchParams.get('context')).toContain('Badge (badge)');

  await page.locator('[data-catalog-sidebar] [data-item-id="chip"]').click();
  await expect(link).toHaveCount(0);
  const chipLink = page.getByRole('link', {
    name: 'Capture Chip in UX Review',
  });
  await expect(chipLink).toBeVisible();
  capture = new URL((await chipLink.getAttribute('href'))!);
  expect(capture.searchParams.get('project')).toBe(projectDirectory);
  expect(capture.searchParams.get('title')).toBe('Kerf UI: Chip');
  expect(capture.searchParams.get('context')).toContain('Chip (chip)');

  // Following the link stamps the page it was followed from (the URL the
  // selection wrote), without leaving the catalog in this test.
  await page.evaluate(() =>
    document.addEventListener('click', (event) => event.preventDefault()),
  );
  await chipLink.click();
  capture = new URL((await chipLink.getAttribute('href'))!);
  expect(capture.searchParams.get('context')).toMatch(
    /\nPage: http:\/\/[^\n]*\?component=chip$/,
  );

  if (testInfo.project.name === 'chromium') {
    await page.screenshot({
      path: 'test-results/ux-review-capture-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(chipLink).toBeVisible();
    await page.screenshot({
      path: 'test-results/ux-review-capture-narrow.png',
      fullPage: true,
    });
  }
});

test('UX Review capture stays hidden when the server names no project', async ({
  page,
}) => {
  // What a static host, or a dev server without the plugin, answers.
  await page.route('**/__ux-review/project.json', (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  await page.goto('/?component=badge');
  await expect(
    page.getByRole('heading', { name: 'Badge', level: 2 }),
  ).toBeVisible();
  await expect(page.locator('a[href^="uxreview:"]')).toHaveCount(0);
});

test('theme action follows the effective OS appearance and explicitly switches either direction', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  const themeButton = page.locator('[data-action="toggle-theme"]');
  const lightBackground = await page
    .locator('body')
    .evaluate((element) => window.getComputedStyle(element).backgroundColor);
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'light');
  await expect(themeButton).toHaveAttribute('aria-label', 'Use Dark Theme');
  await expect(themeButton).not.toHaveAttribute('aria-pressed', /.*/);

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'dark');
  await expect(themeButton).toHaveAttribute('aria-label', 'Use Light Theme');
  await expect(themeButton).toContainText('Light');
  await expect(page.locator('html')).not.toHaveClass(/demo-(?:light|dark)/);
  const darkBackground = await page
    .locator('body')
    .evaluate((element) => window.getComputedStyle(element).backgroundColor);
  expect(darkBackground).not.toBe(lightBackground);

  await themeButton.click();
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'light');
  await expect(themeButton).toHaveAttribute('aria-label', 'Use Dark Theme');
  await expect(themeButton).toContainText('Dark');
  await expect(page.locator('html')).toHaveClass(/demo-light/);
  await expect(page.locator('html')).not.toHaveClass(/demo-dark/);
  await expect(page.locator('.catalog-log')).toHaveText('Light theme on');
  await expect
    .poll(() =>
      page
        .locator('body')
        .evaluate(
          (element) => window.getComputedStyle(element).backgroundColor,
        ),
    )
    .toBe(lightBackground);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/theme-override-light-from-os-dark.png',
      fullPage: true,
    });

  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'light');
  await expect(page.locator('html')).toHaveClass(/demo-light/);
  await expect
    .poll(() =>
      page
        .locator('body')
        .evaluate(
          (element) => window.getComputedStyle(element).backgroundColor,
        ),
    )
    .toBe(lightBackground);

  await page.reload();
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'light');
  await expect(themeButton).toHaveAttribute('aria-label', 'Use Dark Theme');
  await expect(page.locator('html')).toHaveClass(/demo-light/);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'light');
  await expect(themeButton).toHaveAttribute('aria-label', 'Use Dark Theme');
  await themeButton.click();
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'dark');
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await expect(page.locator('html')).not.toHaveClass(/demo-light/);
  await expect(page.locator('.catalog-log')).toHaveText('Dark theme on');
  await expect
    .poll(() =>
      page
        .locator('body')
        .evaluate(
          (element) => window.getComputedStyle(element).backgroundColor,
        ),
    )
    .toBe(darkBackground);
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/theme-override-dark-from-os-light.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(1);
    await page.screenshot({
      path: 'test-results/theme-override-dark-narrow.png',
      fullPage: true,
    });
  }
});

test('restores display choices across reloads and keeps them independent', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/?component=badge');
  const stage = page.locator('[data-catalog-stage]');
  const menu = page.locator('[data-catalog-background-menu]');
  const contrast = page.locator('[data-action="toggle-contrast"]');
  const motion = page.locator('[data-action="toggle-motion"]');
  const theme = page.locator('[data-action="toggle-theme"]');

  await menu.locator('.kui-popup-menu__trigger').click();
  await menu.locator('[data-background-choice="layout-guide"]').click();
  await contrast.click();
  await motion.click();
  await theme.click();
  await page.reload();

  await expect(stage).toHaveAttribute('data-background-style', 'layout-guide');
  await expect(contrast).toHaveAttribute('aria-pressed', 'true');
  await expect(motion).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute(
    'data-kui-contrast',
    'more',
  );
  await expect(page.locator('html')).toHaveClass(/demo-reduced-motion/);
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await expect(theme).toHaveAttribute('aria-label', 'Use Light Theme');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-saved-display-wide.png',
    });

  await page.locator('[data-catalog-sidebar] [data-item-id="chip"]').click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(stage).toHaveAttribute('data-background-style', 'layout-guide');
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await page.setViewportSize({ width: 390, height: 844 });
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-saved-display-narrow.png',
    });

  await contrast.click();
  await motion.click();
  await theme.click();
  await menu.locator('.kui-popup-menu__trigger').click();
  await menu.locator('[data-background-choice="checkerboard"]').click();
  await page.reload();
  await expect(stage).toHaveAttribute('data-background-style', 'checkerboard');
  await expect(contrast).toHaveAttribute('aria-pressed', 'false');
  await expect(motion).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).not.toHaveAttribute('data-kui-contrast');
  await expect(page.locator('html')).not.toHaveClass(/demo-reduced-motion/);
  await expect(page.locator('html')).toHaveClass(/demo-light/);
});

test('increased contrast preview matches OS colors and clears without overriding OS preference', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'contrast media emulation is checked in Chromium',
  );
  await page.emulateMedia({ contrast: 'no-preference' });
  await page.goto('/?component=badge');
  const contrast = page.locator('[data-action="toggle-contrast"]');
  const colors = () =>
    page.evaluate(() => {
      const root = window.getComputedStyle(document.documentElement);
      return [
        '--kui-chrome-material-filter',
        '--kui-color-pop-fill-loud',
        '--kui-color-neutral-border-normal',
        '--kui-focus-ring',
        '--wa-focus-ring',
      ].map((name) => root.getPropertyValue(name).trim());
    });
  const normal = await colors();
  await contrast.click();
  const preview = await colors();
  expect(preview).not.toEqual(normal);
  await page.screenshot({ path: 'test-results/catalog-contrast-preview.png' });

  await page.emulateMedia({ contrast: 'more' });
  await contrast.click();
  await expect(page.locator('html')).not.toHaveAttribute('data-kui-contrast');
  expect(await colors()).toEqual(preview);

  await page.emulateMedia({ contrast: 'no-preference' });
  expect(await colors()).toEqual(normal);

  const clearPaneHeaderBackground = () =>
    page.evaluate(() => {
      const pane = document.createElement('div');
      pane.className = 'kui-pane';
      pane.setAttribute('data-header-material', 'clear');
      const header = document.createElement('div');
      header.className = 'kui-pane__header';
      pane.append(header);
      document.body.append(pane);
      const background = window.getComputedStyle(header).backgroundColor;
      pane.remove();
      return background;
    });
  await page.emulateMedia({ forcedColors: 'active' });
  const forcedColorsBackground = await clearPaneHeaderBackground();
  expect(forcedColorsBackground).not.toBe('rgba(0, 0, 0, 0)');
  await contrast.click();
  expect(await clearPaneHeaderBackground()).toBe(forcedColorsBackground);
});

test('omits the removed command-palette recipe and safely falls back from its stale route', async ({
  page,
  browserName,
}) => {
  const openRemainingRecipes = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?component=recipe-compact-toolbar');
    const recipes = page
      .locator('[data-catalog-section]')
      .filter({ has: page.getByText('Recipes', { exact: true }) });
    const rows = recipes.locator('[data-component="list-item"]');
    await expect(rows).toHaveCount(11);
    await expect(rows).toHaveText([
      /Desktop Application Shell/,
      /Navigation Sidebar/,
      /Workspace Header/,
      /List-detail dialog/,
      /Composer Form/,
      /List Workspace States/,
      /Compact Toolbar Choices and Actions/,
      /Navigation Stack/,
      /Loading Inspector/,
      /Collapsible Sidebar/,
      /Media Detail/,
    ]);
    await expect(
      page.locator('[data-item-id="recipe-command-palette"]'),
    ).toHaveCount(0);
    await expect(
      page.locator('[data-recipe="recipe-command-palette"]'),
    ).toHaveCount(0);
    await rows.last().scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  };

  await openRemainingRecipes(1100, 900);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-without-command-palette-wide.png',
    });

  await page.goto('/?component=recipe-command-palette');
  await expect(page.locator('[data-demo="badge"]')).toBeVisible();
  await expect(
    page.locator('[data-recipe="recipe-command-palette"]'),
  ).toHaveCount(0);

  await openRemainingRecipes(390, 844);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-without-command-palette-narrow.png',
    });
});

test('omits the redundant Web Awesome theme demo and safely falls back from its stale route', async ({
  page,
  browserName,
}) => {
  const verifyRemoved = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('[data-item-id="webawesome-theme"]')).toHaveCount(
      0,
    );
    await expect(page.locator('[data-demo="webawesome-theme"]')).toHaveCount(0);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  };

  await verifyRemoved(1100, 900);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-without-webawesome-theme-wide.png',
    });

  await page.goto('/?component=webawesome-theme');
  await expect(page.locator('[data-demo="badge"]')).toBeVisible();
  await expect(page.locator('[data-demo="webawesome-theme"]')).toHaveCount(0);

  await verifyRemoved(390, 844);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-without-webawesome-theme-narrow.png',
    });
});

test('drills through the navigation-stack recipe with animated push/pop and reduced motion', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 820 });
  await page.goto('/?component=recipe-navigation-stack');
  const recipe = page.locator('[data-recipe="recipe-navigation-stack"]');
  await expect(recipe).toBeVisible();
  const nav = recipe.locator('[data-component="nav-stack"]');

  // Root: one entry, no back control; the views ride a transform transition.
  await expect(nav).toHaveAttribute('data-depth', '1');
  await expect(nav.locator('[data-nav-back]')).toHaveCount(0);
  await expect(nav.locator('.kui-nav-stack__view').first()).toHaveCSS(
    'transition-property',
    /transform/,
  );

  await nav.evaluate((element) => {
    const nav = element as HTMLElement;
    const record = () => {
      if (nav.dataset.navChromeTransition === 'true')
        nav.dataset.testSawChromeTransition = 'true';
      const copies = nav.querySelectorAll('[data-nav-chrome-copy]').length;
      const maxCopies = String(
        Math.max(Number(nav.dataset.testMaxChromeCopies ?? 0), copies),
      );
      if (nav.dataset.testMaxChromeCopies !== maxCopies)
        nav.dataset.testMaxChromeCopies = maxCopies;
    };
    new MutationObserver(record).observe(nav, {
      attributeFilter: ['data-nav-chrome-transition'],
      childList: true,
      subtree: true,
    });
    record();
  });

  // Push a detail: back control appears and the title cross-fades to the item.
  await recipe.locator('[data-item-id="layouts"]').click();
  await expect(nav).toHaveAttribute('data-depth', '2');
  await expect(nav.locator('[data-nav-back]')).toBeVisible();
  await expect(
    nav.locator(
      ':scope > [data-nav-stack-chrome]:not([data-nav-chrome-copy]) :is(.kui-toolbar__leading > .kui-toolbar-text[data-fill="true"], .kui-toolbar__center > .kui-toolbar-text)',
    ),
  ).toHaveText('App Layouts');
  await expect(nav).not.toHaveAttribute('data-nav-chrome-transition', 'true');
  await expect(nav).toHaveAttribute('data-test-saw-chrome-transition', 'true');
  await expect(nav).toHaveAttribute('data-test-max-chrome-copies', '1');
  if (browserName === 'chromium')
    await recipe.screenshot({
      path: 'test-results/recipe-navigation-stack.png',
    });

  // Pop via the back control returns to the root.
  await nav.locator('[data-nav-back]').click();
  await expect(nav).toHaveAttribute('data-depth', '1');
  await expect(nav.locator('[data-nav-back]')).toHaveCount(0);
  await expect(
    nav.locator(
      ':scope > [data-nav-stack-chrome]:not([data-nav-chrome-copy]) :is(.kui-toolbar__leading > .kui-toolbar-text[data-fill="true"], .kui-toolbar__center > .kui-toolbar-text)',
    ),
  ).toHaveText('Library');
  await expect(nav).not.toHaveAttribute('data-nav-chrome-transition', 'true');

  // Reduced motion collapses the slide to instant.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() =>
      nav
        .locator('.kui-nav-stack__view')
        .first()
        .evaluate((el) =>
          Number.parseFloat(window.getComputedStyle(el).transitionDuration),
        ),
    )
    .toBeLessThanOrEqual(0.001);
  await page.emulateMedia({ reducedMotion: null });
});

test('slides the catalog sidebar out and back via a composited transform, not a width animation', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');

  // The catalog sidebar is a Workbench rail: its track snaps in one reflow
  // while its fixed-width content slides on a composited transform.
  const shell = page.locator('.kui-catalog');
  const sidebar = page.locator('#kui-catalog-left-rail');
  const content = sidebar.locator('> .kui-workbench__panel-content');
  const detail = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main]',
  );

  await expect(shell).toHaveAttribute('data-sidebar-collapsed', 'false');
  await expect(content).toHaveCSS('transition-property', /transform/);
  const expandedWidth = await sidebar.evaluate(
    (element) => element.getBoundingClientRect().width,
  );
  expect(expandedWidth).toBeGreaterThan(0);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-sidebar-expanded.png',
    });

  await sidebar.getByRole('button', { name: 'Hide Kerf Catalog' }).click();
  await expect(shell).toHaveAttribute('data-sidebar-collapsed', 'true');
  await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
  await expect(sidebar).toHaveAttribute('inert', '');
  // The track is zero at once; the detail takes the full width.
  await expect
    .poll(() =>
      sidebar.evaluate((element) => element.getBoundingClientRect().width),
    )
    .toBeLessThanOrEqual(1);
  await expect
    .poll(async () => (await detail.boundingBox())?.x ?? -1)
    .toBeLessThanOrEqual(1);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-sidebar-collapsed.png',
    });

  // The restore is the relocated toggle in the entry toolbar.
  await detail.getByRole('button', { name: 'Show Kerf Catalog' }).click();
  await expect(shell).toHaveAttribute('data-sidebar-collapsed', 'false');
  await expect
    .poll(() =>
      sidebar.evaluate((element) => element.getBoundingClientRect().width),
    )
    .toBeCloseTo(expandedWidth, 0);
});

test('keeps an icon-only control-group button highlight at least square (min-width == height)', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/?component=toolbar-control-group');

  // The highlight is the plain button's own box. An icon-only button must not
  // render it as a vertical oval: its width must be >= its
  // height (a circle at the 40px default), while a caret button grows wider.
  const basePart = (sel: string | Locator) =>
    (typeof sel === 'string' ? page.locator(sel) : sel)
      .first()
      .evaluate((host) => {
        // A wa-button draws on its shadow base; a native trigger is its own box.
        const base =
          (
            host as unknown as { shadowRoot: ShadowRoot | null }
          ).shadowRoot?.querySelector('[part~="base"]') ?? host;
        const r = (base as HTMLElement | null)?.getBoundingClientRect();
        return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null;
      });

  const favorite = await basePart('button[aria-label="Favorite View"]');
  expect(favorite).not.toBeNull();
  expect(favorite!.h).toBeGreaterThan(0);
  expect(favorite!.w).toBeGreaterThanOrEqual(favorite!.h); // square or wider, never a vertical oval
  expect(favorite!.w).toBe(favorite!.h); // icon-only settles to a circle

  const sort = await basePart(
    page
      .locator('.kui-popup-menu__trigger')
      .filter({ hasText: 'Sort Tickets' }),
  );
  expect(sort!.w).toBeGreaterThan(sort!.h); // caret content grows past the square floor

  if (browserName === 'chromium') {
    await page.locator('button[aria-label="Favorite View"]').hover();
    await page
      .locator('.kui-catalog-example', {
        has: page.locator('.kui-list-header:has-text("Button Group")'),
      })
      .locator('[data-component="toolbar-control-group"]')
      .screenshot({ path: 'test-results/button-group-highlight.png' });
  }
});

test('hovers a lone control-group button as a whole, but keeps inner highlights in a real group', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });

  // A single-control group: hovering fills the whole pill, not an inner layer
  // inset from the border. The button background stays transparent while the
  // group takes the hover background.
  await page.goto('/?component=toolbar-control-group');
  const soloGroup = page
    .locator('[data-demo="toolbar-control-group"]')
    .locator('.kui-toolbar-control-group[data-single="true"]')
    .filter({ has: page.locator('button[aria-label="Pin View"]') })
    .first();
  const soloButton = soloGroup.locator('button[aria-label="Pin View"]');
  const transparent = 'rgba(0, 0, 0, 0)';
  await soloButton.hover();
  await expect
    .poll(() =>
      soloGroup.evaluate((g) => window.getComputedStyle(g).backgroundColor),
    )
    .not.toBe(transparent);
  if (browserName === 'chromium')
    await soloGroup.screenshot({
      path: 'test-results/toolbar-control-group-solo-hover.png',
    });

  // A genuine multi-button group still highlights the hovered button itself.
  await page.goto('/?component=toolbar-control-group');
  const multiGroup = page
    .locator(
      '.kui-toolbar-control-group[label="View Actions"], .kui-toolbar-control-group',
    )
    .filter({ has: page.locator('button[aria-label="Favorite View"]') })
    .first();
  const favorite = multiGroup.locator('button[aria-label="Favorite View"]');
  await favorite.hover();
  await expect
    .poll(() =>
      favorite.evaluate(
        (button) => window.getComputedStyle(button).backgroundColor,
      ),
    )
    .not.toBe(transparent);
});

test('shows a visible hover background on borderless toolbar-group buttons', async ({
  page,
}) => {
  await page.goto('/?component=toolbar-control-group');
  const group = page
    .locator('[data-demo="toolbar-control-group"]')
    .locator('.kui-toolbar-control-group[data-appearance="borderless"]')
    .filter({ has: page.locator('> button') })
    .first();
  const button = group.locator('> button').first();
  const groupBackground = () =>
    group.evaluate(
      (element) => window.getComputedStyle(element).backgroundColor,
    );
  const transparent = 'rgba(0, 0, 0, 0)';
  // Transparent at rest; a visible neutral tint on hover (not the page surface,
  // which would be invisible on a borderless group). KF-WZDQS8.
  await expect.poll(groupBackground).toBe(transparent);
  await button.hover();
  await expect.poll(groupBackground).not.toBe(transparent);
  await expect.poll(groupBackground).not.toBe('rgb(255, 255, 255)');
});

test('the ToolbarControlGroup Demo shape toggle switches each shape-controlled specimen', async ({
  page,
}) => {
  await page.goto('/?component=toolbar-control-group');
  const demo = page.locator('[data-demo="toolbar-control-group"]');
  const roundedGroups = demo.locator(
    '.kui-toolbar-control-group[data-shape="rounded"]',
  );
  const shapeControlledGroups = demo
    .locator(':scope > [data-catalog-example]')
    .filter({
      hasNot: page
        .locator('[data-catalog-example-label]')
        .filter({ hasText: /^(Shape|Wrapping Zone Sizing)$/ }),
    })
    .locator('.kui-toolbar-control-group');
  const shapeControlledCount = await shapeControlledGroups.count();
  const sampleGroup = demo
    .locator('.kui-toolbar-control-group')
    .filter({ has: page.locator('button[aria-label="Pin View"]') })
    .first();

  // Default: every group is pill (22px), none rounded.
  await expect(sampleGroup).toHaveCSS('border-radius', '22px');
  await expect(roundedGroups).toHaveCount(0);

  // The toggle group and wrapping-zone fixture keep their own shapes.
  await demo.getByRole('button', { name: 'Rounded' }).click();
  await expect(sampleGroup).toHaveCSS('border-radius', '12px');
  await expect(roundedGroups).toHaveCount(shapeControlledCount);
  await expect
    .poll(() =>
      shapeControlledGroups.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-shape')),
      ),
    )
    .toEqual(Array<string>(shapeControlledCount).fill('rounded'));

  // And back to pill.
  await demo.getByRole('button', { name: 'Pill' }).click();
  await expect(sampleGroup).toHaveCSS('border-radius', '22px');
  await expect(roundedGroups).toHaveCount(0);
  await expect
    .poll(() =>
      shapeControlledGroups.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-shape')),
      ),
    )
    .toEqual(Array<string>(shapeControlledCount).fill('pill'));
});

test('every ToolbarText size renders in the UI sans stack, never a monospace fallback', async ({
  page,
}) => {
  const families = async () =>
    page.locator('.kui-toolbar-text').evaluateAll((nodes) => {
      const sans = window
        .getComputedStyle(document.body)
        .getPropertyValue('font-family');
      return {
        sans,
        texts: nodes.map((node) => ({
          size: node.getAttribute('data-size'),
          family: window.getComputedStyle(node).fontFamily,
        })),
      };
    });

  await page.goto('/?component=toolbar-text');
  const catalog = await families();
  expect(new Set(catalog.texts.map(({ size }) => size))).toEqual(
    new Set(['xlarge', 'xlarge-fixed', 'large', 'default', 'small', 'xsmall']),
  );
  expect(catalog.sans).not.toMatch(/mono/i);
  for (const { family } of catalog.texts) expect(family).toBe(catalog.sans);

  // The List demo's compact "Workspace" / "Ready" toolbar labels.
  await page.goto('/?component=list');
  const list = await families();
  const small = list.texts.filter(({ size }) => size === 'small');
  expect(small.length).toBeGreaterThanOrEqual(2);
  for (const { family } of small) expect(family).toBe(list.sans);
});

test('actionable ToolbarText stays beside its chip, ellipsizes, and activates by pointer or keyboard', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?component=toolbar-text');
  const example = page.locator('[data-demo-toolbar-text-action]');
  const toolbar = example.locator('.kui-toolbar');
  const title = example.getByRole('button', {
    name: 'Annual Maintenance Procurement Plan',
  });
  const chip = example.locator('.kui-chip');
  await expect(
    example.getByRole('searchbox', { name: 'Search Demands' }),
  ).toBeVisible();
  await expect(example.locator('input')).toHaveCount(0);
  expect(
    await example
      .locator('.kui-search-field')
      .evaluate((field) => window.getComputedStyle(field, '::before').content),
  ).toBe('"Search demands"');
  // The catalog stack caps examples at 736px. Lift that cap so the roomy
  // toolbar really receives the 850px requested below on every platform.
  await example.evaluate((root) => {
    const stack = root.closest<HTMLElement>('.kui-catalog-example-stack')!;
    stack.style.maxWidth = '864px';
  });
  const geometry = () =>
    example.evaluate((root) => {
      const button = root.querySelector<HTMLButtonElement>(
        'button.kui-toolbar-text',
      )!;
      const label = button.querySelector<HTMLElement>(
        '.kui-toolbar-text__text',
      )!;
      const chip = root.querySelector<HTMLElement>('.kui-chip')!;
      const buttonRect = button.getBoundingClientRect();
      const chipRect = chip.getBoundingClientRect();
      const toolbarRect = root
        .querySelector('.kui-toolbar')!
        .getBoundingClientRect();
      const chipLabel = chip.querySelector<HTMLElement>('.kui-chip__label')!;
      return {
        toolbarWidth: toolbarRect.width,
        buttonWidth: buttonRect.width,
        gap: chipRect.left - buttonRect.right,
        sameRow: Math.abs(chipRect.top - buttonRect.top) < 12,
        truncated: label.scrollWidth > label.clientWidth + 1,
        chipTruncated: chipLabel.scrollWidth > chipLabel.clientWidth + 1,
        overflow:
          root.querySelector('.kui-toolbar')!.scrollWidth >
          toolbarRect.width + 1,
      };
    });

  await toolbar.evaluate(
    (node) => ((node as HTMLElement).style.width = '850px'),
  );
  const roomy = await geometry();
  expect(roomy.toolbarWidth).toBeGreaterThanOrEqual(840);
  expect(roomy.sameRow).toBe(true);
  expect(roomy.gap).toBeGreaterThanOrEqual(0);
  expect(roomy.gap).toBeLessThan(20);
  expect(roomy.truncated).toBe(false);
  expect(roomy.chipTruncated).toBe(false);
  if (browserName === 'chromium')
    await toolbar.screenshot({
      path: 'test-results/actionable-toolbar-title-wide.png',
    });
  if (browserName === 'chromium')
    await example.screenshot({
      path: 'test-results/actionable-toolbar-example-wide.png',
    });

  await toolbar.evaluate(
    (node) => ((node as HTMLElement).style.width = '550px'),
  );
  const narrow = await geometry();
  expect(narrow.toolbarWidth).toBeCloseTo(550, 0);
  expect(narrow.buttonWidth).toBeLessThan(roomy.buttonWidth);
  expect(narrow.sameRow).toBe(true);
  expect(narrow.gap).toBeGreaterThanOrEqual(0);
  expect(narrow.gap).toBeLessThan(20);
  expect(narrow.truncated).toBe(true);
  expect(narrow.chipTruncated).toBe(false);
  expect(narrow.overflow).toBe(false);
  await expect(chip).toBeVisible();
  if (browserName === 'chromium')
    await toolbar.screenshot({
      path: 'test-results/actionable-toolbar-title-narrow.png',
    });
  if (browserName === 'chromium')
    await example.screenshot({
      path: 'test-results/actionable-toolbar-example-narrow.png',
    });

  await title.click();
  await expect(page.locator('.catalog-log')).toHaveText(
    'Edit toolbar title requested',
  );
  await title.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Edit toolbar title requested',
  );
});

test('fixed extra-large ToolbarText keeps the font-l step across viewport widths', async ({
  page,
}, testInfo) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/?component=toolbar-text');
    const fixed = page.locator(
      '[data-demo="toolbar-text"] .kui-toolbar-text[data-size="xlarge-fixed"]',
    );
    await expect(fixed).toHaveAttribute('role', 'heading');
    await expect(fixed).toHaveAttribute('aria-level', '2');
    const sizes = await page.evaluate(() => ({
      fixed: Number.parseFloat(
        window.getComputedStyle(
          document.querySelector(
            '.kui-toolbar-text[data-size="xlarge-fixed"]',
          )!,
        ).fontSize,
      ),
      responsive: Number.parseFloat(
        window.getComputedStyle(
          document.querySelector('.kui-toolbar-text[data-size="xlarge"]')!,
        ).fontSize,
      ),
    }));
    expect(sizes.fixed).toBe(20);
    if (width === 1100) expect(sizes.responsive).toBeGreaterThan(sizes.fixed);
    await fixed.screenshot({
      path: testInfo.outputPath(`toolbar-text-fixed-${width}.png`),
    });
  }
});

test('ToolbarText overflow modes: single-line ellipsis, wrap, and capped line-clamp', async ({
  page,
}) => {
  await page.goto('/?component=toolbar-text');
  const xlargeText = page
    .locator('[data-demo="toolbar-text"] .kui-toolbar-text[data-size="xlarge"]')
    .first()
    .locator('.kui-toolbar-text__text');
  const ellipsis = page.locator(
    '[data-demo-toolbar-text-overflow="ellipsis"] [data-component="toolbar-text"]',
  );
  const wrap = page.locator(
    '[data-demo-toolbar-text-overflow="wrap"] [data-component="toolbar-text"]',
  );
  const capped = page.locator(
    '[data-demo-toolbar-text-overflow="capped"] [data-component="toolbar-text"]',
  );
  // The truncation lives on the inner text element (text-overflow is a no-op on
  // the flex box itself).
  const ellipsisText = ellipsis.locator('.kui-toolbar-text__text');
  const cappedText = capped.locator('.kui-toolbar-text__text');

  // The clipped text box still needs real leading around the font's em square.
  // A 1em line box trims descenders in some system fonts even when horizontal
  // ellipsis behavior is correct.
  const xlargeMetrics = await xlargeText.evaluate((el) => {
    const style = window.getComputedStyle(el);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
      renderedHeight: el.getBoundingClientRect().height,
    };
  });
  expect(xlargeMetrics.lineHeight - xlargeMetrics.fontSize).toBeGreaterThan(1);
  expect(xlargeMetrics.renderedHeight).toBeCloseTo(xlargeMetrics.lineHeight, 0);

  // Default: one line, ellipsized (white-space nowrap + text-overflow ellipsis),
  // and the rendered text is actually clipped (scrollWidth exceeds clientWidth).
  await expect(ellipsisText).toHaveCSS('white-space', 'nowrap');
  await expect(ellipsisText).toHaveCSS('text-overflow', 'ellipsis');
  expect(
    await ellipsisText.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeGreaterThan(1);
  const oneLine = await ellipsis.evaluate(
    (el) => el.getBoundingClientRect().height,
  );

  // Wrap: multiple lines, so it is visibly taller than the single-line box.
  await expect(wrap.locator('.kui-toolbar-text__text')).toHaveCSS(
    'white-space',
    'normal',
  );
  const wrapped = await wrap.evaluate(
    (el) => el.getBoundingClientRect().height,
  );
  expect(wrapped).toBeGreaterThan(oneLine);

  // Capped: line-clamp to 2 and shorter than the uncapped wrap of the same text.
  await expect(cappedText).toHaveCSS('-webkit-line-clamp', '2');
  const cappedHeight = await capped.evaluate(
    (el) => el.getBoundingClientRect().height,
  );
  expect(cappedHeight).toBeLessThan(wrapped);
});

test('the FloatingToolbar Demo toggles a dark floating toolbar and auto-hides on leave', async ({
  page,
}) => {
  await page.goto('/?component=floating-toolbar');
  const floating = page.locator(
    '[data-demo-floating-toolbar-stage] .kui-floating-toolbar',
  );
  await expect(floating).toHaveCount(0);

  await page.getByRole('button', { name: 'Show Floating Toolbar' }).click();
  await expect(floating).toHaveCount(1);
  await expect(floating).toHaveAttribute('role', 'toolbar');
  await expect(floating).toHaveAttribute('data-position', 'bottom-end');
  await expect(floating).toHaveCSS('position', 'absolute');
  await expect(floating).toHaveCSS('color-scheme', 'dark');
  // Inset from the stage edges (past a top toolbar's own 8px), not covering it.
  const insets = await page.evaluate(() => {
    const stage = document
      .querySelector(
        '[data-demo-floating-toolbar-stage] .kui-catalog-example__viewport',
      )!
      .getBoundingClientRect();
    const floater = document
      .querySelector(
        '[data-demo-floating-toolbar-stage] .kui-floating-toolbar',
      )!
      .getBoundingClientRect();
    return {
      right: Math.round(stage.right - floater.right),
      bottom: Math.round(stage.bottom - floater.bottom),
    };
  });
  expect(insets.right).toBeGreaterThan(8);
  expect(insets.bottom).toBeGreaterThan(8);

  // Leaving and returning to the demo auto-hides it.
  await page.goto('/?component=toolbar');
  await page.goto('/?component=floating-toolbar');
  await expect(floating).toHaveCount(0);
});

test('paints a selected wa-button control on ::part(base), not the outer host box', async ({
  page,
}) => {
  await page.goto('/?component=toolbar-control-group');
  // Inject a data-single="false" group with a selected wa-button whose ::part(base)
  // is sized smaller than the 40px host. The selected background/border/shadow must
  // land on part(base) (matching the pill) — not the host, which would overflow the
  // group's rounded border as an oversized square (KF-5BDDQ9).
  const measured = await page.evaluate(async () => {
    const host =
      document.querySelector('.kui-catalog__canvas') ?? document.body;
    const group = document.createElement('div');
    group.className = 'kui-toolbar-control-group';
    group.setAttribute('data-single', 'false');
    group.innerHTML =
      '<wa-button appearance="plain" aria-pressed="true" aria-label="A"><span>A</span></wa-button><wa-button appearance="plain" aria-label="B"><span>B</span></wa-button>';
    host.append(group);
    const selected = group.querySelector(
      'wa-button[aria-pressed="true"]',
    ) as HTMLElement & { updateComplete?: Promise<unknown> };
    await selected.updateComplete;
    const base = selected.shadowRoot?.querySelector(
      '[part~="base"]',
    ) as HTMLElement;
    // Shrink part(base) below the host so a host-painted background would be visibly larger.
    base.style.minWidth = base.style.minHeight = '24px';
    base.style.width = base.style.height = '24px';
    const read = (el: Element) => {
      const style = window.getComputedStyle(el);
      return {
        background: style.backgroundColor,
        shadow: style.boxShadow,
        border: style.borderColor,
      };
    };
    const result = { host: read(selected), base: read(base) };
    group.remove();
    return result;
  });
  const transparent = 'rgba(0, 0, 0, 0)';
  // The visual (part base) carries the selected paint; the host stays clear.
  expect(measured.base.background).not.toBe(transparent);
  expect(measured.base.shadow).not.toBe('none');
  expect(measured.host.background).toBe(transparent);
  expect(measured.host.shadow).toBe('none');
});

test('presents the LucideIcon modes as labeled examples that differ only in semantics', async ({
  page,
}) => {
  await page.goto('/?component=lucide-icon');
  const demo = page.locator('[data-demo="lucide-icon"]');
  await expect(demo).toHaveClass(/kui-catalog-example-stack/);
  const examples = demo.locator('.kui-catalog-example');
  await expect(examples).toHaveCount(7);
  // Each example is a ListHeader label + a note with aligned left edges.
  await expect(examples.nth(0).locator('.kui-list-header')).toHaveText(
    /Decorative/,
  );
  await expect(examples.nth(1).locator('.kui-list-header')).toHaveText(
    /Meaningful/,
  );
  await expect(examples.nth(2).locator('.kui-list-header')).toHaveText(
    /Status with Hover Text/,
  );
  await expect(examples.nth(3).locator('.kui-list-header')).toHaveText(
    /Icon Sizes/,
  );
  await expect(examples.nth(4).locator('.kui-list-header')).toHaveText(
    /Outline and Solid/,
  );
  await expect(examples.nth(5).locator('.kui-list-header')).toHaveText(
    /Icon Colors/,
  );
  await expect(examples.nth(6).locator('.kui-list-header')).toHaveText(
    /Inline with Text/,
  );
  await expect(examples.locator('.kui-catalog-example__note')).toHaveCount(7);
  const alignedLeftEdges = await examples.evaluateAll((nodes) =>
    nodes.map((example) => {
      const contentLeft = (selector: string) => {
        const element = example.querySelector(selector)!;
        const bounds = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          bounds.left +
          Number.parseFloat(style.borderLeftWidth) +
          Number.parseFloat(style.paddingLeft)
        );
      };
      return {
        label: contentLeft('.kui-list-header__title > .kui-text'),
        note: contentLeft('.kui-catalog-example__note'),
      };
    }),
  );
  for (const edges of alignedLeftEdges)
    expect(edges.note).toBeCloseTo(edges.label, 1);
  // Both render the same glyph — the difference is semantics, not appearance:
  // the decorative icon is hidden from AT; the meaningful one is labeled.
  await expect(examples.nth(0).locator('svg[data-lucide]')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  await expect(examples.nth(1).locator('svg[data-lucide]')).toHaveAttribute(
    'aria-label',
    'Notifications Ready',
  );
  const glyphs = await examples
    .locator('svg[data-lucide]')
    .evaluateAll((nodes) => nodes.map((node) => node.innerHTML));
  expect(glyphs[0]).toBe(glyphs[1]);
  const appearances = examples.nth(4).locator('svg[data-lucide]');
  await expect(appearances).toHaveCount(2);
  await expect(appearances.nth(0)).toHaveAttribute('fill', 'none');
  await expect(appearances.nth(1)).toHaveAttribute('fill', 'currentColor');
});

test('insets a self-bordered control and bare text so their edges line up in a content region', async ({
  page,
}) => {
  await page.goto('/?component=list-inset-control');
  const control = page
    .locator(
      '[data-demo="list-inset-control"] [data-component="list-inset-control"]',
    )
    .first();
  await expect(control).toBeVisible();
  // The wrapper is a stretch flex row; its child control fills the row width.
  await expect(control).toHaveCSS('display', 'flex');
  await expect(control).toHaveAttribute('data-sides', 'trbl');
  await expect(control).toHaveCSS('margin-top', '8px');
  const [controlBox, childBox] = await Promise.all([
    control.evaluate((el) => el.getBoundingClientRect().width),
    control
      .locator(':scope > *')
      .first()
      .evaluate((el) => el.getBoundingClientRect().width),
  ]);
  expect(Math.abs(controlBox - childBox)).toBeLessThanOrEqual(0.5);

  await page.goto('/?component=list-inset-text');
  // The first specimen, not an example note (itself a ListInsetText).
  const text = page
    .locator(
      '[data-demo="list-inset-text"] [data-component="list-inset-text"]:not([data-catalog-example-note])',
    )
    .first();
  await expect(text).toBeVisible();
  // Bare text carries the content-item geometry: 8px inline margin, 1px border, 8px padding.
  await expect(text).toHaveCSS('border-top-width', '1px');
  await expect(text).toHaveCSS('padding-left', '8px');
  await expect(text).toHaveCSS('margin-top', '8px');
  await expect(text).toHaveAttribute('data-sides', 'trbl');

  // sides="rl" keeps the horizontal inset but drops the vertical box space.
  const tight = page
    .locator(
      '[data-demo="list-inset-text"] .kui-list-inset-text[data-sides="rl"]',
    )
    .first();
  await expect(tight).toBeVisible();
  await expect(tight).toHaveCSS('padding-left', '8px');
  await expect(tight).toHaveCSS('border-left-width', '1px');
  await expect(tight).toHaveCSS('padding-top', '0px');
  await expect(tight).toHaveCSS('border-top-width', '0px');
  await expect(tight).toHaveCSS('margin-top', '0px');
  await expect(tight).toHaveAttribute('data-sides', 'rl');
});

test('ListInsetControl stretches a Select, a text input, and a Button across its row', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?component=list-inset-control');
    const controls = page.locator(
      '[data-demo="list-inset-control"] [data-component="list-inset-control"]',
    );
    for (const tag of ['kui-select', '.kui-text-field', '.kui-button']) {
      const inset = controls.filter({ has: page.locator(`> ${tag}`) }).last();
      await inset.scrollIntoViewIfNeeded();
      await expect(inset.locator(`> ${tag}`)).toBeVisible();
      const widths = await inset.evaluate((element, childTag) => {
        const child = element.querySelector(`:scope > ${childTag}`)!;
        // A Select's bordered box is its trigger, a TextField's its box; a
        // Button is its own box.
        const visible =
          child.querySelector(
            ':scope > :is(.kui-select__trigger, .kui-text-field__box)',
          ) ?? child;
        return {
          inset: element.getBoundingClientRect().width,
          child: child.getBoundingClientRect().width,
          visible: visible?.getBoundingClientRect().width ?? 0,
        };
      }, tag);
      // The host and its visible bordered box both span the whole inset row.
      expect(widths.inset).toBeGreaterThan(200);
      expect(Math.abs(widths.inset - widths.child)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(widths.inset - widths.visible)).toBeLessThanOrEqual(0.5);
    }
  }
});

test('applies text and control insets only to selected physical sides', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  const edges = (locator: ReturnType<typeof page.locator>, property: string) =>
    locator.evaluate((element, name) => {
      const style = window.getComputedStyle(element);
      return ['Top', 'Right', 'Bottom', 'Left'].map((side) =>
        parseFloat(
          style.getPropertyValue(`${name}-${side.toLowerCase()}`) ||
            style.getPropertyValue(
              `${name}${side}`.replace(
                /[A-Z]/g,
                (letter) => `-${letter.toLowerCase()}`,
              ),
            ),
        ),
      );
    }, property);

  await page.goto('/?component=row');
  const row = page.locator(
    '[data-demo="row"] [data-text-insets="tbl"][data-control-insets="r"]',
  );
  await expect(row).toHaveAttribute('data-text-insets', 'tbl');
  await expect(row).toHaveAttribute('data-control-insets', 'r');
  expect(await edges(row, 'padding')).toEqual([17, 8, 17, 17]);
  // The nested-row inset is its own example so each specimen fits a
  // phone-width preview column.
  const nestedOuter = page.locator(
    '[data-demo="row"] [data-component="row"][data-text-insets="l"]',
  );
  expect(await edges(nestedOuter, 'padding')).toEqual([0, 0, 0, 17]);
  expect(
    await edges(nestedOuter.locator('[data-control-insets="b"]'), 'padding'),
  ).toEqual([0, 0, 8, 0]);
  if (browserName === 'chromium')
    await row.screenshot({ path: 'test-results/row-selected-insets-wide.png' });

  await page.goto('/?component=list');
  const list = page.locator(
    '[data-demo="list"] [data-text-insets="l"][data-control-insets="rb"]',
  );
  await expect(list).toHaveAttribute('data-text-insets', 'l');
  await expect(list).toHaveAttribute('data-control-insets', 'rb');
  expect(await edges(list, 'padding')).toEqual([0, 8, 8, 17]);
  expect(
    await edges(list.locator('[data-text-insets="t"]'), 'padding'),
  ).toEqual([17, 0, 0, 0]);
  if (browserName === 'chromium')
    await list.screenshot({
      path: 'test-results/list-selected-insets-wide.png',
    });

  await page.goto('/?component=list-inset-text');
  const text = page.locator('[data-demo="list-inset-text"] [data-sides="tbl"]');
  expect(await edges(text, 'margin')).toEqual([8, 0, 8, 8]);
  expect(await edges(text, 'border')).toEqual([1, 0, 1, 1]);
  expect(await edges(text, 'padding')).toEqual([8, 0, 8, 8]);
  if (browserName === 'chromium')
    await text.locator('..').screenshot({
      path: 'test-results/list-inset-text-sides-wide.png',
    });

  await page.goto('/?component=list-inset-control');
  const control = page.locator(
    '[data-demo="list-inset-control"] [data-sides="rb"]',
  );
  expect(await edges(control, 'margin')).toEqual([0, 8, 8, 0]);

  await page.setViewportSize({ width: 390, height: 844 });
  await control.scrollIntoViewIfNeeded();
  expect(await edges(control, 'margin')).toEqual([0, 8, 8, 0]);
  if (browserName === 'chromium')
    await control.locator('..').screenshot({
      path: 'test-results/list-inset-control-sides-narrow.png',
    });

  await page.setViewportSize({ width: 720, height: 900 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  expect(await edges(control, 'margin')).toEqual([0, 16, 16, 0]);
  await control.evaluate((element) => element.setAttribute('dir', 'rtl'));
  expect(await edges(control, 'margin')).toEqual([0, 16, 16, 0]);
});

test('keeps catalog specimens free of geometry highlight layers', async ({
  page,
  browserName,
}) => {
  await page.goto('/?component=list-header');
  const canvas = page.locator('.kui-catalog__canvas');
  await expect(page.locator('[data-demo-stage-inner]')).toHaveAttribute(
    'data-demo-mode',
    'component',
  );
  await expect(canvas.locator('[data-catalog-geometry-overlay]')).toHaveCount(
    0,
  );
  await expect(canvas.locator('[class*="kui-catalog__geometry-"]')).toHaveCount(
    0,
  );
  if (browserName === 'chromium')
    await canvas.screenshot({
      path: 'test-results/component-demo-no-overlay.png',
    });

  await page.goto('/?component=layout');
  await expect(page.locator('[data-demo-stage-inner]')).toHaveAttribute(
    'data-demo-mode',
    'composition',
  );
  await expect(canvas.locator('[data-catalog-geometry-overlay]')).toHaveCount(
    0,
  );
});

test('keeps a toolbar trailing zone flush right when leading and center are empty', async ({
  page,
}) => {
  await page.goto('/?component=toolbar');
  const gaps = await page.evaluate(() => {
    const host =
      document.querySelector('.kui-catalog__canvas') ?? document.body;
    const measure = (hasCenter: string, leading: string): number => {
      const bar = document.createElement('header');
      bar.className = 'kui-toolbar';
      bar.setAttribute('data-has-center', hasCenter);
      bar.style.width = '400px';
      bar.innerHTML = `<div class="kui-toolbar__leading">${leading}</div><div class="kui-toolbar__center"></div><div class="kui-toolbar__trailing"><button type="button" style="width:80px;height:40px">Trailing</button></div>`;
      host.append(bar);
      const barRect = bar.getBoundingClientRect();
      const button = bar
        .querySelector('.kui-toolbar__trailing button')!
        .getBoundingClientRect();
      const paddingRight = Number.parseFloat(
        window.getComputedStyle(bar).paddingRight,
      );
      const gap = barRect.right - button.right - paddingRight;
      bar.remove();
      return Math.round(gap * 10) / 10;
    };
    return {
      emptyLeadingNoCenter: measure('false', ''),
      emptyLeadingWithCenter: measure('true', ''),
      normal: measure('false', '<button type="button">Lead</button>'),
    };
  });
  // The trailing zone sits flush against the toolbar's right padding — no extra
  // gap from an empty leading/center zone (KF-5BEF2M).
  expect(gaps.emptyLeadingNoCenter).toBeLessThanOrEqual(0.5);
  expect(gaps.emptyLeadingWithCenter).toBeLessThanOrEqual(0.5);
  expect(gaps.normal).toBeLessThanOrEqual(0.5);
});

test('aligns the layout demo action buttons with the card border above them', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/?component=layout');
  const demo = page.locator('[data-demo="layout"]');
  const surface = demo.locator(
    '.kui-pane__content > [data-component="content-item"]',
  );
  const primary = demo.getByRole('button', { name: 'Primary Action' });
  await expect(surface).toBeVisible();
  const [surfaceLeft, buttonLeft] = await Promise.all([
    surface.evaluate((el) => el.getBoundingClientRect().left),
    primary.evaluate((el) => el.getBoundingClientRect().left),
  ]);
  expect(Math.abs(buttonLeft - surfaceLeft)).toBeLessThanOrEqual(0.5);
  if (browserName === 'chromium')
    await demo.screenshot({
      path: 'test-results/layout-demo-action-alignment.png',
    });
});

test('links catalog details to their first-party source and existing guidance', async ({
  page,
  browserName,
}) => {
  for (const [
    id,
    name,
    sourcePath,
    componentPath,
    documentationPath,
    guidanceLabel,
    templatePath,
  ] of [
    [
      'toolbar',
      'Toolbar',
      'ui/ux-demo/demos/toolbar.tsx',
      'ui/src/components/actions/toolbar/toolbar.tsx',
      'ui/docs/component-selection.md',
      'Guidance',
      'ui/docs/design/templates/toolbar.svg',
    ],
    [
      'recipe-app-shell',
      'Desktop Application Shell',
      'ui/ux-demo/recipes/app-shell.tsx',
      undefined,
      'ui/docs/recipes.md#desktop-application-shell',
      'Guidance',
      undefined,
    ],
    [
      'wa-button',
      'Button',
      'ui/ux-demo/webawesome-demos.tsx',
      undefined,
      'ui/docs/webawesome-theme.md#coverage',
      'Integration Guidance',
      undefined,
    ],
  ] as const) {
    await page.goto(`/?component=${id}`);
    const resources = page.getByRole('group', {
      name: `${name} resources`,
    });
    const source = resources.getByRole('link', {
      name: `${name}: Demo Source (opens in new tab)`,
    });
    const componentSource = resources.getByRole('link', {
      name: `${name}: Component Source (opens in new tab)`,
    });
    const designTemplate = resources.getByRole('link', {
      name: `${name}: Design Template (opens in new tab)`,
    });
    const guidance = resources.getByRole('link', {
      name: `${name}: ${guidanceLabel} (opens in new tab)`,
    });
    if (templatePath) {
      await expect(designTemplate).toHaveAttribute(
        'href',
        catalogRepositoryHref(templatePath),
      );
      await expect(designTemplate).toHaveAttribute('target', '_blank');
      await expect(designTemplate.locator('code')).toHaveText(templatePath);
    } else {
      await expect(designTemplate).toHaveCount(0);
    }
    await expect(source).toHaveAttribute(
      'href',
      catalogRepositoryHref(sourcePath),
    );
    await expect(guidance).toHaveAttribute(
      'href',
      catalogRepositoryHref(documentationPath),
    );
    const links = componentPath
      ? [source, componentSource, guidance]
      : [source, guidance];
    for (const link of links) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    if (componentPath) {
      await expect(componentSource).toHaveAttribute(
        'href',
        catalogRepositoryHref(componentPath),
      );
      await expect(componentSource.locator('code')).toHaveText(componentPath);
    } else {
      await expect(componentSource).toHaveCount(0);
    }
    await expect(source.locator('code')).toHaveText(sourcePath);
    await expect(guidance.locator('code')).toHaveText(documentationPath);
  }

  for (const layout of [
    { name: 'wide', width: 1440, height: 900, rootFontSize: '' },
    { name: 'narrow', width: 390, height: 844, rootFontSize: '' },
    { name: 'narrow-recipe', width: 390, height: 844, rootFontSize: '' },
    { name: 'zoom-200', width: 720, height: 900, rootFontSize: '200%' },
  ] as const) {
    const isRecipe =
      layout.name === 'narrow-recipe' || layout.name === 'zoom-200';
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.goto(
      `/?component=${isRecipe ? 'recipe-list-detail-dialog' : 'toolbar'}`,
    );
    if (layout.rootFontSize)
      await page.locator('html').evaluate((element, size) => {
        element.style.fontSize = size;
      }, layout.rootFontSize);
    const resources = page.getByRole('group', {
      name: `${isRecipe ? 'List-detail dialog' : 'Toolbar'} resources`,
    });
    const source = resources
      .locator('[data-component="toolbar-action-link"]')
      .first();
    const guidance = resources
      .locator('[data-component="toolbar-action-link"]')
      .last();
    await expect(resources).toBeVisible();
    await source.focus();
    await expect(source).toBeFocused();
    const geometry = await page.evaluate(() => ({
      documentOverflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
      resourceFlexWrap: window.getComputedStyle(
        document.querySelector<HTMLElement>(
          '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer .kui-toolbar-control-group[data-overflow="wrap"]',
        )!,
      ).flexWrap,
      footerSections: [
        ...document.querySelectorAll<HTMLElement>(
          '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer .kui-toolbar__leading, #kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer .kui-toolbar__trailing',
        ),
      ].map((section) => ({
        top: section.getBoundingClientRect().top,
        bottom: section.getBoundingClientRect().bottom,
        left: section.getBoundingClientRect().left,
        right: section.getBoundingClientRect().right,
        width: section.getBoundingClientRect().width,
      })),
      links: [
        ...document.querySelectorAll<HTMLElement>(
          '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer [data-component="toolbar-action-link"]',
        ),
      ].map((link) => {
        const linkRect = link.getBoundingClientRect();
        const hiddenLabelRect = link
          .querySelector<HTMLElement>('code')!
          .getBoundingClientRect();
        return {
          height: linkRect.height,
          hiddenLabelInlineOffset: Math.abs(
            hiddenLabelRect.left - linkRect.left,
          ),
          hiddenLabelWidth: hiddenLabelRect.width,
          outlineStyle: window.getComputedStyle(link).outlineStyle,
        };
      }),
    }));
    expect(geometry.documentOverflow).toBeLessThanOrEqual(1);
    expect(geometry.resourceFlexWrap).toBe('wrap');
    for (const section of geometry.footerSections) {
      expect(section.left).toBeGreaterThanOrEqual(-1);
      expect(section.right).toBeLessThanOrEqual(layout.width + 1);
      expect(section.width).toBeGreaterThan(0);
    }
    // A recipe (list-detail-dialog) links demo source + guidance; a component
    // (toolbar) also links its component source and its design template.
    expect(geometry.links).toHaveLength(isRecipe ? 2 : 4);
    for (const link of geometry.links) {
      expect(link.height).toBeGreaterThanOrEqual(30);
      expect(link.hiddenLabelInlineOffset).toBeLessThanOrEqual(1);
      expect(link.hiddenLabelWidth).toBeLessThanOrEqual(1);
    }
    if (layout.name.startsWith('narrow'))
      expect(geometry.footerSections[0].bottom).toBeLessThanOrEqual(
        geometry.footerSections[1].top + 1,
      );
    expect(geometry.links[0].outlineStyle).not.toBe('none');
    await expect(guidance).toBeVisible();
    if (browserName === 'chromium') {
      await page.screenshot({
        path: `test-results/catalog-resource-links-${layout.name}.png`,
        fullPage: true,
      });
    }
  }
});

test('loads the Web Awesome specimen bundle only when a matching route needs it', async ({
  page,
}) => {
  await page.goto('/?component=lucide-icon');
  await expect(page.locator('[data-demo="lucide-icon"]')).toBeVisible();
  expect(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((entry) => entry.name.includes('webawesome-demos-')),
    ),
  ).toBe(false);

  await page.locator('[data-action="toggle-webawesome-catalog"]').click();
  // Discouraged entries are hidden by default; open a supported one.
  await page.locator('[data-item-id="wa-copy-button"]').click();
  await expect(page.locator('[data-demo="wa-copy-button"]')).toBeVisible();
  expect(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((entry) => entry.name.includes('webawesome-demos-')),
    ),
  ).toBe(true);

  await page.goto('/?component=wa-input');
  await expect(page.locator('[data-demo="wa-input"]')).toBeVisible();
  await expect(page.locator('[data-item-id="wa-input"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('loads component-reachable package CSS through browser subpaths', async ({
  page,
}) => {
  await page.goto('/?component=toolbar');
  await expect(page.locator('[data-component="toolbar"]').first()).toHaveCSS(
    'display',
    'grid',
  );
  expect(
    await page
      .locator(':root')
      .evaluate((root) =>
        window
          .getComputedStyle(root)
          .getPropertyValue('--kui-color-text')
          .trim(),
      ),
  ).not.toBe('');

  await page.goto('/?component=empty-state');
  await expect(
    page.locator('[data-component="empty-state"]').first(),
  ).toHaveCSS('display', 'grid');
  await expect(
    page.locator('[data-component="empty-state"] .kui-loading-spinner'),
  ).toHaveCSS('display', 'block');
});

test('keeps EmptyState recovery centered and its open diagnostic disclosure readable', async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?component=empty-state');
    const state = page
      .locator('[data-demo="empty-state"] [data-component="empty-state"]')
      .filter({ hasText: 'Project Unavailable' });
    const summary = state.locator('.kui-disclosure__summary');
    const arrow = summary.locator('[data-component="disclosure-arrow"]');
    const title = summary.locator('.kui-disclosure__title');
    const details = state.locator('.kui-disclosure__content');
    const action = state.locator('.kui-empty-state__action');
    await expect(summary).toBeVisible();
    await expect(details).toBeVisible();
    const [stateBox, arrowBox, titleBox, actionBox] = await Promise.all([
      state.boundingBox(),
      arrow.boundingBox(),
      title.boundingBox(),
      action.boundingBox(),
    ]);
    expect(stateBox).not.toBeNull();
    expect(arrowBox).not.toBeNull();
    expect(titleBox).not.toBeNull();
    expect(actionBox).not.toBeNull();
    expect(titleBox!.x - (arrowBox!.x + arrowBox!.width)).toBeLessThan(16);
    expect(
      Math.abs(
        actionBox!.x +
          actionBox!.width / 2 -
          (stateBox!.x + stateBox!.width / 2),
      ),
    ).toBeLessThan(2);
    await expect(details).toHaveCSS('text-align', 'start');
    expect(stateBox!.x).toBeGreaterThanOrEqual(0);
    expect(stateBox!.x + stateBox!.width).toBeLessThanOrEqual(width);
  }
});

test('sizes and rotates the first-class disclosure arrow while Select keeps its independent half scale', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?component=disclosure-arrow');
  const demo = page.locator('[data-demo="disclosure-arrow"]');
  const button = demo.locator('[data-action="toggle-disclosure"]');
  const customButton = demo.locator('[data-action="toggle-custom-disclosure"]');
  const arrow = button.locator('[data-component="disclosure-arrow"]');
  const customArrow = customButton.locator(
    '[data-component="disclosure-arrow"]',
  );
  const arrowSize = () =>
    arrow.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return { width: bounds.width, height: bounds.height };
    });
  const labelsContained = () =>
    demo.evaluate((element) =>
      [...element.querySelectorAll('button')].every((control) => {
        const controlBounds = control.getBoundingClientRect();
        const labelBounds = control
          .querySelector('span:last-child')!
          .getBoundingClientRect();
        return (
          labelBounds.left >= controlBounds.left &&
          labelBounds.right <= controlBounds.right &&
          labelBounds.top >= controlBounds.top &&
          labelBounds.bottom <= controlBounds.bottom
        );
      }),
    );

  await expect(arrow).toHaveAttribute('data-open', 'false');
  await expect(arrow).toHaveAttribute('data-direction', 'right');
  await expect(arrow).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  await expect(button).toHaveAccessibleName('Details');
  expect(await arrowSize()).toEqual({ width: 18, height: 18 });
  if (browserName === 'chromium')
    await button.screenshot({
      path: 'test-results/disclosure-arrow-default-18px.png',
    });
  await expect(customButton).toHaveAttribute('aria-expanded', 'false');
  await expect(customButton).toHaveAccessibleName('Preview');
  await expect(customArrow).toHaveAttribute('data-direction', 'left');
  await expect(
    customArrow.locator('[data-lucide="arrow-right"]'),
  ).toBeVisible();
  await expect(customArrow).toHaveCSS(
    'transform',
    'matrix(-1, 0, 0, -1, 0, 0)',
  );
  expect(await labelsContained()).toBe(true);
  if (browserName === 'chromium')
    await demo.screenshot({
      path: 'test-results/disclosure-arrow-replacement-wide.png',
    });

  await arrow.evaluate((element) => {
    (element as HTMLElement).style.setProperty(
      '--kui-disclosure-arrow-size',
      '2rem',
    );
  });
  expect(await arrowSize()).toEqual({ width: 32, height: 32 });
  await arrow.evaluate((element) => {
    (element as HTMLElement).style.removeProperty(
      '--kui-disclosure-arrow-size',
    );
  });
  expect(await arrowSize()).toEqual({ width: 18, height: 18 });

  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(arrow).toHaveAttribute('data-open', 'true');
  await expect(arrow).toHaveAttribute('data-direction', 'down');
  await expect
    .poll(async () =>
      arrow.evaluate((element) => window.getComputedStyle(element).transform),
    )
    .toBe('matrix(0, 1, -1, 0, 0, 0)');
  await expect(customButton).toHaveAttribute('aria-expanded', 'false');
  if (browserName === 'chromium')
    await button.screenshot({ path: 'test-results/disclosure-arrow-open.png' });

  await page.locator('html').evaluate((element) => {
    element.style.setProperty('--kui-disclosure-arrow-duration', '10s');
  });
  await customButton.click();
  await expect(customButton).toHaveAttribute('aria-expanded', 'true');
  await expect(customButton).toHaveAccessibleName('Preview');
  await expect(customArrow).toHaveAttribute('data-open', 'true');
  await expect(customArrow).toHaveAttribute('data-direction', 'up');
  await expect
    .poll(
      async () =>
        customArrow.evaluate((element) =>
          element
            .getAnimations()
            .some(
              (animation) =>
                animation instanceof CSSTransition &&
                animation.transitionProperty === 'transform',
            ),
        ),
      { message: 'Expected a transform transition' },
    )
    .toBe(true);
  const midpoint = await customArrow.evaluate((element) => {
    const transition = element
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === 'transform',
      );
    if (!transition) throw new Error('Expected a transform transition');
    transition.pause();
    transition.effect?.updateTiming({ easing: 'linear' });
    const duration = transition.effect?.getComputedTiming().duration;
    if (typeof duration !== 'number')
      throw new Error('Expected a finite transform transition');
    transition.currentTime = duration / 2;
    const { a, b, c, d } = new DOMMatrixReadOnly(
      window.getComputedStyle(element).transform,
    );
    return { a, b, c, d };
  });
  expect(midpoint.a).toBeCloseTo(-Math.SQRT1_2, 2);
  expect(midpoint.b).toBeCloseTo(-Math.SQRT1_2, 2);
  expect(midpoint.c).toBeCloseTo(Math.SQRT1_2, 2);
  expect(midpoint.d).toBeCloseTo(-Math.SQRT1_2, 2);
  if (browserName === 'chromium')
    await customButton.screenshot({
      path: 'test-results/disclosure-arrow-replacement-mid-clockwise.png',
    });
  await customArrow.evaluate((element) => {
    element.getAnimations().forEach((animation) => animation.finish());
  });
  await page
    .locator('html')
    .evaluate((element) =>
      element.style.removeProperty('--kui-disclosure-arrow-duration'),
    );
  await expect
    .poll(async () =>
      customArrow.evaluate(
        (element) => window.getComputedStyle(element).transform,
      ),
    )
    .toBe('matrix(0, -1, 1, 0, 0, 0)');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Custom disclosure opened',
  );

  await customButton.press('Space');
  await expect(customButton).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Custom disclosure closed',
  );
  await customButton.press('Enter');
  await expect(customButton).toHaveAttribute('aria-expanded', 'true');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Custom disclosure opened',
  );
  await expect
    .poll(async () =>
      customArrow.evaluate(
        (element) => window.getComputedStyle(element).transform,
      ),
    )
    .toBe('matrix(0, -1, 1, 0, 0, 0)');
  await expect(customButton).toBeFocused();
  if (browserName === 'chromium')
    await demo.screenshot({
      path: 'test-results/disclosure-arrow-replacement-focused-open-context.png',
    });

  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await demo.evaluate((element) =>
      window.getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/),
    ),
  ).toHaveLength(1);
  if (browserName === 'chromium')
    await demo.screenshot({
      path: 'test-results/disclosure-arrow-replacement-narrow-stable.png',
    });

  await page.setViewportSize({ width: 720, height: 900 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  expect(await arrowSize()).toEqual({ width: 36, height: 36 });
  const zoomGeometry = await demo.evaluate((element) => ({
    columns: window
      .getComputedStyle(element)
      .gridTemplateColumns.trim()
      .split(/\s+/).length,
    labelsContained: [...element.querySelectorAll('button')].every(
      (control) => {
        const controlBounds = control.getBoundingClientRect();
        const labelBounds = control
          .querySelector('span:last-child')!
          .getBoundingClientRect();
        return (
          labelBounds.left >= controlBounds.left &&
          labelBounds.right <= controlBounds.right &&
          labelBounds.top >= controlBounds.top &&
          labelBounds.bottom <= controlBounds.bottom
        );
      },
    ),
  }));
  expect(zoomGeometry).toEqual({ columns: 1, labelsContained: true });
  if (browserName === 'chromium') {
    await button.screenshot({
      path: 'test-results/disclosure-arrow-default-zoom-200.png',
    });
    await demo.screenshot({
      path: 'test-results/disclosure-arrow-replacement-zoom-200.png',
    });
  }

  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=select');
  const select = page.locator('[data-demo="select"] kui-select').first();
  const selectDisclosure = () =>
    select.evaluate((element) => {
      const icon = element.querySelector<HTMLElement>('.kui-select__caret');
      const bounds = icon?.getBoundingClientRect();
      return icon
        ? {
            height: bounds!.height,
            transform: window.getComputedStyle(icon).transform,
            token: window
              .getComputedStyle(element)
              .getPropertyValue('--kui-disclosure-icon-scale')
              .trim(),
            width: bounds!.width,
          }
        : null;
    });
  const selectDisclosureAt100 = await selectDisclosure();
  expect(Number.parseFloat(selectDisclosureAt100?.token ?? '')).toBe(0.5);
  expect(selectDisclosureAt100?.transform).toMatch(
    /^matrix\(0\.5, 0, 0, 0\.5,/,
  );
  expect(selectDisclosureAt100?.width).toBeCloseTo(10, 4);
  expect(selectDisclosureAt100?.height).toBeCloseTo(8, 4);

  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  const selectDisclosureAt200 = await selectDisclosure();
  expect(Number.parseFloat(selectDisclosureAt200?.token ?? '')).toBe(0.5);
  expect(selectDisclosureAt200?.transform).toMatch(
    /^matrix\(0\.5, 0, 0, 0\.5,/,
  );
  expect(selectDisclosureAt200?.width).toBeCloseTo(
    selectDisclosureAt100!.width * 2,
    4,
  );
  expect(selectDisclosureAt200?.height).toBeCloseTo(
    selectDisclosureAt100!.height * 2,
    4,
  );
  if (browserName === 'chromium')
    await select.screenshot({
      path: 'test-results/select-disclosure-half-scale-zoom-200.png',
    });
});

test('applies shared pane and content-item geometry across responsive and 200% zoom layouts', async ({
  page,
  browserName,
}) => {
  const cases = [
    { name: 'wide', width: 1440, height: 900, rootFontSize: '', scale: 1 },
    {
      name: 'intermediate',
      width: 900,
      height: 900,
      rootFontSize: '',
      scale: 1,
    },
    { name: 'narrow', width: 390, height: 844, rootFontSize: '', scale: 1 },
    {
      name: 'zoom-200',
      width: 720,
      height: 900,
      rootFontSize: '200%',
      scale: 2,
    },
  ] as const;

  for (const layout of cases) {
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.goto('/?component=pane');
    if (layout.rootFontSize)
      await page.locator('html').evaluate((element, size) => {
        element.style.fontSize = size;
      }, layout.rootFontSize);
    if (layout.name === 'intermediate' || layout.name === 'zoom-200')
      await page.locator('[data-action="toggle-theme"]').click();

    const geometry = await page.evaluate(() => {
      const number = (selector: string, property: string) =>
        parseFloat(
          window
            .getComputedStyle(document.querySelector(selector)!)
            .getPropertyValue(property),
        );
      return {
        panePadding: number(
          '[data-demo="pane"] [data-component="pane"]',
          'padding-left',
        ),
        contentGap: number('[data-demo="pane"] .kui-pane__content', 'row-gap'),
        itemMargin: number(
          '[data-demo="pane"] .kui-content-item',
          'margin-left',
        ),
        itemPadding: number(
          '[data-demo="pane"] .kui-content-item',
          'padding-left',
        ),
        itemBorder: number(
          '[data-demo="pane"] .kui-content-item',
          'border-left-width',
        ),
        itemRadius: number(
          '[data-demo="pane"] .kui-content-item',
          'border-top-left-radius',
        ),
        scrollOwners: document.querySelectorAll(
          '#kui-catalog-left-rail .kui-pane__content',
        ).length,
        sidebarOverflow: window.getComputedStyle(
          document.querySelector<HTMLElement>(
            '#kui-catalog-left-rail .kui-pane__content',
          )!,
        ).overflowY,
        horizontalOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
    expect(geometry).toMatchObject({
      panePadding: 0,
      contentGap: 24 * layout.scale,
      itemMargin: 8 * layout.scale,
      itemPadding: 8 * layout.scale,
      itemBorder: 1,
      itemRadius: 1 + 11 * layout.scale,
      scrollOwners: 1,
      sidebarOverflow: 'auto',
    });
    expect(geometry.horizontalOverflow).toBeLessThanOrEqual(1);
    await expect(
      page
        .locator('[data-catalog-section] [data-component="list-item"]')
        .first(),
    ).toHaveAttribute('data-multiline', 'true');

    if (browserName === 'chromium')
      await page.screenshot({
        path: `test-results/layout-${layout.name}.png`,
        fullPage: true,
      });
  }
  const pane = page
    .locator('[data-demo="pane"] [data-component="pane"]')
    .first();
  await expect(pane).toHaveClass(/kui-pane/);
  await expect(pane.locator('.kui-pane__content')).toHaveClass(/kui-content/);
});

test('scrolls the complete catalog sidebar and detail at wide and narrow sizes', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 260 });
  await page.goto('/?component=wa-zoomable-frame');

  const sidebarScroll = page.locator(
    '#kui-catalog-left-rail .kui-pane__content',
  );
  const detailScroll = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main] > .kui-pane > .kui-pane__content',
  );
  // This short work area is below the entry pane's pinned-chrome threshold,
  // so the pinned toolbar, description, and footer give way and the entry
  // pane itself scrolls as one column.
  const shortDetailScroll = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main] > .kui-pane',
  );
  await expect(shortDetailScroll).toHaveAttribute(
    'data-chrome-placement',
    'auto',
  );
  for (const [name, scrollOwner] of [
    ['sidebar', sidebarScroll],
    ['detail', shortDetailScroll],
  ] as const) {
    const range = await scrollOwner.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    );
    expect(range, `${name} scroll range`).toBeGreaterThan(0);
    await scrollOwner.evaluate((element) =>
      element.scrollTo(0, element.scrollHeight),
    );
    await expect
      .poll(() =>
        scrollOwner.evaluate(
          (element) =>
            element.scrollTop + element.clientHeight - element.scrollHeight,
        ),
      )
      .toBeGreaterThanOrEqual(-1);
  }
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-scroll-bottom-wide.png',
    });

  // Narrow, the detail pane stays the one scroll owner (the sidebar is a
  // closed overlay); the document itself never scrolls.
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/?component=row');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
  ).toBeLessThanOrEqual(1);
  expect(
    await detailScroll.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    ),
  ).toBeGreaterThan(0);
  await detailScroll.evaluate((element) =>
    element.scrollTo(0, element.scrollHeight),
  );
  await expect
    .poll(() =>
      detailScroll.evaluate(
        (element) =>
          element.scrollTop + element.clientHeight - element.scrollHeight,
      ),
    )
    .toBeGreaterThanOrEqual(-1);
  await expect(
    page.locator(
      '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer',
    ),
  ).toBeInViewport();
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-scroll-bottom-narrow.png',
    });
});

test('insets the catalog canvas inside a sunken work pane', async ({
  page,
  browserName,
}) => {
  for (const viewport of [
    { width: 1920, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/?component=badge');
    const pane = page.locator(
      '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"]',
    );
    await expect(pane).toHaveAttribute('data-appearance', 'sunken');
    await expect(pane).not.toHaveAttribute('data-deep-inset', 'true');
    const stage = page.locator('.kui-catalog__stage');
    const canvas = page.locator('.kui-catalog__canvas');
    const stageBox = await stage.boundingBox();
    const canvasBox = await canvas.boundingBox();
    expect(stageBox).not.toBeNull();
    expect(canvasBox).not.toBeNull();
    expect(Math.abs(canvasBox!.x - stageBox!.x)).toBeLessThanOrEqual(1);
    await expect(stage).toHaveCSS('padding-left', '0px');
    await expect(canvas).toHaveCSS('padding-left', '16px');
    await expect(canvas).toHaveCSS('justify-items', 'start');
    if (browserName === 'chromium')
      await pane.locator('.kui-pane__content').screenshot({
        path: `test-results/catalog-stage-inset-${viewport.width}.png`,
      });
  }
});

test('fills the preview scroller for short Catalog specimens across backgrounds and widths', async ({
  page,
  browserName,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 1200 },
  ]) {
    await page.setViewportSize(viewport);
    // DisclosureArrow stays shorter than the stage at both widths (Badge and
    // Chip no longer do since their settings and link examples were added).
    await page.goto('/?component=disclosure-arrow');
    const scroller = page.locator(
      '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__content',
    );
    const stage = scroller.locator(':scope > [data-catalog-stage]');
    const menu = page.locator('[data-catalog-background-menu]');
    for (const background of [
      'checkerboard',
      'vertical-stripes',
      'layout-guide',
      'surface',
      'sunken',
    ]) {
      await menu.locator('.kui-popup-menu__trigger').click();
      await menu.locator(`[data-background-choice="${background}"]`).click();
      await expect(stage).toHaveAttribute('data-background-style', background);
      const geometry = await stage.evaluate((element) => {
        const stage = element.getBoundingClientRect();
        const content = element.parentElement!.getBoundingClientRect();
        return {
          stageTop: stage.top,
          contentTop: content.top,
          stageBottom: stage.bottom,
          contentBottom: content.bottom,
          stageHeight: stage.height,
          contentHeight: content.height,
          scrollHeight: element.parentElement!.scrollHeight,
        };
      });
      expect(geometry.stageHeight).toBeGreaterThanOrEqual(
        geometry.contentHeight - 1,
      );
      expect(
        Math.abs(geometry.stageBottom - geometry.contentBottom),
        JSON.stringify(geometry),
      ).toBeLessThanOrEqual(1);
      if (browserName === 'chromium' && background === 'checkerboard')
        await scroller.screenshot({
          path: `test-results/catalog-short-stage-${viewport.width}.png`,
        });
    }
  }
});

test('keeps Catalog display controls fully visible and usable across widths', async ({
  page,
  browserName,
}) => {
  let contrastOn = false;
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?component=badge');
    await expect(
      page.locator('[data-action="toggle-contrast"]'),
    ).toHaveAttribute('aria-pressed', String(contrastOn));
    const controls = page.locator(
      '[data-component="toolbar-control-group"][aria-label="Catalog Display Settings"]',
    );
    await expect(controls).toHaveAttribute('data-overflow', 'wrap');
    for (const locator of [
      page.locator('[data-action="toggle-contrast"]'),
      page.locator('[data-action="toggle-motion"]'),
      page.locator('[data-catalog-background-menu]'),
    ]) {
      const box = await locator.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    }
    if (browserName === 'chromium')
      await page.screenshot({
        path: `test-results/catalog-display-controls-${width}.png`,
      });
    await page.locator('[data-action="toggle-contrast"]').click();
    contrastOn = !contrastOn;
    await expect(
      page.locator('[data-action="toggle-contrast"]'),
    ).toHaveAttribute('aria-pressed', String(contrastOn));
    await page
      .locator('[data-catalog-background-menu] .kui-popup-menu__trigger')
      .click();
    await expect(
      page.locator(
        '[data-catalog-background-menu] [data-background-choice="surface"]',
      ),
    ).toBeVisible();
  }
});

test('switches catalog background patterns and surfaces across entries and themes', async ({
  page,
  browserName,
}) => {
  await page.goto('/?component=badge');
  const stage = page.locator('[data-catalog-stage]');
  const menu = page.locator('[data-catalog-background-menu]');
  const trigger = menu.locator('.kui-popup-menu__trigger');
  await expect(stage).toHaveAttribute('data-background-style', 'checkerboard');
  await expect(stage).toHaveCSS('background-size', '16px 16px');
  await expect(stage).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  const choices = [
    ['vertical-stripes', 'Vertical Stripes', '16px 16px', true],
    ['layout-guide', 'Layout Guide', 'auto', true],
    ['surface', 'Surface', 'auto', false],
    ['sunken', 'Sunken', 'auto', false],
    ['checkerboard', 'Checkerboard', '16px 16px', true],
  ] as const;
  for (const [value, label, size, patterned] of choices) {
    await trigger.click();
    await menu.locator(`[data-background-choice="${value}"]`).click();
    await expect(stage).toHaveAttribute('data-background-style', value);
    await expect(stage).toHaveCSS('background-size', size);
    const image = await stage.evaluate(
      (element) => window.getComputedStyle(element).backgroundImage,
    );
    expect(image === 'none').toBe(!patterned);
    if (value === 'layout-guide') {
      expect(image).toMatch(
        /rgba\(142, 142, 147, 0\.12\) 15px, rgba\(142, 142, 147, 0\.12\) 16px/,
      );
      expect(image).toMatch(
        /rgba\(142, 142, 147, 0\.12\) 23px, rgba\(142, 142, 147, 0\.12\) 24px/,
      );
      expect(image).toMatch(
        /rgba\(142, 142, 147, 0\.12\) 32px, rgba\(142, 142, 147, 0\.12\) 33px/,
      );
      await expect(stage).toHaveCSS('background-repeat', 'no-repeat');
    }
    await expect(page.locator('.catalog-log')).toHaveText(
      `Background: ${label}`,
    );
    await trigger.click();
    await expect(
      menu.locator(`[data-background-choice="${value}"]`),
    ).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    if (browserName === 'chromium')
      await page.screenshot({
        path: `test-results/catalog-background-${value}.png`,
      });
  }

  await trigger.click();
  await menu.locator('[data-background-choice="layout-guide"]').click();
  await page.locator('[data-catalog-sidebar] [data-item-id="chip"]').click();
  await expect(stage).toHaveAttribute('data-background-style', 'layout-guide');
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(stage).toHaveAttribute('data-background-style', 'layout-guide');
  await page.setViewportSize({ width: 390, height: 844 });
  await trigger.click();
  await expect(
    menu.locator('[data-background-choice="layout-guide"]'),
  ).toBeVisible();
  const menuBounds = await menu
    .locator(':scope > .kui-popup-menu__menu')
    .boundingBox();
  expect(menuBounds).not.toBeNull();
  expect(menuBounds!.x).toBeGreaterThanOrEqual(0);
  expect(menuBounds!.x + menuBounds!.width).toBeLessThanOrEqual(390);
  await page.keyboard.press('Escape');
  if (browserName === 'chromium') {
    await animationsSettled(page);
    await page.screenshot({
      path: 'test-results/catalog-background-layout-guide-narrow-dark.png',
    });
  }
  await page.reload();
  await expect(stage).toHaveAttribute('data-background-style', 'layout-guide');
});

test('uses one sunken surface under the transparent Catalog stage in both themes', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=badge');
  const pane = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"]',
  );
  await expect(pane).toHaveAttribute('data-appearance', 'sunken');
  const stage = page.locator('[data-catalog-stage]');
  const menu = page.locator('[data-catalog-background-menu]');
  await menu.locator('.kui-popup-menu__trigger').click();
  await menu.locator('[data-background-choice="sunken"]').click();
  for (const theme of ['light', 'dark']) {
    await expect(stage).toHaveAttribute('data-background-style', 'sunken');
    await expect(stage).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(stage).toHaveCSS('background-image', 'none');
    if (browserName === 'chromium')
      await page.screenshot({
        path: `test-results/catalog-sunken-background-${theme}.png`,
      });
    if (theme === 'light')
      await page.locator('[data-action="toggle-theme"]').click();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(stage).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-sunken-background-dark-narrow.png',
    });
});

test('tiles the catalog checkerboard through below-fold preview content', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto('/?component=row');

  const detailScroll = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__content',
  );
  const wideGeometry = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>('.kui-catalog__stage')!;
    const scrollOwner = document.querySelector<HTMLElement>(
      '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__content',
    )!;
    return {
      // The description's margin box, when it takes its place in the
      // scrolling column. It is pinned under the entry toolbar while the
      // entry pane is tall enough, and then adds nothing to the scroller.
      descriptionHeight: (() => {
        const description = document.querySelector<HTMLElement>(
          '[data-catalog-description]',
        );
        if (!description || !scrollOwner.contains(description)) return 0;
        const style = window.getComputedStyle(description);
        return (
          description.offsetHeight +
          Number.parseFloat(style.marginTop) +
          Number.parseFloat(style.marginBottom)
        );
      })(),
      stageHeight: stage.offsetHeight,
      stageContentHeight: stage.scrollHeight,
      viewportHeight: scrollOwner.clientHeight,
      scrollHeight: scrollOwner.scrollHeight,
      contentPaddingEnd: Number.parseFloat(
        window.getComputedStyle(scrollOwner).paddingBottom,
      ),
    };
  });
  expect(wideGeometry.stageHeight).toBeGreaterThan(wideGeometry.viewportHeight);
  expect(
    Math.abs(wideGeometry.stageHeight - wideGeometry.stageContentHeight),
  ).toBeLessThanOrEqual(1);
  // The scroller holds the stage (and the entry description only when it is
  // not pinned), plus any main Pane end padding after the stage. Both heights round a
  // fractional layout height independently (Firefox on Linux measured 1791
  // vs 1792), so allow the same 1px as the stage check.
  expect(
    Math.abs(
      wideGeometry.scrollHeight -
        wideGeometry.stageContentHeight -
        wideGeometry.descriptionHeight -
        wideGeometry.contentPaddingEnd,
    ),
  ).toBeLessThanOrEqual(1);
  await detailScroll.evaluate((element) =>
    element.scrollTo(0, element.scrollHeight),
  );
  await expect
    .poll(() =>
      detailScroll.evaluate(
        (element) =>
          element.scrollTop + element.clientHeight - element.scrollHeight,
      ),
    )
    .toBeGreaterThanOrEqual(-1);

  const wideBottomGeometry = await page.evaluate(() => {
    const stage = document
      .querySelector<HTMLElement>('.kui-catalog__stage')!
      .getBoundingClientRect();
    const scrollOwner = document
      .querySelector<HTMLElement>(
        '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__content',
      )!
      .getBoundingClientRect();
    return {
      stageBottom: stage.bottom,
      scrollOwnerBottom: scrollOwner.bottom,
    };
  });
  expect(
    Math.abs(
      wideBottomGeometry.stageBottom - wideBottomGeometry.scrollOwnerBottom,
    ),
  ).toBeLessThanOrEqual(1);

  const wideBox = await detailScroll.boundingBox();
  if (!wideBox) throw new Error('Missing wide catalog preview bounds');
  const widePixelY = Math.floor(wideBox.y + wideBox.height / 2);
  const widePixelX = Math.floor(wideBox.x + wideBox.width - 48);
  const wideLightTile = await page.screenshot({
    clip: { x: widePixelX, y: widePixelY, width: 1, height: 1 },
  });
  const wideDarkTile = await page.screenshot({
    clip: { x: widePixelX + 8, y: widePixelY, width: 1, height: 1 },
  });
  expect(wideLightTile.equals(wideDarkTile)).toBe(false);

  if (browserName === 'chromium')
    await detailScroll.screenshot({
      path: 'test-results/catalog-checkerboard-8px-wide.png',
    });

  // The checkerboard rides on the stage, which grows with the content.
  const stage = page.locator('.kui-catalog__stage');
  await expect(stage).toHaveCSS('background-repeat', 'repeat');
  await expect(stage).toHaveCSS('background-size', '16px 16px');
  const backgroundImage = await stage.evaluate(
    (element) => window.getComputedStyle(element).backgroundImage,
  );
  expect(backgroundImage).toContain('data:image/svg+xml');
  expect(backgroundImage).not.toContain('linear-gradient');

  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/?component=row');
  // Narrow, the preview scroller (not the document) carries the tiled stage.
  await detailScroll.evaluate((element) =>
    element.scrollTo(0, element.scrollHeight),
  );
  await expect(page.locator('.kui-catalog__stage')).toBeInViewport();
  expect(
    await detailScroll.evaluate((element) => element.scrollTop),
  ).toBeGreaterThan(0);

  const narrowStage = await page.locator('.kui-catalog__stage').boundingBox();
  if (!narrowStage) throw new Error('Missing narrow catalog stage bounds');
  const narrowPixelY = Math.floor(narrowStage.y + narrowStage.height - 48);
  const narrowLightTile = await page.screenshot({
    clip: { x: narrowStage.x + 6, y: narrowPixelY, width: 1, height: 1 },
  });
  const narrowDarkTile = await page.screenshot({
    clip: { x: narrowStage.x + 14, y: narrowPixelY, width: 1, height: 1 },
  });
  expect(narrowLightTile.equals(narrowDarkTile)).toBe(false);

  if (browserName === 'chromium')
    await detailScroll.screenshot({
      path: 'test-results/catalog-checkerboard-8px-narrow.png',
    });
});

test('reveals controlled Catalog selections only in the desktop sidebar without moving focus', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window as Window & { __catalogRevealCalls?: string[] };
    state.__catalogRevealCalls = [];
    const scrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (options): void {
      state.__catalogRevealCalls!.push(
        (this as HTMLElement).dataset.itemId ?? '',
      );
      scrollIntoView.call(this, options);
    };
  });
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto('/?component=wa-zoomable-frame');

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { __catalogRevealCalls?: string[] })
            .__catalogRevealCalls ?? [],
      ),
    )
    .toContain('wa-zoomable-frame');
  const theme = page.locator('[data-action="toggle-theme"]');
  await theme.focus();
  await page
    .locator('[data-item-id="toolbar"]')
    .evaluate((element) =>
      element.dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
  await expect(page.locator('[data-item-id="toolbar"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { __catalogRevealCalls?: string[] })
            .__catalogRevealCalls ?? [],
      ),
    )
    .toContain('toolbar');
  await expect(theme).toBeFocused();

  // Below the Workbench's 704px breakpoint the sidebar is a closed overlay.
  await page.setViewportSize({ width: 640, height: 600 });
  await page.goto('/?component=wa-zoomable-frame');
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => resolve()),
        ),
      ),
  );
  expect(
    await page.evaluate(
      () =>
        (window as Window & { __catalogRevealCalls?: string[] })
          .__catalogRevealCalls ?? [],
    ),
  ).toEqual([]);
});

test('routes the generated application-layout composition at wide and narrow sizes', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=layout');
  const demo = page.locator('[data-demo="layout"]');
  await expect(demo).toBeVisible();
  await expect(page.locator('[data-item-id="layout"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
  const wideGap = Number.parseFloat(
    await demo
      .locator('.kui-content')
      .evaluate((element) => window.getComputedStyle(element).rowGap),
  );
  await demo.getByRole('button', { name: 'Primary Action' }).click();
  await expect(page.locator('.catalog-log')).toHaveText('Add action requested');
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/component-catalog-layout-wide.png',
      fullPage: true,
    });
    await demo.screenshot({
      path: 'test-results/layout-new-item-alignment-after.png',
    });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  const narrowGap = Number.parseFloat(
    await demo
      .locator('.kui-content')
      .evaluate((element) => window.getComputedStyle(element).rowGap),
  );
  expect(narrowGap).toBe(wideGap);
  await expect(
    demo.getByRole('button', { name: 'Secondary Action' }),
  ).toBeVisible();
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/component-catalog-layout-narrow.png',
      fullPage: true,
    });
});

test('uses a collapsible pane shell, toolbar page chrome, and opt-in recipe notes', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=recipe-app-shell');

  const shell = page.locator('.kui-catalog');
  const sidebar = page.locator('#kui-catalog-left-rail');
  const pageHeader = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__header',
  );
  const stage = page.locator('.kui-catalog__stage');
  const footer = page.locator(
    '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer',
  );
  // Recipe notes are catalog-owned example notes, not recipe markup.
  const note = stage.locator('[data-catalog-example-note]');

  await expect(
    sidebar.getByRole('heading', { level: 1, name: 'Kerf' }),
  ).toBeVisible();
  await expect(sidebar.getByText('UI components', { exact: true })).toHaveCount(
    0,
  );
  await expect(
    sidebar.getByText('Production catalog', { exact: true }),
  ).toHaveCount(0);
  await expect(
    pageHeader.locator(':scope > [data-component="toolbar"]'),
  ).toBeVisible();
  await expect(
    pageHeader.getByRole('heading', {
      level: 2,
      name: 'Desktop Application Shell',
    }),
  ).toBeVisible();
  await expect(pageHeader.getByText('Recipes', { exact: true })).toHaveCount(0);
  await expect(
    footer.getByRole('group', {
      name: 'Desktop Application Shell Resources',
    }),
  ).toBeVisible();
  await expect(footer.locator('.catalog-log')).toHaveText('Catalog ready');
  await expect(note).toBeHidden();
  await expect(page.locator('[data-demo-stage-inner]')).toHaveAttribute(
    'data-recipe-notes-visible',
    'false',
  );

  const shellGeometry = await page.evaluate(() => {
    const pane =
      '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"]';
    const element = (selector: string) =>
      document.querySelector<HTMLElement>(selector)!;
    // The header and footer sit on the work area's opaque surface, not on the
    // stage's checkerboard.
    const surface = (start: HTMLElement) => {
      for (
        let node: HTMLElement | null = start;
        node;
        node = node.parentElement
      ) {
        const color = window.getComputedStyle(node).backgroundColor;
        if (color !== 'rgba(0, 0, 0, 0)') return color;
      }
      return 'rgba(0, 0, 0, 0)';
    };
    const header = element(`${pane} > .kui-pane__header`);
    const footer = element(`${pane} > .kui-pane__footer`);
    return {
      headerBackground: surface(header),
      // The pane draws its chrome dividers from the scroll state; the
      // toolbars draw none of their own.
      toolbarDividers: [...header.children, ...footer.children].map(
        (child) => child.getAttribute('divider-sides') ?? '',
      ),
      overflow:
        element(`${pane} > .kui-pane__content`).getAttribute(
          'data-scroll-overflow',
        ) ?? '',
      headerDivider: header.getAttribute('data-scroll-divider') ?? '',
      previewBackgroundImage: window.getComputedStyle(
        element('.kui-catalog__stage'),
      ).backgroundImage,
      footerBackground: surface(footer),
      footerDivider: footer.getAttribute('data-scroll-divider') ?? '',
    };
  });
  expect(shellGeometry.headerBackground).not.toBe('rgba(0, 0, 0, 0)');
  expect(shellGeometry.toolbarDividers.every((sides) => sides === '')).toBe(
    true,
  );
  expect(shellGeometry.headerDivider).toBe(
    shellGeometry.overflow.includes('t') ? 'b' : '',
  );
  expect(shellGeometry.previewBackgroundImage).toContain('data:image/svg+xml');
  expect(shellGeometry.footerBackground).not.toBe('rgba(0, 0, 0, 0)');
  expect(shellGeometry.footerDivider).toBe(
    shellGeometry.overflow.includes('b') ? 't' : '',
  );

  await page.getByRole('button', { name: 'Show Recipe Notes' }).click();
  await expect(page.locator('[data-demo-stage-inner]')).toHaveAttribute(
    'data-recipe-notes-visible',
    'true',
  );
  await expect(note).toBeVisible();
  await expect(note).toContainText('The app owns routing');
  // The note precedes the framed specimen instead of covering it.
  const noteBox = (await note.boundingBox())!;
  const specimenBox = (await stage
    .locator('[data-catalog-example-viewport]')
    .boundingBox())!;
  expect(noteBox.y + noteBox.height).toBeLessThanOrEqual(specimenBox.y + 1);
  await expect(page.locator('.catalog-log')).toHaveText('Recipe notes shown');

  await page.getByRole('button', { name: 'Hide Kerf Catalog' }).click();
  await expect(shell).toHaveAttribute('data-sidebar-collapsed', 'true');
  await expect(sidebar).toBeHidden();
  await expect(
    pageHeader.getByRole('button', { name: 'Show Kerf Catalog' }),
  ).toBeVisible();
  await expect
    .poll(
      async () =>
        (
          await page
            .locator(
              '#kui-catalog > .kui-workbench__center > [data-workbench-main]',
            )
            .boundingBox()
        )?.x ?? -1,
    )
    .toBeLessThanOrEqual(1);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/catalog-application-shell-collapsed-wide.png',
      fullPage: true,
    });
  await page.getByRole('button', { name: 'Show Kerf Catalog' }).click();
  await expect(shell).toHaveAttribute('data-sidebar-collapsed', 'false');
  await expect(sidebar).toBeVisible();
  await expect(
    sidebar.getByRole('navigation', { name: 'Kerf Components' }),
  ).toBeVisible();
  await expect
    .poll(() =>
      sidebar.evaluate((element) => window.getComputedStyle(element).transform),
    )
    .toBe('none');

  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/catalog-application-shell-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: 'test-results/catalog-application-shell-narrow.png',
      fullPage: true,
    });
  }
});

test('aligns a heading-toolbar trailing action with the following content surface', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=layout');
  const demo = page.locator('[data-demo="layout"]');
  const action = demo.locator(
    '[data-component="pane"] > .kui-pane__header .kui-toolbar__trailing [data-component="toolbar-control-group"]',
  );
  const following = demo.locator(
    '[data-component="pane"] > .kui-pane__header + .kui-pane__content > [data-component="content-item"]',
  );
  await expect(action).toHaveCount(1);
  await expect(following).toHaveCount(1);
  const [actionBox, followingBox] = await Promise.all([
    action.boundingBox(),
    following.first().boundingBox(),
  ]);
  expect(actionBox).not.toBeNull();
  expect(followingBox).not.toBeNull();
  // Both public components own the same trailing edge in this composition.
  expect(
    followingBox!.x + followingBox!.width - (actionBox!.x + actionBox!.width),
  ).toBeCloseTo(0, 0);
});

test('renders the header composition as two toolbars over a value table', async ({
  page,
  browserName,
}) => {
  const cases = [
    {
      name: 'wide',
      width: 1440,
      height: 900,
      rootFontSize: '',
      direction: 'ltr',
      scale: 1,
    },
    {
      name: 'narrow',
      width: 390,
      height: 844,
      rootFontSize: '',
      direction: 'ltr',
      scale: 1,
    },
    {
      name: 'rtl',
      width: 1100,
      height: 760,
      rootFontSize: '',
      direction: 'rtl',
      scale: 1,
    },
    {
      name: 'zoom-200',
      width: 720,
      height: 900,
      rootFontSize: '200%',
      direction: 'ltr',
      scale: 2,
    },
  ] as const;

  for (const layout of cases) {
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.goto('/?component=headers');
    await page.locator('html').evaluate((element, settings) => {
      (element as HTMLElement).dir = settings.direction;
      element.style.fontSize = settings.rootFontSize;
    }, layout);

    const demo = page.locator('[data-demo="headers"]');
    // Two heading toolbars (a page title and an icon+subtitle panel heading)
    // and one value table, each within the frame and with no page overflow.
    await expect(demo.locator('[data-component="toolbar"]')).toHaveCount(2);
    await expect(
      demo.locator(
        '.kui-toolbar__leading > [data-component="toolbar-control-group"] svg',
      ),
    ).toHaveCount(1);
    await expect(demo.locator('.kui-value-table')).toHaveCount(1);
    const summary = demo.locator('[data-component="list-inset-text"]');
    await expect(summary).toHaveText(
      'Production-backed primitives with explicit contracts.',
    );
    const geometry = await demo.evaluate((element) => {
      const frame = element.getBoundingClientRect();
      const summaryElement = element.querySelector<HTMLElement>(
        '[data-component="list-inset-text"]',
      )!;
      const summaryRange = document.createRange();
      summaryRange.selectNodeContents(summaryElement);
      const summary = summaryRange.getBoundingClientRect();
      const children = [
        ...element.querySelectorAll<HTMLElement>(
          '[data-component="toolbar"], .kui-value-table',
        ),
      ].map((child) => child.getBoundingClientRect());
      return {
        withinFrame: children.every(
          (child) =>
            child.left >= frame.left - 1 && child.right <= frame.right + 1,
        ),
        summaryStartInset:
          window.getComputedStyle(element).direction === 'rtl'
            ? frame.right - summary.right
            : summary.left - frame.left,
        documentOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
    expect(geometry.withinFrame).toBe(true);
    expect(
      Math.abs(geometry.summaryStartInset - 17 * layout.scale),
    ).toBeLessThanOrEqual(1);
    expect(geometry.documentOverflow).toBeLessThanOrEqual(1);

    if (browserName === 'chromium') {
      await page.screenshot({
        path: `test-results/header-composition-${layout.name}.png`,
        fullPage: true,
      });
      if (layout.name === 'wide') {
        await demo.screenshot({
          path: 'test-results/header-composition-reference-after.png',
        });
      }
    }
  }
});

test('keeps ValueTableRow block padding root-scaled and separators aligned', async ({
  page,
  browserName,
}) => {
  const layouts = [
    {
      name: 'wide',
      width: 1100,
      height: 760,
      fontSize: '100%',
      scale: 1,
      inlinePadding: 8,
    },
    {
      name: 'narrow',
      width: 390,
      height: 844,
      fontSize: '100%',
      scale: 1,
      inlinePadding: 8,
    },
    {
      name: 'zoom',
      width: 1100,
      height: 760,
      fontSize: '200%',
      scale: 2,
      inlinePadding: 8,
    },
    {
      name: 'compact-inline',
      width: 1100,
      height: 760,
      fontSize: '100%',
      scale: 1,
      inlinePadding: 4,
    },
  ] as const;

  for (const layout of layouts) {
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.goto('/?component=value-table');
    await page.locator('html').evaluate((element, fontSize) => {
      element.style.fontSize = fontSize;
    }, layout.fontSize);
    const demo = page.locator('[data-demo="value-table"]');
    if (layout.name === 'compact-inline') {
      await demo.evaluate((element) => {
        (element as HTMLElement).style.setProperty(
          '--kui-layout-item-padding',
          '.25rem',
        );
      });
    }
    const rows = demo.locator(
      '[data-component="value-table"][aria-label="Package Metadata"] .kui-value-table__row:not([data-placeholder="true"])',
    );
    await expect(rows).toHaveCount(3);

    const geometry = await rows.evaluateAll((elements) =>
      elements.map((element) => {
        const row = element as HTMLElement;
        const rowRect = row.getBoundingClientRect();
        const rowStyle = window.getComputedStyle(row);
        const separator = window.getComputedStyle(row, '::before');
        const icon = row.querySelector<HTMLElement>('.kui-value-table__icon');
        const label = row.querySelector<HTMLElement>(
          '.kui-value-table__label',
        )!;
        return {
          hasIcon: row.dataset.hasIcon,
          paddingBlockStart: Number.parseFloat(rowStyle.paddingBlockStart),
          paddingBlockEnd: Number.parseFloat(rowStyle.paddingBlockEnd),
          separatorLeft: Number.parseFloat(separator.left),
          separatorRight: Number.parseFloat(separator.right),
          iconWidth: icon?.getBoundingClientRect().width ?? 0,
          labelInset: label.getBoundingClientRect().left - rowRect.left,
        };
      }),
    );

    for (const row of geometry) {
      expect(row.paddingBlockStart).toBeCloseTo(8 * layout.scale, 4);
      expect(row.paddingBlockEnd).toBeCloseTo(8 * layout.scale, 4);
    }
    for (const [index, row] of geometry.slice(1).entries()) {
      const expected =
        index === 0
          ? {
              separatorLeft: layout.inlinePadding + 32,
              separatorRight: layout.inlinePadding,
              iconWidth: 24,
              labelInset: layout.inlinePadding + 32,
            }
          : {
              separatorLeft: layout.inlinePadding,
              separatorRight: layout.inlinePadding,
              iconWidth: 0,
              labelInset: layout.inlinePadding,
            };
      expect(row.separatorLeft).toBeCloseTo(
        expected.separatorLeft * layout.scale,
        4,
      );
      expect(row.separatorRight).toBeCloseTo(
        expected.separatorRight * layout.scale,
        4,
      );
      expect(row.iconWidth).toBeCloseTo(expected.iconWidth * layout.scale, 4);
      expect(row.labelInset).toBeCloseTo(expected.labelInset * layout.scale, 4);
    }

    if (browserName === 'chromium' && layout.name !== 'zoom') {
      await page.screenshot({
        path: `test-results/value-table-padding-${layout.name}.png`,
        fullPage: true,
      });
    }
  }
});

test('keeps search-field focus and caret when Delete removes a controlled token', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=search-field');
  const demo = page.locator('[data-demo="search-field"]');
  const editor = demo.getByRole('searchbox', { name: 'Search Tickets' });
  await editor.evaluate((element) => {
    const text = element.querySelector('[data-search-field-text]')!.firstChild!;
    const range = document.createRange();
    range.setStart(text, 4);
    range.collapse(true);
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    (element as HTMLElement).focus();
  });

  await page.keyboard.press('Delete');

  await expect(editor).toBeFocused();
  await expect(
    editor.locator('[data-component="search-field-token"]'),
  ).toHaveCount(1);
  await expect(
    editor.locator(
      '[data-component="search-field-token"][data-token-value="tag:client"]',
    ),
  ).toHaveCount(0);
  await expect(
    editor.locator(
      '[data-component="search-field-token"][data-token-value="is:active"]',
    ),
  ).toHaveCount(1);
  expect(
    await editor.evaluate((element) => {
      const selection = document.getSelection()!;
      const caret = selection.getRangeAt(0);
      const prefix = document.createRange();
      prefix.selectNodeContents(element);
      prefix.setEnd(caret.startContainer, caret.startOffset);
      const clone = document.createElement('div');
      clone.append(prefix.cloneContents());
      clone
        .querySelectorAll('[data-component="search-field-token"]')
        .forEach((token) => token.remove());
      return (clone.textContent ?? '').replaceAll('\u200b', '').length;
    }),
  ).toBe(4);
  await page.keyboard.type('owner ');
  await expect(editor).toContainText('NOT owner is:active AND parser');
  await expect(demo.locator('[data-demo-search-field-readout]')).toContainText(
    '1 filters · NOT owner  AND parser',
  );
  if (browserName === 'chromium')
    await demo
      .locator('.kui-catalog-example')
      .first()
      .screenshot({ path: 'test-results/search-field-delete-caret.png' });
});

test('search-field select-all + Delete empties cleanly without a stray newline', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=search-field');
  const demo = page.locator('[data-demo="search-field"]');
  const editor = demo.getByRole('searchbox', { name: 'Search Tickets' });
  const selectAll = 'ControlOrMeta+A';

  // Plain text: type fresh content, select all, Delete. A contenteditable host
  // leaves a bogus <br> here in every engine (renders as a newline, reads back
  // as a space); the wiring must strip it back to the canonical empty span.
  // Focus the editing host directly: a center-point click can land on one of
  // its descendant token action buttons and mutate controlled state before
  // the keyboard sequence begins.
  await editor.focus();
  await page.keyboard.press(selectAll);
  await page.keyboard.press('Delete');
  await editor.type('hello world');
  await page.keyboard.press(selectAll);
  await page.keyboard.press('Delete');
  await expect
    .poll(() => editor.evaluate((el) => el.querySelectorAll('br').length))
    .toBe(0);
  await expect
    .poll(() =>
      editor.evaluate((el) => (el.textContent ?? '').replaceAll('​', '')),
    )
    .toBe('');
  await expect(editor.locator('[data-search-field-text]')).toHaveCount(1);
  // The caret survives: typing resumes in place with no leading newline/space.
  await editor.type('x');
  await expect
    .poll(() =>
      editor.evaluate((el) => (el.textContent ?? '').replaceAll('​', '')),
    )
    .toBe('x');

  // Replacement typing consumes the select-all intent. A later Backspace is a
  // normal character deletion, not the synthetic whole-editor deletion path.
  await page.keyboard.press(selectAll);
  await page.keyboard.type('hello');
  await expect
    .poll(() =>
      editor.evaluate((el) => (el.textContent ?? '').replaceAll('​', '')),
    )
    .toBe('hello');
  await page.keyboard.press('Backspace');
  await expect
    .poll(() =>
      editor.evaluate((el) => (el.textContent ?? '').replaceAll('​', '')),
    )
    .toBe('hell');

  // Tokened: select-all + Delete also removes every chip and leaves no artifact.
  await page.goto('/?component=search-field');
  const editor2 = demo.getByRole('searchbox', { name: 'Search Tickets' });
  await editor2.focus();
  await page.keyboard.press(selectAll);
  await page.keyboard.press('Delete');
  await expect
    .poll(() => editor2.evaluate((el) => el.querySelectorAll('br').length))
    .toBe(0);
  await expect(
    editor2.locator('[data-component="search-field-token"]'),
  ).toHaveCount(0);
  await expect
    .poll(() =>
      editor2.evaluate((el) => (el.textContent ?? '').replaceAll('​', '')),
    )
    .toBe('');
});

test('pastes plain text into SearchField from a rich clipboard item and undoes it', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Rich clipboard writes need Chromium');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?component=search-field');
  const demo = page.locator('[data-demo="search-field"]');
  const editor = demo.getByRole('searchbox', { name: 'Search with Filters' });
  await editor.focus();
  await editor.pressSequentially('ab');
  await editor.evaluate((element) => {
    const view = window as Window & { searchPasteInput?: string[] };
    view.searchPasteInput = [];
    element.addEventListener('input', (event) => {
      view.searchPasteInput?.push((event as InputEvent).inputType);
    });
  });
  await page.evaluate(async () => {
    await window.navigator.clipboard.write([
      new ClipboardItem({
        'text/plain': new Blob(['Release\ntrain'], { type: 'text/plain' }),
        'text/html': new Blob(
          ['<h1 style="font-size:48px">Release<br>train</h1>'],
          { type: 'text/html' },
        ),
      }),
    ]);
  });
  await editor.press('ControlOrMeta+V');
  await expect(editor).toHaveText('abRelease train');
  await expect(editor.locator('h1, br')).toHaveCount(0);
  await expect(editor).toHaveCSS(
    'font-size',
    await demo
      .getByRole('searchbox', { name: 'Search Tickets' })
      .evaluate((element) => window.getComputedStyle(element).fontSize),
  );
  await expect(demo.locator('[data-demo-grammar-result]')).toHaveText(
    'abRelease train · 0 filters',
  );
  const inputTypes = await page.evaluate(
    () => (window as Window & { searchPasteInput?: string[] }).searchPasteInput,
  );
  expect(inputTypes).toEqual(['insertText']);
  await demo
    .locator('.kui-catalog-example')
    .filter({ hasText: 'Grammar Assisted Search' })
    .screenshot({ path: 'test-results/search-field-plain-paste.png' });
  await editor.press('ControlOrMeta+Z');
  await expect(editor).toHaveText('ab');
  await expect(demo.locator('[data-demo-grammar-result]')).toHaveText(
    'ab · 0 filters',
  );
});

test('edits, removes, and clears controlled search field content', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=search-field');
  const demo = page.locator('[data-demo="search-field"]');
  const editor = demo.getByRole('searchbox', { name: 'Search Tickets' });
  await expect(editor).toBeFocused();
  await expect(
    editor.locator('[data-component="search-field-token"]'),
  ).toHaveCount(2);
  const disabled = demo.getByRole('searchbox', { name: 'Saved Search' });
  await expect(disabled).toHaveAttribute('contenteditable', 'false');
  await expect(disabled.locator('button')).toHaveCount(2);
  await expect(disabled.locator('button').first()).toBeDisabled();
  await expect(disabled.locator('button').last()).toBeDisabled();
  const tokenGeometry = await editor.evaluate((element) => {
    const token = element.querySelector<HTMLElement>(
      '[data-component="search-field-token"]',
    )!;
    const text = element.querySelector<HTMLElement>(
      '[data-search-field-text]',
    )!;
    const tokenRect = token.getBoundingClientRect();
    const textRange = document.createRange();
    textRange.selectNodeContents(text);
    const textRect = textRange.getBoundingClientRect();
    return {
      editorLineHeight: Number.parseFloat(
        window.getComputedStyle(element).lineHeight,
      ),
      tokenHeight: tokenRect.height,
      centerDelta: Math.abs(
        tokenRect.top +
          tokenRect.height / 2 -
          (textRect.top + textRect.height / 2),
      ),
    };
  });
  expect(tokenGeometry.tokenHeight).toBeLessThanOrEqual(
    tokenGeometry.editorLineHeight,
  );
  expect(tokenGeometry.centerDelta).toBeLessThan(2);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/search-field-light-wide.png',
      fullPage: true,
    });

  await demo.getByRole('button', { name: 'Remove client tag' }).click();
  await expect(
    editor.locator('[data-component="search-field-token"]'),
  ).toHaveCount(1);
  await demo.getByRole('button', { name: 'Edit is:active' }).click();
  await expect(editor).toContainText('is:active');
  await expect(
    editor.locator('[data-component="search-field-token"]'),
  ).toHaveCount(0);
  await editor.press('End');
  await editor.pressSequentially(' owner');
  await expect(demo.locator('[data-demo-search-field-readout]')).toContainText(
    'owner',
  );

  await demo
    .locator('[data-search-field-id="catalog-search"]')
    .getByRole('button', { name: 'Clear Search' })
    .click();
  await expect(editor).toHaveText('');
  await expect(editor).toHaveAttribute('data-placeholder', 'Search');

  await editor.pressSequentially('hello');
  const alignment = () =>
    demo
      .locator('[data-search-field-id="catalog-search"]')
      .evaluate((field) => {
        const fieldRect = field.getBoundingClientRect();
        const leadingRect = field
          .querySelector<HTMLElement>('.kui-search-field__leading')!
          .getBoundingClientRect();
        const editorElement = field.querySelector<HTMLElement>(
          '.kui-search-field__editor',
        )!;
        const editorRect = editorElement.getBoundingClientRect();
        const editorStyle = window.getComputedStyle(editorElement);
        const clearRect = field
          .querySelector<HTMLElement>('.kui-search-field__clear')!
          .getBoundingClientRect();
        return {
          height: fieldRect.height,
          leadingCenter:
            leadingRect.top + leadingRect.height / 2 - fieldRect.top,
          firstLineCenter:
            editorRect.top +
            parseFloat(editorStyle.paddingBlockStart) +
            parseFloat(editorStyle.lineHeight) / 2 -
            fieldRect.top,
          clearCenter: clearRect.top + clearRect.height / 2 - fieldRect.top,
        };
      });
  const singleLine = await alignment();
  expect(singleLine.height).toBe(44);
  expect(
    Math.abs(singleLine.leadingCenter - singleLine.height / 2),
  ).toBeLessThan(0.1);
  expect(
    Math.abs(singleLine.firstLineCenter - singleLine.height / 2),
  ).toBeLessThan(0.1);
  expect(Math.abs(singleLine.clearCenter - singleLine.height / 2)).toBeLessThan(
    0.1,
  );
  await page.mouse.move(0, 0);
  if (browserName === 'chromium')
    await demo.locator('[data-search-field-id="catalog-search"]').screenshot({
      path: 'test-results/search-field-alignment-single-line-wide.png',
    });

  await editor.pressSequentially(
    ' across a deliberately long second line that proves the first-line controls stay pinned while editable content wraps naturally through the available width',
  );
  const multiline = await alignment();
  expect(multiline.height).toBeGreaterThan(singleLine.height);
  expect(multiline.leadingCenter).toBeCloseTo(singleLine.leadingCenter, 1);
  expect(multiline.firstLineCenter).toBeCloseTo(singleLine.firstLineCenter, 1);
  expect(multiline.clearCenter).toBeCloseTo(singleLine.clearCenter, 1);
  if (browserName === 'chromium')
    await demo.locator('[data-search-field-id="catalog-search"]').screenshot({
      path: 'test-results/search-field-alignment-multiline-wide.png',
    });

  await page.reload();
  await page.locator('[data-action="toggle-theme"]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/search-field-dark-narrow.png',
      fullPage: true,
    });
});

test('renders an interactive responsive find field inside a toolbar', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto('/?component=toolbar');
  const toolbar = page.locator(
    '[data-demo="toolbar"] [data-component="toolbar"][data-responsive="center-priority"]',
  );
  const editor = toolbar.getByRole('searchbox', { name: 'Find in Workspace' });
  const trigger = toolbar.getByRole('button', { name: 'Open find' });
  const field = toolbar.locator('[data-component="search-field"]');
  const group = field.locator('..');
  const outsideControl = page.locator('[data-action="toggle-theme"]');
  await expect(editor).toBeHidden();
  await expect(trigger).toBeVisible();
  await expect(field).toHaveAttribute('data-collapsible', 'true');
  await expect(field).toHaveAttribute('data-fill', 'true');
  await expect(field).toHaveAttribute('data-expanded', 'false');
  await expect(group).toHaveAttribute(
    'data-component',
    'toolbar-control-group',
  );
  await expect(group).toHaveCSS(
    'transition-property',
    'width, background-color, border-color',
  );
  await expect(group).toHaveCSS('transition-duration', '0.25s, 0.2s, 0.2s');
  const collapsedIconGeometry = await field.evaluate((element) => {
    const fieldRect = element.getBoundingClientRect();
    const iconRect = element.querySelector('svg')!.getBoundingClientRect();
    return {
      inset: iconRect.left + iconRect.width / 2 - fieldRect.left,
      center: fieldRect.width / 2,
    };
  });
  expect(collapsedIconGeometry.inset).toBeCloseTo(
    collapsedIconGeometry.center,
    1,
  );
  expect((await group.boundingBox())!.width).toBeLessThanOrEqual(50);
  await group.evaluate((element) =>
    element.addEventListener('transitionrun', (event) => {
      if ((event as TransitionEvent).propertyName === 'width')
        element.setAttribute('data-width-transition-seen', 'true');
    }),
  );
  if (browserName === 'chromium')
    await toolbar.screenshot({
      path: 'test-results/toolbar-find-wide-collapsed.png',
    });

  await trigger.click();
  await expect(group).toHaveAttribute('data-width-transition-seen', 'true');
  // Wait for the expand WIDTH transition to settle before measuring geometry —
  // `transitionrun` above only proves it started, so measuring now would catch the
  // field mid-animation and read a moving trailing control.
  await group.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        const finish = (): void => resolve();
        element.addEventListener(
          'transitionend',
          (event) => {
            if ((event as TransitionEvent).propertyName === 'width') finish();
          },
          { once: true },
        );
        window.setTimeout(finish, 600);
      }),
  );
  await expect(editor).toBeVisible();
  await expect(editor).toBeFocused();
  await expect(toolbar.locator('.kui-toolbar__leading')).toBeVisible();
  await expect(toolbar.locator('.kui-toolbar__trailing')).toBeVisible();
  await expect(group).toHaveCSS('height', '44px');
  await expect(field).toHaveCSS('height', '40px');
  // The catalog preview is fixed at 734px. Widen the rendered Toolbar after
  // expansion to exercise a center above the old 480px search cap.
  await toolbar.evaluate((element) => {
    element.style.width = '1280px';
    element.style.maxWidth = 'none';
  });
  const centerWidth = (await toolbar
    .locator('.kui-toolbar__center')
    .boundingBox())!.width;
  const groupWidth = (await group.boundingBox())!.width;
  const fieldWidth = (await field.boundingBox())!.width;
  expect(groupWidth).toBeGreaterThan(500);
  expect(Math.abs(groupWidth - centerWidth)).toBeLessThanOrEqual(2);
  expect(Math.abs(groupWidth - fieldWidth)).toBeLessThanOrEqual(6);
  if (browserName === 'chromium')
    await toolbar.screenshot({
      path: 'test-results/toolbar-find-fill-wide.png',
    });
  await toolbar.evaluate((element) => {
    element.style.removeProperty('width');
    element.style.removeProperty('max-width');
  });
  await expect
    .poll(async () => (await group.boundingBox())!.width)
    .toBeLessThan(500);
  await expect(field).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  expect(
    await group.evaluate(
      (element) => window.getComputedStyle(element).boxShadow,
    ),
  ).not.toBe('none');
  const expandedIconInset = await field.evaluate((element) => {
    const fieldRect = element.getBoundingClientRect();
    const iconRect = element
      .querySelector('.kui-search-field__leading svg')!
      .getBoundingClientRect();
    return iconRect.left + iconRect.width / 2 - fieldRect.left;
  });
  expect(
    Math.abs(expandedIconInset - collapsedIconGeometry.inset),
  ).toBeLessThan(0.5);
  const trailingCenterBeforeInput = await field
    .locator('.kui-search-field__trailing')
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
  await editor.pressSequentially('priority');
  await expect(
    toolbar.getByRole('button', { name: 'Clear Search' }),
  ).toBeVisible();
  const trailingCenterAfterInput = await field
    .locator('.kui-search-field__trailing')
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
  expect(
    Math.abs(trailingCenterAfterInput - trailingCenterBeforeInput),
  ).toBeLessThan(0.5);
  await editor.press('Enter');
  await expect(page.locator('.catalog-log')).toHaveText('Find submitted');
  await expect(editor.locator('br, div')).toHaveCount(0);
  await outsideControl.focus();
  await expect(editor).toBeVisible();
  await expect(trigger).toBeHidden();
  if (browserName === 'chromium')
    await toolbar.screenshot({ path: 'test-results/toolbar-find-wide.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(editor).toBeVisible();
  await expect(toolbar.locator('.kui-toolbar__leading')).toBeHidden();
  await expect(toolbar.locator('.kui-toolbar__trailing')).toBeHidden();
  // Focus is outside the field (on outsideControl), so clearing it collapses
  // the emptied field instead of re-expanding it.
  await toolbar.getByRole('button', { name: 'Clear Search' }).click();
  await expect(editor).toBeHidden();
  await expect(trigger).toBeVisible();
  await expect
    .poll(async () => (await group.boundingBox())!.width)
    .toBeLessThanOrEqual(50);
  if (browserName === 'chromium')
    await toolbar.screenshot({
      path: 'test-results/toolbar-find-narrow-collapsed.png',
    });

  await trigger.click();
  await expect(editor).toBeVisible();
  await expect(editor).toBeFocused();
  await expect(toolbar.locator('.kui-toolbar__leading')).toBeHidden();
  await expect(toolbar.locator('.kui-toolbar__trailing')).toBeHidden();
  await expect
    .poll(async () => {
      const center = (await toolbar
        .locator('.kui-toolbar__center')
        .boundingBox())!;
      const searchGroup = (await group.boundingBox())!;
      const searchField = (await field.boundingBox())!;
      return Math.max(
        Math.abs(searchGroup.width - center.width),
        Math.abs(searchGroup.width - searchField.width),
      );
    })
    .toBeLessThanOrEqual(6);
  if (browserName === 'chromium')
    await toolbar.screenshot({
      path: 'test-results/toolbar-find-narrow-open.png',
    });
});

test('aligns Known Date captions and bordered text-field hints with their values', async ({
  page,
}) => {
  for (const [route, selector] of [
    ['wa-input', 'wa-input'],
    ['wa-known-date', 'wa-known-date'],
    ['wa-number-input', 'wa-number-input'],
    ['wa-select', 'wa-select'],
    ['wa-textarea', 'wa-textarea'],
  ] as const) {
    await page.goto(`/?component=${route}`);
    const control = page.locator(selector).first();
    await expect
      .poll(() => control.evaluate((element) => Boolean(element.shadowRoot)))
      .toBe(true);
    const hintPadding = await control.evaluate((element) => {
      const hint = element.shadowRoot!.querySelector(
        '[part~="hint"]',
      ) as HTMLElement;
      const style = window.getComputedStyle(hint);
      return [style.paddingInlineStart, style.paddingInlineEnd];
    });
    expect(hintPadding).toEqual(['9px', '9px']);
  }

  await page.goto('/?component=wa-known-date');
  const fieldLabelPadding = await page
    .locator('wa-known-date')
    .evaluate((element) =>
      [
        ...element.shadowRoot!.querySelectorAll<HTMLElement>(
          '[part~="field-label"]',
        ),
      ].map((label) => {
        const style = window.getComputedStyle(label);
        return [style.paddingInlineStart, style.paddingInlineEnd];
      }),
    );
  expect(fieldLabelPadding).toEqual([
    ['9px', '9px'],
    ['9px', '9px'],
    ['9px', '9px'],
  ]);
});

test('puts Web Awesome checkbox and radio groups on the Kerf toggle control column', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?component=checkbox');
    const kerfBox = await page
      .locator('[data-demo="checkbox"] .kui-checkbox__box')
      .first()
      .evaluate((element) => element.getBoundingClientRect().x);

    for (const [route, control] of [
      ['wa-checkbox-group', 'wa-checkbox'],
      ['wa-radio-group', 'wa-radio'],
    ] as const) {
      await page.goto(`/?component=${route}`);
      const host = page.locator(route);
      await expect
        .poll(() =>
          host.evaluate(
            (element, control) =>
              Boolean(
                element.shadowRoot?.querySelector(
                  '[part~="form-control-input"]',
                ) &&
                element
                  .querySelector(control)
                  ?.shadowRoot?.querySelector('[part~="control"]'),
              ),
            control,
          ),
        )
        .toBe(true);
      const geometry = await host.evaluate((element, control) => {
        const part = (name: string) =>
          window.getComputedStyle(
            element.shadowRoot!.querySelector(`[part~="${name}"]`)!,
          );
        const [first, second, third] = [
          ...element.querySelectorAll(control),
        ].map((option) =>
          option
            .shadowRoot!.querySelector('[part~="control"]')!
            .getBoundingClientRect(),
        );
        return {
          host: element.getBoundingClientRect().x,
          control: first!.x,
          pitches: [second!.y - first!.y, third!.y - second!.y],
          inputMargin: part('form-control-input').marginInlineStart,
          labelPadding: part('form-control-label').paddingInlineStart,
          hintPadding: part('hint').paddingInlineStart,
        };
      }, control);
      // The box or circle sits on the host's inline-start edge, exactly where
      // a Kerf Checkbox draws its box in the same catalog column; the group
      // label and hint keep the 9px text column.
      expect(geometry.inputMargin).toBe('0px');
      expect(geometry.control).toBeCloseTo(geometry.host, 0);
      expect(geometry.control).toBeCloseTo(kerfBox, 0);
      expect(geometry.labelPadding).toBe('9px');
      expect(geometry.hintPadding).toBe('9px');
      // Stacked options share Kerf's 28px pitch: the checkbox group's 8px
      // gap, and radios at 0.25em block margins instead of Web Awesome's
      // 0.375em, so a radio column matches RadioGroup and a Checkbox List.
      expect(geometry.pitches[0]).toBeCloseTo(28, 0);
      expect(geometry.pitches[1]).toBeCloseTo(28, 0);
    }
  }
});

// The x of the first visible character of `root`'s text, through shadow
// roots and slots, so the assertion follows the glyphs a person aligns.
const textX = (root: Element) => {
  const walk = (node: Node): number | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      const index = text.search(/\S/);
      if (index >= 0) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const rect = range.getBoundingClientRect();
        if (rect.width > 0) return rect.x;
      }
    }
    const children: Node[] =
      node instanceof HTMLSlotElement
        ? node.assignedNodes({ flatten: true })
        : [
            ...((node as Element).shadowRoot?.childNodes ?? []),
            ...node.childNodes,
          ];
    for (const child of children) {
      const x = walk(child);
      if (x !== null) return x;
    }
    return null;
  };
  return walk(root);
};
test('puts every Kerf field demo on one border and text column', async ({
  page,
}) => {
  test.setTimeout(120_000);
  // [route, bordered or control part, label part] inside the route's demo.
  // A Slider and ColorSwatches have no border, so only their label is
  // checked (ColorPicker and FilePicker are panels and stay flush); a Switch's and a
  // Checkbox's label follows their control, so only the control is.
  const fields = [
    ['text-field', '.kui-text-field__box', '.kui-text-field__label'],
    ['select', '.kui-select__trigger', '.kui-select__label'],
    ['combobox', '.kui-combobox__control', '.kui-combobox__label'],
    ['color-field', '.kui-color-field__trigger', '.kui-color-field__label'],
    ['tag-field', '.kui-search-field__field', '.kui-search-field__field-label'],
    ['slider', null, '.kui-slider__label'],
    ['switch', '.kui-switch__track', null],
    ['checkbox', '.kui-checkbox__box', null],
    ['radio-group', '.kui-radio-group__circle', '.kui-radio-group__label'],
    ['checkbox-group', '.kui-checkbox__box', '.kui-checkbox-group__label'],
    ['color-swatches', null, '.kui-color-swatches__label'],
    // Field compositions and width-sized content specimens join the column:
    // a Grid's and a saved-view form's fields, a ProgressBar's label, and a
    // group-title Text in a compact frame.
    ['grid', '.kui-text-field__box', '.kui-text-field__label'],
    ['search-field', '.kui-text-field__box', '.kui-text-field__label'],
    ['progress-bar', null, '.kui-progress-bar__label'],
    ['text', null, '[data-demo-copy="medium-heading"]'],
  ] as const;
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    let column: { border: number; label: number } | undefined;
    for (const [route, borderSelector, labelSelector] of fields) {
      await page.goto(`/?component=${route}`);
      const demo = page.locator(`[data-demo="${route}"]`);
      await expect(demo).toBeVisible();
      const geometry = await demo.evaluate(
        (element, [borderSelector, labelSelector, source]) => {
          const x = new Function(`return ${source}`)() as (
            root: Element,
          ) => number | null;
          return {
            border: borderSelector
              ? element.querySelector(borderSelector)!.getBoundingClientRect().x
              : null,
            label: labelSelector
              ? x(element.querySelector(labelSelector)!)
              : null,
            // How far any specimen — a frame or a bare full-width field —
            // runs past its example's end edge. Page-fixed and top-layer
            // surfaces are not laid out in the example.
            overrun: Math.max(
              0,
              ...[
                ...element.querySelectorAll(
                  '[data-catalog-example] > :not([data-catalog-example-label], [data-catalog-example-note])',
                ),
              ]
                .filter(
                  (specimen) =>
                    !specimen.matches(':popover-open, :modal') &&
                    window.getComputedStyle(specimen).position !== 'fixed' &&
                    specimen.getBoundingClientRect().width > 0,
                )
                .map(
                  (specimen) =>
                    specimen.getBoundingClientRect().right -
                    specimen.parentElement!.getBoundingClientRect().right,
                ),
            ),
          };
        },
        [borderSelector, labelSelector, textX.toString()] as const,
      );
      // TextField sets the column: its box border and 9px label text.
      column ??= { border: geometry.border!, label: geometry.label! };
      // The aligned offset comes out of every specimen's width: a frame's,
      // and a full-width field's (the Disabled SearchField, a fill Select).
      expect(geometry.overrun, `${route} overrun at ${width}`).toBeLessThan(
        0.5,
      );
      if (geometry.border !== null) {
        expect(geometry.border, `${route} border at ${width}`).toBeCloseTo(
          column.border,
          0,
        );
      }
      if (geometry.label !== null) {
        expect(geometry.label, `${route} label at ${width}`).toBeCloseTo(
          column.label,
          0,
        );
      }
    }
  }
});

test('puts Web Awesome fields on the Kerf field border and text columns', async ({
  page,
}) => {
  test.setTimeout(120_000);

  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?component=text-field');
    const kerfField = await page
      .locator(
        '[data-demo="text-field"] .kui-text-field:has(.kui-text-field__hint)',
      )
      .first()
      .evaluate((element, source) => {
        const x = new Function(`return ${source}`)() as (
          root: Element,
        ) => number | null;
        const box = element
          .querySelector('.kui-text-field__box')!
          .getBoundingClientRect();
        return {
          border: box.x,
          height: box.height,
          label: x(element.querySelector('.kui-text-field__label')!),
          hint: x(element.querySelector('.kui-text-field__hint')!),
        };
      }, textX.toString());
    await page.goto('/?component=switch');
    const kerfSwitch = await page
      .locator('[data-demo="switch"] .kui-switch')
      .first()
      .evaluate((element, source) => {
        const x = new Function(`return ${source}`)() as (
          root: Element,
        ) => number | null;
        return {
          border: element
            .querySelector('.kui-switch__track')!
            .getBoundingClientRect().x,
          label: x(element.querySelector('.kui-switch__label')!),
        };
      }, textX.toString());

    // [route, host, bordered or control part, label part, has a hint]
    const specimens = [
      ['wa-input', 'wa-input', 'base', 'form-control-label', true],
      ['wa-select', 'wa-select', 'combobox', 'form-control-label', true],
      ['wa-option', 'wa-select', 'combobox', 'form-control-label', false],
      ['wa-textarea', 'wa-textarea', 'base', 'form-control-label', true],
      [
        'wa-number-input',
        'wa-number-input',
        'base',
        'form-control-label',
        true,
      ],
      ['wa-time-input', 'wa-time-input', 'base', 'form-control-label', false],
      ['wa-tag-input', 'wa-tag-input', 'tag-input', 'form-control-label', true],
      [
        'wa-known-date',
        'wa-known-date',
        'field-input',
        'form-control-label',
        true,
      ],
      ['wa-otp-input', 'wa-otp-input', 'segment', 'label', true],
      [
        'wa-color-picker',
        'wa-color-picker',
        'trigger',
        'form-control-label',
        false,
      ],
      ['wa-switch', 'wa-switch', 'control', 'base', false],
    ] as const;
    const singleLineFields = new Set<string>([
      'wa-input',
      'wa-number-input',
      'wa-time-input',
      'wa-tag-input',
    ]);
    for (const [route, tag, borderPart, labelPart, hasHint] of specimens) {
      await page.goto(`/?component=${route}`);
      const host = page.locator(tag).first();
      await expect
        .poll(() =>
          host.evaluate(
            (element, part) =>
              (element.shadowRoot
                ?.querySelector(`[part~="${part}"]`)
                ?.getBoundingClientRect().width ?? 0) > 0,
            borderPart,
          ),
        )
        .toBe(true);
      const geometry = await host.evaluate(
        (element, [borderPart, labelPart, source]) => {
          const x = new Function(`return ${source}`)() as (
            root: Element,
          ) => number | null;
          const part = (name: string) =>
            element.shadowRoot!.querySelector(`[part~="${name}"]`);
          const hint = part('hint');
          const box = part(borderPart)!.getBoundingClientRect();
          return {
            border: box.x,
            height: box.height,
            label: x(part(labelPart)!),
            hint: hint ? x(hint) : null,
          };
        },
        [borderPart, labelPart, textX.toString()] as const,
      );
      // A switch's track and label text land on the Kerf Switch's; every
      // other field's border (or the Color Picker's swatch) lands on a Kerf
      // TextField's, with its label and hint on the same 9px text column.
      const kerf = tag === 'wa-switch' ? kerfSwitch : kerfField;
      expect(geometry.border, `${route} border at ${width}`).toBeCloseTo(
        kerf.border,
        0,
      );
      expect(geometry.label, `${route} label at ${width}`).toBeCloseTo(
        kerf.label!,
        0,
      );
      // A single-line bordered field is as tall as a Kerf TextField's box.
      if (singleLineFields.has(route)) {
        expect(geometry.height, `${route} height at ${width}`).toBeCloseTo(
          kerfField.height,
          0,
        );
      }
      if (hasHint) {
        expect(geometry.hint, `${route} hint at ${width}`).toBeCloseTo(
          kerfField.hint!,
          0,
        );
      }
    }
  }
});

test('gives Known Date and Slider specimens a field width on the Kerf columns', async ({
  page,
}) => {
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?component=slider');
    const kerfSlider = await page
      .locator('[data-demo="slider"] .kui-slider')
      .first()
      .evaluate((element, source) => {
        const x = new Function(`return ${source}`)() as (
          root: Element,
        ) => number | null;
        const input = element
          .querySelector('.kui-slider__input')!
          .getBoundingClientRect();
        return {
          width: element.getBoundingClientRect().width,
          track: input.x,
          label: x(element.querySelector('.kui-slider__label')!),
        };
      }, textX.toString());

    // Known Date sizes to its container, so its specimen gets a compact
    // field column: the three segments share one row and the hint one line.
    await page.goto('/?component=wa-known-date');
    const knownDate = page.locator('wa-known-date');
    await expect
      .poll(() =>
        knownDate.evaluate(
          (element) =>
            element.shadowRoot?.querySelectorAll('[part~="field-input"]')
              .length ?? 0,
        ),
      )
      .toBe(3);
    const date = await knownDate.evaluate((element) => {
      const host = element.getBoundingClientRect();
      const example = element.closest('[data-catalog-example]')!;
      const fields = [
        ...element.shadowRoot!.querySelectorAll('[part~="field-input"]'),
      ].map((field) => field.getBoundingClientRect());
      const hint = element
        .shadowRoot!.querySelector('[part~="hint"]')!
        .getBoundingClientRect();
      return {
        width: host.width,
        overrun: host.right - example.getBoundingClientRect().right,
        tops: fields.map((field) => Math.round(field.top)),
        hintHeight: hint.height,
        lineHeight: parseFloat(
          window.getComputedStyle(
            element.shadowRoot!.querySelector('[part~="hint"]')!,
          ).lineHeight,
        ),
      };
    });
    expect(date.width, `known date width at ${width}`).toBeGreaterThan(300);
    expect(date.overrun).toBeLessThan(0.5);
    expect(new Set(date.tops).size, `segments on one row at ${width}`).toBe(1);
    expect(date.hintHeight).toBeLessThan(date.lineHeight * 1.5);

    // Slider gets the Kerf Slider demo's medium track, with its label and
    // track on the Kerf Slider's text column.
    await page.goto('/?component=wa-slider');
    const slider = page.locator('wa-slider');
    await expect
      .poll(() =>
        slider.evaluate(
          (element) =>
            (element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getBoundingClientRect().width ?? 0) > 0,
        ),
      )
      .toBe(true);
    const wa = await slider.evaluate((element, source) => {
      const x = new Function(`return ${source}`)() as (
        root: Element,
      ) => number | null;
      const part = (name: string) =>
        element.shadowRoot!.querySelector(`[part~="${name}"]`)!;
      return {
        width: element.getBoundingClientRect().width,
        track: part('track').getBoundingClientRect().x,
        label: x(part('label')),
      };
    }, textX.toString());
    expect(wa.width, `slider width at ${width}`).toBeCloseTo(
      kerfSlider.width,
      0,
    );
    expect(wa.label, `slider label at ${width}`).toBeCloseTo(
      kerfSlider.label!,
      0,
    );
    // Web Awesome insets its track 8px; Kerf's sits past a 1px border too.
    expect(Math.abs(wa.track - kerfSlider.track)).toBeLessThanOrEqual(1.5);
  }
});

test('gives container-sized Web Awesome specimens a width instead of collapsing', async ({
  page,
}) => {
  // Progress Bar, Skeleton, and Zoomable Frame size to their container, so
  // the shrink-to-fit specimen column once collapsed them to a 30px stub, a
  // 0px bar, and a 16px empty frame. Each gets its Kerf counterpart's tier.
  const hostWidths = (id: string) =>
    page
      .locator(`[data-demo="${id}"] ${id}`)
      .evaluateAll((hosts) =>
        hosts.map((host) => host.getBoundingClientRect().width),
      );
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?component=progress-bar');
    const kerfBar = await page
      .locator('[data-demo="progress-bar"] .kui-progress-bar')
      .first()
      .evaluate((element) => element.getBoundingClientRect().width);

    await page.goto('/?component=wa-progress-bar');
    await expect(page.locator('wa-progress-bar').first()).toBeVisible();
    for (const bar of await hostWidths('wa-progress-bar'))
      expect(bar, `progress bar width at ${width}`).toBeCloseTo(kerfBar, 0);

    await page.goto('/?component=wa-skeleton');
    await expect(page.locator('wa-skeleton').first()).toBeVisible();
    // The compact frame sits on the 8px field column, which comes out of
    // its width at a narrow stage.
    for (const line of await hostWidths('wa-skeleton'))
      expect(line, `skeleton width at ${width}`).toBeCloseTo(
        Math.min(440, width - 40),
        0,
      );

    await page.goto('/?component=wa-zoomable-frame');
    const frame = page.locator('wa-zoomable-frame');
    await expect(frame).toBeVisible();
    const box = await frame.evaluate((element) => {
      const host = element.getBoundingClientRect();
      const iframe = element
        .shadowRoot!.querySelector('[part~="iframe"]')!
        .getBoundingClientRect();
      const example = element
        .closest('[data-catalog-example]')!
        .getBoundingClientRect();
      return {
        width: host.width,
        iframe: iframe.width * iframe.height,
        overrun: host.right - example.right,
      };
    });
    expect(box.width, `zoomable frame width at ${width}`).toBeGreaterThan(300);
    expect(box.iframe).toBeGreaterThan(0);
    expect(box.overrun).toBeLessThan(0.5);
  }
});

test('gives Carousel specimens full slides in every engine', async ({
  page,
}) => {
  // A carousel's scroll container is a 100%-column grid under an aspect
  // ratio, so it has no definite intrinsic width: in the shrink-to-fit
  // specimen column Firefox once sized it to the first slide's text (a 103px
  // track, 34px tall) and clipped every slide. The medium width tier gives
  // all three engines the same full slides.
  for (const id of ['wa-carousel', 'wa-carousel-item'])
    for (const width of [1100, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/?component=${id}`);
      const carousel = page.locator(`[data-demo="${id}"] wa-carousel`);
      await expect(carousel).toBeVisible();
      const slide = carousel.locator('wa-carousel-item').first();
      await expect(slide).toContainText(
        id === 'wa-carousel' ? 'Foundation' : 'Focused carousel item',
      );
      const box = await carousel.evaluate((element) => {
        const scroller = element
          .shadowRoot!.querySelector('[part~="scroll-container"]')!
          .getBoundingClientRect();
        const item = element
          .querySelector('wa-carousel-item')!
          .getBoundingClientRect();
        const card = element.querySelector('wa-card')!.getBoundingClientRect();
        const example = element
          .closest('[data-catalog-example]')!
          .getBoundingClientRect();
        return {
          scrollerWidth: scroller.width,
          scrollerHeight: scroller.height,
          itemWidth: item.width,
          card: {
            left: card.left - scroller.left,
            right: scroller.right - card.right,
            top: card.top - scroller.top,
            bottom: scroller.bottom - card.bottom,
          },
          overrun: element.getBoundingClientRect().right - example.right,
        };
      });
      const at = `${id} at ${width}`;
      expect(box.scrollerWidth, `scroller width ${at}`).toBeGreaterThanOrEqual(
        200,
      );
      expect(
        box.scrollerWidth,
        `scroller at least the slide width ${at}`,
      ).toBeGreaterThanOrEqual(box.itemWidth - 0.5);
      // The slide's card, and so its text, sits wholly inside the scroller.
      for (const [side, inset] of Object.entries(box.card))
        expect(inset, `card ${side} inside the scroller ${at}`).toBeGreaterThan(
          -0.5,
        );
      expect(box.overrun, `overrun ${at}`).toBeLessThan(0.5);
    }
});

test('puts width-sized Web Awesome specimens on the Kerf field border column', async ({
  page,
}) => {
  test.setTimeout(120_000);
  // Each specimen's inline-start edge, relative to its example, and how far
  // its frame runs past the example's inline-end edge.
  const edges = (selector: string) =>
    page.locator(selector).evaluateAll((elements) =>
      elements.map((element) => {
        const example = element
          .closest('[data-catalog-example]')!
          .getBoundingClientRect();
        const frame = element.closest('[data-catalog-example-viewport]');
        return {
          x: element.getBoundingClientRect().x - example.x,
          overrun: frame
            ? frame.getBoundingClientRect().right - example.right
            : 0,
        };
      }),
    );
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?component=text-field');
    const column = await page
      .locator('[data-demo="text-field"] .kui-text-field__box')
      .first()
      .evaluate(
        (element) =>
          element.getBoundingClientRect().x -
          element.closest('[data-catalog-example]')!.getBoundingClientRect().x,
      );
    for (const [route, selector] of [
      ['wa-progress-bar', 'wa-progress-bar'],
      ['wa-skeleton', 'wa-skeleton'],
    ] as const) {
      await page.goto(`/?component=${route}`);
      await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
      const found = await edges(`[data-demo="${route}"] ${selector}`);
      expect(found.length, `${route} specimens`).toBeGreaterThan(0);
      for (const edge of found) {
        expect(edge.x, `${route} edge at ${width}`).toBeCloseTo(column, 0);
        expect(edge.overrun, `${route} overrun at ${width}`).toBeLessThan(0.5);
      }
    }
    // A framed specimen owns its geometry: its frame stays flush.
    await page.goto('/?component=wa-zoomable-frame');
    await expect(page.locator('wa-zoomable-frame')).toBeVisible();
    const [frame] = await edges(
      '[data-demo="wa-zoomable-frame"] [data-catalog-example-viewport]',
    );
    expect(frame!.x).toBeCloseTo(0, 0);
  }
});

test('aligns Web Awesome control and text specimens like their Kerf counterparts', async ({
  page,
}) => {
  test.setTimeout(180_000);
  // Each example's specimen edges relative to the example: the leftmost
  // painted control box (border or background), the leftmost visible text,
  // and the rightmost painted extent past the example's inline-end edge.
  const measure = (route: string) =>
    page
      .locator(`[data-demo="${route}"] [data-catalog-example]`)
      .evaluateAll((examples) =>
        examples.map((example) => {
          const bounds = example.getBoundingClientRect();
          let box = Infinity;
          let text = Infinity;
          let right = -Infinity;
          const visit = (node: Node): void => {
            if (node.nodeType === Node.TEXT_NODE) {
              if (!node.textContent?.trim()) return;
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const rect of range.getClientRects())
                if (rect.width > 0) {
                  text = Math.min(text, rect.x);
                  right = Math.max(right, rect.right);
                }
              return;
            }
            if (!(node instanceof Element)) return;
            if (
              node.matches(
                '[data-catalog-example-label], [data-catalog-example-note], style, script, template, :popover-open',
              )
            )
              return;
            const style = window.getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden')
              return;
            const rect = node.getBoundingClientRect();
            const painted =
              (parseFloat(style.borderInlineStartWidth) > 0 &&
                style.borderInlineStartStyle !== 'none') ||
              style.backgroundColor !== 'rgba(0, 0, 0, 0)';
            if (painted && rect.width > 0 && rect.height > 0) {
              box = Math.min(box, rect.x);
              right = Math.max(right, rect.right);
            }
            const children: Node[] = node.shadowRoot
              ? [...node.shadowRoot.childNodes]
              : node instanceof HTMLSlotElement
                ? node.assignedNodes({ flatten: true })
                : [...node.childNodes];
            children.forEach(visit);
          };
          for (const child of example.children) visit(child);
          return {
            box: Number.isFinite(box) ? box - bounds.x : null,
            text: Number.isFinite(text) ? text - bounds.x : null,
            overrun: right - bounds.right,
          };
        }),
      );
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    // The Kerf Button demo's control box is the column the Web Awesome
    // controls join.
    await page.goto('/?component=button');
    const [kerfButton] = await measure('button');
    // Controls and control compositions sit on the 8px control column.
    for (const route of [
      'wa-button',
      'wa-button-group',
      'wa-dropdown',
      'wa-badge',
      'wa-avatar',
      'wa-toast-item',
      'wa-intersection-observer',
      'wa-mutation-observer',
      'wa-resize-observer',
    ]) {
      await page.goto(`/?component=${route}`);
      await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
      const [found] = await measure(route);
      expect(found!.box, `${route} box at ${width}`).toBeCloseTo(
        kerfButton!.box!,
        0,
      );
      expect(found!.overrun, `${route} overrun at ${width}`).toBeLessThan(0.5);
    }
    // A tab group draws no box; its tabs' text sits past the 8px column
    // rather than flush.
    for (const route of ['wa-tab', 'wa-tab-group', 'wa-tab-panel']) {
      await page.goto(`/?component=${route}`);
      await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
      const [found] = await measure(route);
      expect(found!.text, `${route} text at ${width}`).toBeGreaterThanOrEqual(
        7.5,
      );
      expect(found!.overrun).toBeLessThan(0.5);
    }
    // Bare text leads on the glyph column, as the Kerf flush Text demo does.
    for (const route of [
      'wa-copy-button',
      'wa-breadcrumb',
      'wa-breadcrumb-item',
      'wa-divider',
      'wa-markdown',
      'wa-relative-time',
      'wa-pagination',
    ]) {
      await page.goto(`/?component=${route}`);
      await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
      const [found] = await measure(route);
      expect(found!.text, `${route} text at ${width}`).toBeCloseTo(16, 0);
      expect(found!.overrun, `${route} overrun at ${width}`).toBeLessThan(0.5);
    }
    // The embedded CornerStatus stack joins the standalone banners' column.
    await page.goto('/?component=corner-status');
    const [, embedded] = await measure('corner-status');
    expect(embedded!.box, `embedded corner status at ${width}`).toBeCloseTo(
      8,
      0,
    );
  }
});

// The rightmost painted extent of each example's specimens past the example's
// inline-end edge, clipped by every overflow-clipping box on the way down: a
// carousel's off-screen slides sit inside its scroll container, and a
// visually-hidden instruction is clipped to a 1px box, so neither is a
// visible overrun.
async function visibleSpecimenOverruns(page: Page, route: string) {
  return page
    .locator(`[data-demo="${route}"] [data-catalog-example]`)
    .evaluateAll((examples) =>
      examples.map((example) => {
        const bounds = example.getBoundingClientRect();
        let right = -Infinity;
        const visit = (node: Node, clip: number): void => {
          if (node.nodeType === Node.TEXT_NODE) {
            if (!node.textContent?.trim()) return;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects())
              if (rect.width > 0)
                right = Math.max(right, Math.min(rect.right, clip));
            return;
          }
          if (!(node instanceof Element)) return;
          if (
            node.matches(
              '[data-catalog-example-label], [data-catalog-example-note], style, script, template, :popover-open, :modal',
            )
          )
            return;
          const style = window.getComputedStyle(node);
          if (
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            style.position === 'fixed'
          )
            return;
          const rect = node.getBoundingClientRect();
          const painted =
            (parseFloat(style.borderInlineEndWidth) > 0 &&
              style.borderInlineEndStyle !== 'none') ||
            style.backgroundColor !== 'rgba(0, 0, 0, 0)';
          if (painted && rect.width > 0 && rect.height > 0)
            right = Math.max(right, Math.min(rect.right, clip));
          const clipped =
            style.overflowX !== 'visible' || style.clip !== 'auto';
          const inner = clipped
            ? Math.min(clip, style.clip !== 'auto' ? rect.left : rect.right)
            : clip;
          const children: Node[] = node.shadowRoot
            ? [...node.shadowRoot.childNodes]
            : node instanceof HTMLSlotElement
              ? node.assignedNodes({ flatten: true })
              : [...node.childNodes];
          for (const child of children) visit(child, inner);
        };
        for (const child of example.children) visit(child, Infinity);
        return Number.isFinite(right) ? right - bounds.right : 0;
      }),
    );
}

// How far each OTP input's code cells run past what the viewer can see: past
// the inline-end edge of the shadow root's scrolling segments box (which
// clips a cell silently, so visibleSpecimenOverruns cannot see it) or past
// the example's inline-end edge. A whole, visible cell measures <= 0.
async function otpCellOverruns(page: Page, route: string) {
  return page
    .locator(`[data-demo="${route}"] [data-catalog-example] wa-otp-input`)
    .evaluateAll((inputs) =>
      inputs.map((input) => {
        const segments = input.shadowRoot!.querySelector('[part~="segments"]')!;
        const box = segments.getBoundingClientRect();
        const style = window.getComputedStyle(segments);
        const clip =
          box.left + parseFloat(style.borderLeftWidth) + segments.clientWidth;
        const example = input
          .closest('[data-catalog-example]')!
          .getBoundingClientRect().right;
        const cells = [...input.shadowRoot!.querySelectorAll('.segment')];
        return {
          cells: cells.length,
          overrun: Math.max(
            segments.scrollWidth - segments.clientWidth,
            ...cells.map((cell) => {
              const right = cell.getBoundingClientRect().right;
              return Math.max(right - clip, right - example);
            }),
          ),
        };
      }),
    );
}

test('keeps Web Awesome media and segmented-field specimens inside their example', async ({
  page,
}) => {
  test.setTimeout(120_000);
  for (const width of [1100, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of ['wa-time-input', 'wa-carousel', 'wa-carousel-item']) {
      await page.goto(`/?component=${route}`);
      await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
      for (const overrun of await visibleSpecimenOverruns(page, route))
        expect(overrun, `${route} overrun at ${width}`).toBeLessThan(0.5);
    }
  }
});

test('wraps long example labels and keeps specimens inside their example at phone widths', async ({
  page,
}) => {
  test.setTimeout(180_000);
  // Routes whose long labels or wide specimens once ran past a 320px stage.
  const routes = [
    'chip',
    'layout',
    'pane',
    'backdrop-image',
    'toolbar',
    'list-inset-control',
    'content-item',
    'tab-bar',
    'select',
    'feedback',
    'list-header',
    'wa-otp-input',
    'row',
    'grid',
  ];
  for (const width of [1100, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of routes) {
      await page.goto(`/?component=${route}`);
      await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
      // Every label header stays inside its example and shows its whole
      // label: it wraps instead of truncating or running past the stage.
      const labels = await page
        .locator(`[data-demo="${route}"] [data-catalog-example-label]`)
        .evaluateAll((headers) =>
          headers.map((header) => {
            const text = header.querySelector<HTMLElement>(
              '.kui-list-header__title > .kui-text',
            )!;
            return {
              label: text.textContent,
              overrun:
                header.getBoundingClientRect().right -
                header
                  .closest('[data-catalog-example]')!
                  .getBoundingClientRect().right,
              hidden: text.scrollWidth - text.clientWidth,
            };
          }),
        );
      for (const { label, overrun, hidden } of labels) {
        expect(overrun, `${route} "${label}" at ${width}`).toBeLessThan(0.5);
        expect(hidden, `${route} "${label}" at ${width}`).toBeLessThan(1);
      }
      for (const overrun of await visibleSpecimenOverruns(page, route))
        expect(overrun, `${route} overrun at ${width}`).toBeLessThan(0.5);
    }
    // The OTP specimen's six cells render whole: none is clipped by the
    // shadow root's scrolling segments box or runs past the example.
    await page.goto('/?component=wa-otp-input');
    await expect(page.locator('[data-demo="wa-otp-input"]')).toBeVisible();
    const otps = await otpCellOverruns(page, 'wa-otp-input');
    expect(otps.length).toBeGreaterThan(0);
    for (const { cells, overrun } of otps) {
      expect(cells, `wa-otp-input cells at ${width}`).toBe(6);
      expect(overrun, `wa-otp-input cell overrun at ${width}`).toBeLessThan(
        0.5,
      );
    }
  }
});

test('styles and aligns OTP label and hint like a bordered text field', async ({
  page,
}) => {
  await page.goto('/?component=wa-otp-input');
  const otp = page.locator('wa-otp-input');
  await expect(otp).toBeVisible();
  const textStyles = await otp.evaluate((element) => {
    const style = (part: string) => {
      const target = element.shadowRoot!.querySelector(
        `[part~="${part}"]`,
      ) as HTMLElement;
      const computed = window.getComputedStyle(target);
      return {
        padding: [computed.paddingInlineStart, computed.paddingInlineEnd],
        transform: computed.textTransform,
        size: computed.fontSize,
        weight: computed.fontWeight,
      };
    };
    return { label: style('label'), hint: style('hint') };
  });
  expect(textStyles.label).toEqual({
    padding: ['9px', '9px'],
    transform: 'uppercase',
    size: '12px',
    weight: '650',
  });
  expect(textStyles.hint.padding).toEqual(['9px', '9px']);
});

test('insets the complete Slider region with a scalable, overridable logical margin', async ({
  page,
}) => {
  await page.goto('/?component=wa-slider');
  const slider = page.locator('wa-slider');
  await expect(slider).toBeVisible();
  const margins = () =>
    slider.evaluate((element) => {
      const region = element.shadowRoot!.querySelector(
        '[part~="slider"]',
      ) as HTMLElement;
      const style = window.getComputedStyle(region);
      return [style.marginInlineStart, style.marginInlineEnd];
    });
  await expect.poll(margins).toEqual(['8px', '8px']);

  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  await expect.poll(margins).toEqual(['16px', '16px']);

  await slider.evaluate((element) => {
    element.style.setProperty('--kui-layout-inline-margin', '12px');
  });
  await expect.poll(margins).toEqual(['12px', '12px']);
});

test('hides and restores the Dialog header actions through the public host class', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await page.goto('/?component=wa-dialog');
  await page.getByRole('button', { name: 'Open Dialog' }).click();
  const dialog = page.locator('#catalog-wa-dialog');
  await expect(dialog).toHaveClass(/\bhide-actions\b/);

  const headerActionsDisplay = () =>
    dialog.evaluate(
      (element) =>
        window.getComputedStyle(
          element.shadowRoot!.querySelector<HTMLElement>(
            '[part~="header-actions"]',
          )!,
        ).display,
    );
  const dialogClip = () =>
    dialog.evaluate((element) => {
      const rect = element
        .shadowRoot!.querySelector<HTMLElement>('[part~="dialog"]')!
        .getBoundingClientRect();
      const inset = 16;
      return {
        x: Math.max(0, rect.left - inset),
        y: Math.max(0, rect.top - inset),
        width: Math.min(window.innerWidth, rect.width + inset * 2),
        height: Math.min(window.innerHeight, rect.height + inset * 2),
      };
    });
  await expect.poll(headerActionsDisplay).toBe('none');
  await page.screenshot({
    path: testInfo.outputPath('dialog-hide-actions-wide.png'),
    clip: await dialogClip(),
  });

  await dialog.evaluate((element) => element.classList.remove('hide-actions'));
  await expect.poll(headerActionsDisplay).not.toBe('none');
  await dialog.evaluate((element) => element.classList.add('hide-actions'));
  await expect.poll(headerActionsDisplay).toBe('none');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath('dialog-hide-actions-narrow.png'),
    clip: await dialogClip(),
  });
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).not.toHaveAttribute('open', '');
});

test('renders and operates representative focused Web Awesome specimens', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Screenshot review is captured once in Chromium.',
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [route, filename] of [
    ['wa-known-date', 'webawesome-form-wide.png'],
    ['wa-page', 'webawesome-layout-wide.png'],
    ['wa-carousel', 'webawesome-media-wide.png'],
    ['wa-popup', 'webawesome-helper-wide.png'],
  ] as const) {
    await page.goto(`/?component=${route}`);
    await expect(page.locator(`[data-demo="${route}"]`)).toBeVisible();
    await expect
      .poll(() =>
        page.locator(`[data-item-id="${route}"]`).evaluate((element) => {
          const rect = element.getBoundingClientRect();
          return rect.top >= -1 && rect.bottom <= window.innerHeight + 1;
        }),
      )
      .toBe(true);
    await page.screenshot({ path: `test-results/${filename}`, fullPage: true });
  }

  await page.goto('/?component=wa-dialog');
  await page.getByRole('button', { name: 'Open Dialog' }).click();
  await expect(page.locator('#catalog-wa-dialog')).toHaveAttribute('open', '');
  await expect
    .poll(() =>
      page.locator('#catalog-wa-dialog').evaluate((element) => {
        const padding = (part: string) => {
          const target = element.shadowRoot!.querySelector<HTMLElement>(
            `[part~="${part}"]`,
          )!;
          const style = window.getComputedStyle(target);
          return [
            style.paddingTop,
            style.paddingRight,
            style.paddingBottom,
            style.paddingLeft,
          ];
        };
        return { body: padding('body'), footer: padding('footer') };
      }),
    )
    .toEqual({
      body: ['8px', '8px', '8px', '8px'],
      footer: ['16px', '16px', '16px', '16px'],
    });
  await page.screenshot({
    path: 'test-results/webawesome-dialog-open-wide.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('#catalog-wa-dialog')).not.toHaveAttribute(
    'open',
    '',
  );

  await page.goto('/?component=wa-toast-item');
  const toastItem = page.locator('[data-demo="wa-toast-item"] wa-toast-item');
  await expect(toastItem).toBeVisible();
  expect((await toastItem.boundingBox())?.height).toBeGreaterThan(40);

  await page.goto('/?component=wa-animated-image');
  const animatedImage = page.locator(
    '[data-demo="wa-animated-image"] wa-animated-image',
  );
  await expect(animatedImage).toHaveAttribute(
    'src',
    /\/assets\/animated-image-demo-[^/]+\.gif$/,
  );
  await expect
    .poll(() =>
      animatedImage.evaluate(
        (element) =>
          element.shadowRoot?.querySelector<HTMLImageElement>('img.frozen')
            ?.naturalWidth ?? 0,
      ),
    )
    .toBeGreaterThan(0);
  expect((await animatedImage.boundingBox())?.height).toBeGreaterThan(200);

  await page.goto('/?component=wa-comparison');
  const comparisonHeights = await page
    .locator('[data-demo="wa-comparison"] wa-comparison > [slot]')
    .evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    );
  expect(comparisonHeights).toHaveLength(2);
  expect(comparisonHeights[0]).toBeGreaterThan(0);
  expect(Math.abs(comparisonHeights[0]! - comparisonHeights[1]!)).toBeLessThan(
    1,
  );

  await page.goto('/?component=wa-known-date');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.screenshot({
    path: 'test-results/webawesome-form-narrow.png',
    fullPage: true,
  });
});

test('distinguishes pill status badges from rounded-rectangle tags', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=wa-badge');
  const badges = page.locator('[data-demo="wa-badge"] wa-badge');
  const filledBadges = page.locator(
    '[data-demo="wa-badge"] wa-badge[appearance="filled"]',
  );
  const accentBadges = page.locator(
    '[data-demo="wa-badge"] wa-badge[appearance="accent"]',
  );
  const filledOutlinedBadges = page.locator(
    '[data-demo="wa-badge"] wa-badge[appearance="filled-outlined"]',
  );
  await expect(badges).toHaveCount(15);
  await expect(filledBadges).toHaveCount(5);
  await expect(accentBadges).toHaveCount(5);
  await expect(filledOutlinedBadges).toHaveCount(5);
  await expect(filledBadges.first()).toHaveAttribute('pill', '');
  await expect(filledBadges.first()).toHaveAttribute('appearance', 'filled');
  const minBadgeContrast = (
    appearance: 'accent' | 'filled' | 'filled-outlined',
  ) =>
    minPaintedTextContrast(
      page.locator(
        `[data-demo="wa-badge"] wa-badge[appearance="${appearance}"]`,
      ),
    );
  await expect
    .poll(
      () => minBadgeContrast('filled'),
      'light filled badge contrast (min across variants)',
    )
    .toBeGreaterThanOrEqual(4.5);
  await expect
    .poll(
      () => minBadgeContrast('accent'),
      'light accent badge contrast (min across variants)',
    )
    .toBeGreaterThanOrEqual(4.5);
  await expect
    .poll(
      () => minBadgeContrast('filled-outlined'),
      'light filled-outlined badge contrast (min across variants)',
    )
    .toBeGreaterThanOrEqual(4.5);
  await expect(filledOutlinedBadges.first()).not.toHaveCSS(
    'border-color',
    'rgba(0, 0, 0, 0)',
  );
  await filledBadges.first().evaluate((element) => {
    (element as HTMLElement).style.setProperty(
      '--kui-wa-badge-filled-background',
      '#eef6ff',
    );
    (element as HTMLElement).style.setProperty(
      '--kui-wa-badge-filled-foreground',
      '#003366',
    );
  });
  await expect(filledBadges.first()).toHaveCSS(
    'background-color',
    'rgb(238, 246, 255)',
  );
  await expect(filledBadges.first()).toHaveCSS('color', 'rgb(0, 51, 102)');
  await filledBadges.first().evaluate((element) => {
    (element as HTMLElement).style.removeProperty(
      '--kui-wa-badge-filled-background',
    );
    (element as HTMLElement).style.removeProperty(
      '--kui-wa-badge-filled-foreground',
    );
  });
  const badgeRadius = await filledBadges
    .first()
    .evaluate((element) => window.getComputedStyle(element).borderRadius);
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/webawesome-badge-wide.png',
      fullPage: true,
    });
    await page.locator('[data-action="toggle-theme"]').click();
    await expect
      .poll(
        () => minBadgeContrast('filled'),
        'dark filled badge contrast (min across variants)',
      )
      .toBeGreaterThanOrEqual(4.5);
    await expect
      .poll(
        () => minBadgeContrast('accent'),
        'dark accent badge contrast (min across variants)',
      )
      .toBeGreaterThanOrEqual(4.5);
    await expect
      .poll(
        () => minBadgeContrast('filled-outlined'),
        'dark filled-outlined badge contrast (min across variants)',
      )
      .toBeGreaterThanOrEqual(4.5);
    await page.screenshot({
      path: 'test-results/webawesome-badge-dark-wide.png',
      fullPage: true,
    });
    await page.locator('[data-action="toggle-theme"]').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.locator('[data-demo="wa-badge"]').screenshot({
      path: 'test-results/webawesome-badge-narrow.png',
    });
  }

  await page.goto('/?component=wa-tag');
  const tags = page.locator('[data-demo="wa-tag"] wa-tag');
  await expect(tags).toHaveCount(4);
  await expect(tags.first()).not.toHaveAttribute('pill');
  expect(
    await tags
      .last()
      .evaluate((element) => element.hasAttribute('with-remove')),
  ).toBe(true);
  const tagRadius = await tags
    .first()
    .evaluate((element) => window.getComputedStyle(element).borderRadius);
  expect(parseFloat(badgeRadius)).toBeGreaterThan(parseFloat(tagRadius));

  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/webawesome-tag-wide.png',
      fullPage: true,
    });
});

test('labels the Markdown specimen as trusted static client content', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=wa-markdown');
  const demo = page.locator('[data-demo="wa-markdown"]');
  await expect(
    demo.getByText('Trusted static Markdown · client-rendered'),
  ).toBeVisible();
  await expect(
    demo.getByText('Do not pass unsanitized or untrusted Markdown'),
  ).toBeVisible();
  await expect(demo.locator('wa-markdown h2')).toHaveText('Release ready');

  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/webawesome-markdown-trusted-wide.png',
      fullPage: true,
    });
});

test('themes Tooltip and Popover as arrowless surfaces with public overrides', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=wa-tooltip');
  const tooltip = page.locator('[data-demo="wa-tooltip"] wa-tooltip');
  const tooltipTarget = page.locator('#catalog-tooltip-target');
  await Promise.all([
    tooltip.evaluate(
      (element) =>
        new Promise<void>((resolve) =>
          element.addEventListener('wa-after-show', () => resolve(), {
            once: true,
          }),
        ),
    ),
    tooltipTarget.hover(),
  ]);
  await expect(tooltip).toHaveAttribute('open', '');
  const tooltipArrow = await tooltip.evaluate((element) => {
    const popup = element.shadowRoot?.querySelector('wa-popup');
    const arrow =
      popup?.shadowRoot?.querySelector<HTMLElement>('[part~="arrow"]');
    const rect = arrow?.getBoundingClientRect();
    return {
      token: window
        .getComputedStyle(element)
        .getPropertyValue('--wa-tooltip-arrow-size')
        .trim(),
      width: rect?.width ?? -1,
      height: rect?.height ?? -1,
    };
  });
  expect(tooltipArrow.token).toBe('0px');
  expect(tooltipArrow.width).toBeLessThanOrEqual(2.1);
  expect(tooltipArrow.height).toBeLessThanOrEqual(2.1);
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/webawesome-tooltip-no-arrow-light-wide.png',
      fullPage: true,
    });
    await page.locator('[data-action="toggle-theme"]').click();
    await Promise.all([
      tooltip.evaluate(
        (element) =>
          new Promise<void>((resolve) =>
            element.addEventListener('wa-after-show', () => resolve(), {
              once: true,
            }),
          ),
      ),
      tooltipTarget.hover(),
    ]);
    await page.screenshot({
      path: 'test-results/webawesome-tooltip-no-arrow-dark-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#catalog-tooltip-target').hover();
    await page.screenshot({
      path: 'test-results/webawesome-tooltip-no-arrow-dark-narrow.png',
      fullPage: true,
    });
  }

  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=wa-popover');
  const popover = page.locator('[data-demo="wa-popover"] wa-popover');
  const popoverTarget = page.locator('#catalog-popover-target');
  await Promise.all([
    popover.evaluate(
      (element) =>
        new Promise<void>((resolve) =>
          element.addEventListener('wa-after-show', () => resolve(), {
            once: true,
          }),
        ),
    ),
    popoverTarget.click(),
  ]);
  await expect(popover).toHaveAttribute('open', '');
  const popoverArrow = await popover.evaluate((element) => {
    const popup = element.shadowRoot?.querySelector('wa-popup');
    const arrow =
      popup?.shadowRoot?.querySelector<HTMLElement>('[part~="arrow"]');
    const rect = arrow?.getBoundingClientRect();
    return {
      token: window
        .getComputedStyle(element)
        .getPropertyValue('--arrow-size')
        .trim(),
      width: rect?.width ?? -1,
      height: rect?.height ?? -1,
    };
  });
  expect(popoverArrow.token).toBe('0px');
  expect(popoverArrow.width).toBeLessThanOrEqual(2.1);
  expect(popoverArrow.height).toBeLessThanOrEqual(2.1);
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/webawesome-popover-no-arrow-light-wide.png',
      fullPage: true,
    });
    await page.locator('[data-action="toggle-theme"]').click();
    await Promise.all([
      popover.evaluate(
        (element) =>
          new Promise<void>((resolve) =>
            element.addEventListener('wa-after-show', () => resolve(), {
              once: true,
            }),
          ),
      ),
      popoverTarget.click(),
    ]);
    await page.screenshot({
      path: 'test-results/webawesome-popover-no-arrow-dark-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/webawesome-popover-no-arrow-dark-narrow.png',
      fullPage: true,
    });
  }
});

test('toast specimen creates a visible transient notification', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=wa-toast');
  await page.getByRole('button', { name: 'Show Toast' }).click();
  const createdToast = page.locator('#catalog-wa-toast wa-toast-item');
  await expect(createdToast).toContainText('The component catalog is ready.');
  await expect(createdToast).toBeVisible();
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/webawesome-toast-open-wide.png',
      fullPage: true,
    });
});

test('carousel theme uses compact arrows and seven-pixel visible page dots', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=wa-carousel');
  const geometry = await page
    .locator('[data-demo="wa-carousel"] wa-carousel')
    .evaluate((element) => {
      const navigation = element.shadowRoot?.querySelector<HTMLElement>(
        '[part~="navigation-button"]',
      );
      const dot = element.shadowRoot?.querySelector<HTMLElement>(
        '[part~="pagination-item"]',
      );
      const activeDot = element.shadowRoot?.querySelector<HTMLElement>(
        '[part~="pagination-item-active"]',
      );
      if (!navigation || !dot || !activeDot) return null;
      const navigationStyle = window.getComputedStyle(navigation);
      const dotStyle = window.getComputedStyle(dot);
      const activeDotStyle = window.getComputedStyle(activeDot);
      return {
        navigationWidth: navigationStyle.width,
        navigationHeight: navigationStyle.height,
        navigationFontSize: navigationStyle.fontSize,
        dotWidth: dotStyle.width,
        dotHeight: dotStyle.height,
        dotImage: dotStyle.backgroundImage,
        activeTransform: activeDotStyle.transform,
        token: window
          .getComputedStyle(element)
          .getPropertyValue('--kui-wa-carousel-dot-size')
          .trim(),
      };
    });
  expect(geometry).toMatchObject({
    navigationWidth: '28px',
    navigationHeight: '28px',
    navigationFontSize: '16px',
    dotWidth: '20px',
    dotHeight: '20px',
    activeTransform: 'none',
    token: '7px',
  });
  expect(geometry?.dotImage).toContain('radial-gradient');
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/webawesome-carousel-compact-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: 'test-results/webawesome-carousel-compact-narrow.png',
      fullPage: true,
    });
  }
});

test('content surfaces share an overridable outer margin and own their inner padding', async ({
  page,
  browserName,
}) => {
  const specimens = [
    {
      route: 'wa-accordion',
      host: 'wa-accordion',
      inner: 'wa-accordion-item',
      part: 'content',
      inset: '16px',
      overriddenInset: '16px',
    },
    {
      route: 'wa-card',
      host: 'wa-card',
      inner: 'wa-card',
      part: 'header',
      inset: '8px',
      overriddenInset: '12px',
    },
    {
      route: 'wa-details',
      host: 'wa-details',
      inner: 'wa-details',
      part: 'content',
      inset: '8px',
      overriddenInset: '12px',
    },
    {
      route: 'wa-callout',
      host: 'wa-callout',
      inner: 'wa-callout',
      part: null,
      inset: '8px',
      overriddenInset: '12px',
    },
    {
      route: 'wa-include',
      host: 'wa-include',
      inner: 'wa-include',
      part: null,
      inset: '8px',
      overriddenInset: '12px',
    },
  ] as const;

  for (const specimen of specimens) {
    await test.step(`${specimen.route}: default/overridden insets and narrow containment`, async () => {
      await page.setViewportSize({ width: 1100, height: 820 });
      await page.goto(`/?component=${specimen.route}`);
      const host = page.locator(specimen.host).first();
      await expect(host).toBeVisible();
      await expect
        .poll(() =>
          host.evaluate(
            (element) => window.getComputedStyle(element).marginInlineStart,
          ),
        )
        .toBe('8px');
      await expect
        .poll(() =>
          host.evaluate(
            (element) => window.getComputedStyle(element).marginInlineEnd,
          ),
        )
        .toBe('8px');

      const inset = await page
        .locator(specimen.inner)
        .first()
        .evaluate((element, part) => {
          const target = part
            ? (element.shadowRoot!.querySelector(
                `[part~="${part}"]`,
              ) as HTMLElement)
            : element;
          return window.getComputedStyle(target).paddingInlineStart;
        }, specimen.part);
      expect(inset).toBe(specimen.inset);

      await page.locator('[data-catalog-example]').evaluate((element) => {
        const specimen = element as HTMLElement;
        specimen.style.setProperty('--kui-wa-surface-margin', '12px');
        specimen.style.setProperty('--kui-wa-surface-inset', '12px');
      });
      await expect
        .poll(() =>
          host.evaluate(
            (element) => window.getComputedStyle(element).marginInlineStart,
          ),
        )
        .toBe('12px');
      const overriddenInset = await page
        .locator(specimen.inner)
        .first()
        .evaluate((element, part) => {
          const target = part
            ? (element.shadowRoot!.querySelector(
                `[part~="${part}"]`,
              ) as HTMLElement)
            : element;
          return window.getComputedStyle(target).paddingInlineStart;
        }, specimen.part);
      expect(overriddenInset).toBe(specimen.overriddenInset);

      await page.setViewportSize({ width: 390, height: 844 });
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(1);
    });
  }

  await page.goto('/?component=wa-accordion');
  if (browserName === 'chromium') {
    await page.setViewportSize({ width: 1100, height: 820 });
    await page.screenshot({
      path: 'test-results/webawesome-surface-insets-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/webawesome-surface-insets-narrow.png',
      fullPage: true,
    });
  }
});

test('disclosure appearances use aligned plain content and roomier framed headers', async ({
  page,
  browserName,
}) => {
  const specimens = [
    {
      route: 'wa-details',
      host: 'wa-details',
      triggerPart: 'header',
    },
    {
      route: 'wa-accordion',
      host: 'wa-accordion',
      triggerPart: 'button',
    },
  ] as const;

  for (const specimen of specimens) {
    await page.setViewportSize({ width: 1100, height: 820 });
    await page.goto(`/?component=${specimen.route}`);

    for (const appearance of ['plain', 'outlined', 'sunken'] as const) {
      const host = page.locator(`${specimen.host}[appearance="${appearance}"]`);
      const disclosure =
        specimen.route === 'wa-details'
          ? host
          : host.locator('wa-accordion-item').first();
      await expect(disclosure).toBeVisible();
      const padding = await disclosure.evaluate(
        (element, parts) => {
          const root = element.shadowRoot!;
          const trigger = root.querySelector<HTMLElement>(
            `[part~="${parts.trigger}"]`,
          )!;
          const content = root.querySelector<HTMLElement>('[part~="content"]')!;
          return {
            trigger: window.getComputedStyle(trigger).paddingInlineStart,
            content: window.getComputedStyle(content).paddingInlineStart,
          };
        },
        { trigger: specimen.triggerPart },
      );

      const expectedPadding =
        specimen.route === 'wa-details'
          ? appearance === 'plain'
            ? { trigger: '8px', content: '0px' }
            : { trigger: '16px', content: '8px' }
          : appearance === 'plain'
            ? { trigger: '8px', content: '8px' }
            : { trigger: '16px', content: '16px' };
      expect(padding).toEqual(expectedPadding);
    }

    if (browserName === 'chromium') {
      await page.screenshot({
        path: `test-results/webawesome-${specimen.route}-disclosure-spacing-wide.png`,
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: `test-results/webawesome-${specimen.route}-disclosure-spacing-narrow.png`,
        fullPage: true,
      });
    }
  }
});

test('sunken Accordion, Card, and Details use the lowered rounded surface', async ({
  page,
  browserName,
}) => {
  const specimens = [
    { route: 'wa-accordion', selector: 'wa-accordion', part: null },
    { route: 'wa-card', selector: 'wa-card', part: null },
    { route: 'wa-details', selector: 'wa-details', part: 'details' },
  ] as const;

  for (const specimen of specimens) {
    await page.setViewportSize({ width: 1100, height: 820 });
    await page.goto(`/?component=${specimen.route}`);
    const host = page.locator(`${specimen.selector}[appearance="sunken"]`);
    await expect(host).toBeVisible();
    const appearance = await host.evaluate((element, part) => {
      const target = part
        ? (element.shadowRoot!.querySelector(
            `[part~="${part}"]`,
          ) as HTMLElement)
        : element;
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'var(--wa-color-surface-lowered)';
      document.body.append(probe);
      const loweredBackground = window.getComputedStyle(probe).backgroundColor;
      probe.remove();
      const style = window.getComputedStyle(target);
      return {
        background: style.backgroundColor,
        loweredBackground,
        radius: parseFloat(style.borderStartStartRadius),
        shadow: style.boxShadow,
      };
    }, specimen.part);
    expect(appearance.background).toBe(appearance.loweredBackground);
    expect(appearance.radius).toBeGreaterThan(0);
    expect(appearance.shadow).toBe('none');

    if (browserName === 'chromium') {
      await page.screenshot({
        path: `test-results/webawesome-${specimen.route}-sunken-wide.png`,
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await page.screenshot({
        path: `test-results/webawesome-${specimen.route}-sunken-narrow.png`,
        fullPage: true,
      });
    }
  }
});

test('disclosure and breadcrumb chevrons match the Kerf Select scale', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const specimens = [
    {
      route: 'wa-accordion',
      selector: 'wa-accordion-item',
      part: '[part~="icon"]',
      filename: 'webawesome-accordion-chevron-wide.png',
    },
    {
      route: 'wa-details',
      selector: 'wa-details',
      part: '[part~="icon"]',
      filename: 'webawesome-details-chevron-wide.png',
    },
    {
      route: 'wa-breadcrumb',
      selector: 'wa-breadcrumb-item',
      part: '[part~="separator"]',
      filename: 'webawesome-breadcrumb-chevron-wide.png',
    },
  ] as const;

  for (const specimen of specimens) {
    await page.goto(`/?component=${specimen.route}`);
    const geometry = await page
      .locator(`[data-demo="${specimen.route}"] ${specimen.selector}`)
      .first()
      .evaluate((element, part) => {
        const icon = element.shadowRoot?.querySelector<HTMLElement>(part);
        return icon
          ? {
              transform: window.getComputedStyle(icon).transform,
              token: window
                .getComputedStyle(element)
                .getPropertyValue('--kui-disclosure-icon-scale')
                .trim(),
            }
          : null;
      }, specimen.part);
    expect(Number(geometry?.token)).toBe(0.5);
    expect(geometry?.transform).toMatch(/^matrix\(0\.5, 0, 0, 0\.5,/);
    if (browserName === 'chromium')
      await page.screenshot({
        path: `test-results/${specimen.filename}`,
        fullPage: true,
      });
  }

  await page.goto('/?component=select');
  const selectTransforms = await page
    .locator('[data-demo="select"] [name="rendering-balance"]')
    .evaluateAll((elements) =>
      elements.map((element) => {
        const icon = element.querySelector<HTMLElement>('.kui-select__caret');
        return icon ? window.getComputedStyle(icon).transform : '';
      }),
    );
  expect(selectTransforms).toHaveLength(1);
  for (const transform of selectTransforms)
    expect(transform).toMatch(/^matrix\(0\.5, 0, 0, 0\.5,/);
});

test('preserves Select option icons across Kerf rerenders and replaces selected content by value', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=select');
  const demo = page.locator('[data-demo="select"]');
  const select = demo.locator('[name="rendering-balance"]');
  const trigger = select.locator('.kui-select__trigger');
  const optionIcons = select.locator('.kui-select__option .kui-select__icon');
  await expect(optionIcons).toHaveCount(3);
  await expect(
    select.locator(
      '.kui-select__custom-selected [data-lucide="sliders-horizontal"]',
    ),
  ).toBeVisible();
  const selectGeometry = await select.evaluate((element) => {
    const combobox = element
      .querySelector<HTMLElement>(':scope > .kui-select__trigger')
      ?.getBoundingClientRect();
    const arrow = element
      .querySelector<HTMLElement>('.kui-select__caret')
      ?.getBoundingClientRect();
    // The custom content itself (its wrapper's box includes its end padding).
    const selected = element
      .querySelector<HTMLElement>('.kui-select__custom-selected-content')
      ?.getBoundingClientRect();
    return combobox && arrow && selected
      ? {
          arrowTrailingInset: combobox.right - arrow.right,
          selectedToArrowGap: arrow.left - selected.right,
          selectedInside:
            selected.left >= combobox.left && selected.right <= arrow.left,
        }
      : null;
  });
  expect(selectGeometry?.arrowTrailingInset).toBeLessThan(16);
  expect(selectGeometry?.selectedToArrowGap).toBeGreaterThanOrEqual(8);
  expect(selectGeometry?.selectedInside).toBe(true);
  // Tag each icon node with a property (a re-render's morph owns the
  // attributes), so a replaced node shows up as a lost identity.
  await optionIcons.evaluateAll((icons) =>
    icons.forEach((icon, index) => {
      (icon as HTMLElement & { browserIdentity?: number }).browserIdentity =
        index;
    }),
  );
  const identities = () =>
    optionIcons.evaluateAll((icons) =>
      icons.map(
        (icon) =>
          (icon as HTMLElement & { browserIdentity?: number }).browserIdentity,
      ),
    );

  await page.locator('[data-action="toggle-theme"]').click();
  await expect(optionIcons).toHaveCount(3);
  await expect.poll(identities).toEqual([0, 1, 2]);
  await expect(
    select.locator('[data-value="quiet"] [data-lucide="bell"]'),
  ).toBeAttached();
  await expect(
    select.locator(
      '[data-value="balanced"] [data-lucide="sliders-horizontal"]',
    ),
  ).toBeAttached();
  await expect(
    select.locator('[data-value="explicit"] [data-lucide="wrench"]'),
  ).toBeAttached();

  await select.evaluate((element) => {
    const control = element as HTMLElement & { value: string };
    control.value = 'explicit';
    control.dispatchEvent(
      new Event('change', { bubbles: true, composed: true }),
    );
  });
  await expect(page.locator('[data-select-value]')).toHaveText('explicit');
  // The re-render replaces the custom selected content with the new choice's.
  await expect(
    select.locator(
      '.kui-select__custom-selected [data-lucide="sliders-horizontal"]',
    ),
  ).toHaveCount(0);
  await expect(
    select.locator('.kui-select__custom-selected [data-lucide="wrench"]'),
  ).toBeVisible();
  await expect.poll(identities).toEqual([0, 1, 2]);

  await activateWithKeyboard(page, trigger);
  await expect(select).toHaveAttribute('open', '');
  await expect(select.locator('[data-value="explicit"]')).toBeVisible();
  if (browserName === 'chromium') {
    await page.screenshot({ path: 'test-results/select-icon-slots-wide.png' });
    await page.keyboard.press('Escape');
    await expect(select).not.toHaveAttribute('open');
    await page.setViewportSize({ width: 390, height: 844 });
    await demo.scrollIntoViewIfNeeded();
    await activateWithKeyboard(page, trigger);
    await expect(select).toHaveAttribute('open', '');
    await expect(select.locator('[data-value="explicit"]')).toBeVisible();
    await page.screenshot({
      path: 'test-results/select-icon-slots-narrow.png',
    });
  }
});

test('keeps the current Select option text above WCAG AA contrast', async ({
  page,
}) => {
  // The current (aria-selected) option keeps its brand accent over the activated
  // brand fill, so the accent must clear 4.5:1 (brand-on-quiet #1e6ef4 was only
  // 3.77:1 there; the darker on-fill blue #1a5dcf clears it). Resolve colors
  // through a canvas so any serialization (rgb()/color(srgb …)) works.
  await page.goto('/?component=select');
  const select = page.locator(
    '[data-demo="select"] [name="rendering-balance"]',
  );
  const openDropdown = async () => {
    await activateWithKeyboard(page, select.locator('.kui-select__trigger'));
    await expect(select).toHaveAttribute('open', '');
  };
  // Opening focuses the chosen option, which takes the current-row fill.
  const currentOptionContrast = () =>
    select
      .locator('.kui-select__option[aria-selected="true"]')
      .first()
      .evaluate((option) => {
        const context = document.createElement('canvas').getContext('2d');
        const luminance = (color: string): number => {
          if (!context) return 0;
          context.canvas.width = 1;
          context.canvas.height = 1;
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          const channels = [
            ...context.getImageData(0, 0, 1, 1).data.slice(0, 3),
          ].map((channel) => {
            const value = channel / 255;
            return value <= 0.04045
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4;
          });
          return (
            0.2126 * (channels[0] ?? 0) +
            0.7152 * (channels[1] ?? 0) +
            0.0722 * (channels[2] ?? 0)
          );
        };
        const base = option.querySelector('.kui-select__option-label')!;
        let backgroundHost: (Element & { host?: Element }) | null =
          base as Element;
        let background = 'rgba(0, 0, 0, 0)';
        while (backgroundHost) {
          const candidate = window.getComputedStyle(
            backgroundHost as Element,
          ).backgroundColor;
          if (candidate && !/rgba\(0, 0, 0, 0\)|transparent/.test(candidate)) {
            background = candidate;
            break;
          }
          backgroundHost = (backgroundHost.parentElement ??
            (backgroundHost.getRootNode() as ShadowRoot | null)
              ?.host) as Element | null;
        }
        const foreground = luminance(
          window.getComputedStyle(base as Element).color,
        );
        const back = luminance(background);
        return (
          (Math.max(foreground, back) + 0.05) /
          (Math.min(foreground, back) + 0.05)
        );
      });
  await openDropdown();
  // Light is the fix target (the 3.77:1 failure). Dark keeps the already-compliant
  // #8acbff accent (brand-on-fill's dark value equals brand-on-quiet's), and the
  // theme toggle dismisses + re-renders the listbox, so this asserts light only.
  await expect
    .poll(currentOptionContrast, 'light current Select option contrast')
    .toBeGreaterThanOrEqual(4.5);
});

test('animation specimen exposes settings, transport, lifecycle, and reduced-motion behavior', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=wa-animation');
  const demo = page.locator('[data-animation-demo]');
  const animation = demo.locator('wa-animation');
  const output = demo.locator('[data-animation-output]');

  await demo.locator('[name="animation-preset"]').evaluate((element) => {
    (element as HTMLElement & { value: string }).value = 'shakeX';
    element.dispatchEvent(
      new Event('change', { bubbles: true, composed: true }),
    );
  });
  await demo.locator('[name="animation-duration"]').fill('1000');
  await demo.locator('[name="animation-rate"]').fill('1.5');
  await expect(animation).toHaveJSProperty('name', 'shakeX');
  await expect(animation).toHaveJSProperty('duration', 1000);
  await expect(animation).toHaveJSProperty('playbackRate', 1.5);

  await demo.getByRole('button', { name: 'Play' }).click();
  await expect(output).toContainText('Playing shakeX');
  await demo.getByRole('button', { name: 'Pause' }).click();
  await expect(output).toHaveText('Paused');
  await demo.getByRole('button', { name: 'Play' }).click();
  await demo.getByRole('button', { name: 'Finish' }).click();
  await expect(output).toHaveText('Finished');
  await demo.getByRole('button', { name: 'Play' }).click();
  await demo.getByRole('button', { name: 'Cancel' }).click();
  await expect(output).toHaveText('Canceled');

  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/webawesome-animation-settings-wide.png',
      fullPage: true,
    });

  await page.getByRole('button', { name: 'Reduce Motion' }).click();
  await page
    .locator('[data-animation-demo]')
    .getByRole('button', { name: 'Play' })
    .click();
  await expect(page.locator('[data-animation-output]')).toHaveText(
    'Playback suppressed by reduced-motion preference',
  );

  if (browserName === 'chromium') {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: 'test-results/webawesome-animation-settings-narrow.png',
      fullPage: true,
    });
  }
});

test('observer specimens expose visible, user-driven events', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=wa-intersection-observer');
  const intersection = page.locator('[data-observer-demo="intersection"]');
  await intersection.getByRole('button', { name: 'Reveal Target' }).click();
  await expect(intersection.locator('[data-observer-output]')).toContainText(
    'Target visible',
  );
  await expect(intersection.locator('[data-observer-target]')).toHaveClass(
    /is-intersecting/,
  );
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/webawesome-intersection-observer-wide.png',
      fullPage: true,
    });

  await page.goto('/?component=wa-mutation-observer');
  const mutation = page.locator('[data-observer-demo="mutation"]');
  await mutation.getByRole('button', { name: 'Mutate Target' }).click();
  await expect(mutation.locator('[data-observer-target]')).toHaveAttribute(
    'data-revision',
    '1',
  );
  await expect(mutation.locator('[data-observer-output]')).toContainText(
    /Observed [1-9]\d* mutation/,
  );
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/webawesome-mutation-observer-wide.png',
      fullPage: true,
    });

  await page.goto('/?component=wa-resize-observer');
  const resize = page.locator('[data-observer-demo="resize"]');
  const target = resize.locator('[data-observer-target]');
  const before = (await target.boundingBox())?.width ?? 0;
  await resize.getByRole('button', { name: 'Resize Target' }).click();
  await expect
    .poll(async () => (await target.boundingBox())?.width ?? 0)
    .toBeGreaterThan(before);
  await expect(resize.locator('[data-observer-output]')).toContainText(
    'Observed width',
  );
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/webawesome-resize-observer-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: 'test-results/webawesome-resize-observer-narrow.png',
      fullPage: true,
    });
  }
});

test('labels composition entries without repeating the kind in their names', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 820 });
  await page.goto('/?component=application-tabs');

  await expect(
    page.locator('.kui-list-item__status', { hasText: 'Composition' }),
  ).toHaveCount(8);
  await expect(
    page.locator('[data-item-id="document-baseline"] .kui-list-item__label'),
  ).toHaveText('Document Baseline');
  await expect(
    page.locator('[data-item-id="application-tabs"] .kui-list-item__status'),
  ).toHaveText('Composition');
  await expect(
    page.locator('[data-item-id="application-tabs"] .kui-list-item__label'),
  ).toHaveText('Application Tabs');
  await expect(
    page.locator('[data-item-id="headers"] .kui-list-item__label'),
  ).toHaveText('Headers');
  await expect(
    page.locator('[data-item-id="feedback"] .kui-list-item__label'),
  ).toHaveText('Feedback');
  await expect(
    page.locator('[data-item-id="toast"] .kui-list-item__label'),
  ).toHaveText('Toast');

  const sidebar = page.locator('#kui-catalog-left-rail');
  if (browserName === 'chromium') {
    await sidebar.screenshot({
      path: 'test-results/composition-tags-wide.png',
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(1);
    await page.screenshot({
      path: 'test-results/composition-tags-narrow.png',
      fullPage: true,
    });
  }
});

test('labels discouraged Web Awesome entries in the catalog sidebar', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 820 });
  await page.goto('/?component=wa-button-group');

  const secondary = page.locator('[data-catalog-secondary]');
  await expect(secondary).toBeVisible();
  const discouraged = secondary.locator('.kui-list-item__status', {
    hasText: 'Discouraged',
  });
  // Hidden by default: only the routed entry stays listed, so a direct
  // link still shows where it is.
  const showDiscouraged = page.getByRole('switch', {
    name: 'Show Discouraged',
  });
  await expect(showDiscouraged).not.toBeChecked();
  await expect(discouraged).toHaveCount(1);
  await expect(
    page.locator('[data-item-id="wa-button-group"] .kui-list-item__status'),
  ).toHaveText('Discouraged');
  await expect(page.locator('[data-item-id="wa-popup"]')).toHaveCount(0);
  await expect(page.locator('[data-item-id="wa-copy-button"]')).toHaveCount(1);

  await showDiscouraged.check();
  await expect(discouraged).toHaveCount(47);
  await expect(
    page.locator('[data-item-id="wa-popup"] .kui-list-item__status'),
  ).toHaveText('Discouraged');
  await expect(
    page.locator('[data-item-id="wa-copy-button"] .kui-list-item__status'),
  ).toHaveCount(0);

  const sidebar = page.locator('#kui-catalog-left-rail');
  await page
    .locator('[data-item-id="wa-button-group"]')
    .scrollIntoViewIfNeeded();
  if (browserName === 'chromium')
    await sidebar.screenshot({
      path: 'test-results/webawesome-discouraged-tags-wide.png',
    });

  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .locator('[data-item-id="wa-button-group"]')
    .scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
  if (browserName === 'chromium')
    await sidebar.screenshot({
      path: 'test-results/webawesome-discouraged-tags-narrow.png',
    });
});

// Keep route coverage in bounded batches: a single full-catalog traversal can
// approach the test deadline on Firefox CI before the control checks even run.
const catalogRouteBatchSize = 25;
for (let start = 0; start < catalog.length; start += catalogRouteBatchSize) {
  const entries = catalog.slice(start, start + catalogRouteBatchSize);
  test(`catalog routes production components ${start + 1}-${start + entries.length}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    for (const entry of entries) {
      await test.step(entry.id, async () => {
        await page.goto(`/?component=${entry.id}`);
        const stableRouteMarker =
          entry.kind === 'recipe' ? 'data-recipe' : 'data-demo';
        await expect(
          page.locator(`[${stableRouteMarker}="${entry.id}"]`),
        ).toBeVisible();
        if (entry.source === 'webawesome') {
          await expect(page.locator(entry.id).first()).toBeAttached();
          await expect(page.locator('[data-catalog-secondary]')).toBeVisible();
        }
      });
    }
  });
}

test('catalog supports its stateful controls', async ({
  page,
  browserName,
}) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await expect(
    page.locator(
      '#kui-catalog-left-rail [data-component="list-header"]:visible',
    ),
  ).toHaveCount(catalogSections.length + 1);
  await expect(
    page.locator('#kui-catalog-left-rail [data-component="list-item"]:visible'),
  ).toHaveCount(kerfCatalog.length);
  const ecosystemToggle = page.getByRole('button', {
    name: 'Web Awesome Integration',
    exact: true,
  });
  await expect(ecosystemToggle).toHaveAttribute('aria-expanded', 'false');
  await ecosystemToggle.click();
  await expect(ecosystemToggle).toHaveAttribute('aria-expanded', 'true');
  // Discouraged Web Awesome entries stay hidden until the switch shows them.
  await expect(
    page.locator('#kui-catalog-left-rail [data-component="list-item"]:visible'),
  ).toHaveCount(
    catalog.filter((entry) => !isDiscouragedWebAwesome(entry)).length,
  );
  await page.getByRole('switch', { name: 'Show Discouraged' }).check();
  await expect(
    page.locator('#kui-catalog-left-rail [data-component="list-item"]:visible'),
  ).toHaveCount(catalog.length);
  await page.getByRole('switch', { name: 'Show Discouraged' }).uncheck();
  // Every Web Awesome feedback element now has a Kerf replacement, so the
  // Feedback section empties and leaves while Discouraged entries are hidden.
  await expect(
    page.locator(
      '[data-catalog-secondary] [data-catalog-section] > [data-component="list-header"]',
    ),
  ).toHaveText([
    'Actions',
    'Forms',
    'Layout',
    'Navigation',
    'Media',
    'Helpers',
  ]);
  await ecosystemToggle.click();
  await expect(page.locator('[data-catalog-secondary]')).toBeHidden();
  await expect(page.locator('[data-demo="badge"]')).toBeVisible();
  await page.locator('#kui-catalog-left-rail [data-item-id="list"]').click();
  await expect(page).toHaveURL(/component=list/);
  await expect(page.locator('[data-demo="list"]')).toBeVisible();
  await expect(
    page.locator('#kui-catalog-left-rail [data-item-id="list"]'),
  ).toHaveAttribute('aria-current', 'page');
  const menuRelationships = page.locator('[data-catalog-related]');
  await expect(menuRelationships.locator('..')).toHaveAttribute(
    'data-menu-inset',
    'compact',
  );
  const relatedTrigger = menuRelationships.locator('.kui-popup-menu__trigger');
  await expect(relatedTrigger).toHaveCount(1);
  await expect(relatedTrigger).toContainText('Components');
  await relatedTrigger.click();
  await expect(
    menuRelationships.locator('.kui-popup-menu__heading', {
      hasText: 'Uses',
    }),
  ).toBeVisible();
  await menuRelationships
    .locator('.kui-popup-menu__item[data-item-id="list-item"]')
    .click();
  await expect(page).toHaveURL(/component=list-item/);
  await expect(page.locator('[data-demo="list-item"]')).toBeVisible();
  await menuRelationships.locator('.kui-popup-menu__trigger').click();
  await expect(
    menuRelationships.locator('.kui-popup-menu__heading', {
      hasText: 'Used By',
    }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/?component=resize');
  const resizeRelationships = page.locator('[data-catalog-related]');
  await expect(
    resizeRelationships.locator('.kui-popup-menu__trigger'),
  ).toHaveCount(1);
  await resizeRelationships.locator('.kui-popup-menu__trigger').click();
  await expect(resizeRelationships).toContainText('SplitView');
  await page.keyboard.press('Escape');

  const themeButton = page.locator('[data-action="toggle-theme"]');
  await themeButton.click();
  await expect(themeButton).toHaveAttribute('data-theme-preview', 'dark');
  await expect(themeButton).toHaveAttribute('aria-label', 'Use Light Theme');
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await page.locator('[data-action="toggle-contrast"]').click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-kui-contrast',
    'more',
  );
  await page.locator('[data-action="toggle-motion"]').click();
  await expect(page.locator('html')).toHaveClass(/demo-reduced-motion/);

  await page.locator('#kui-catalog-left-rail [data-item-id="tabs"]').click();
  await expect(
    page.locator('[data-demo="tabs"] [data-component="tab-bar"]').first(),
  ).toHaveAttribute('data-tab-bar-id', 'tab-bar-item-selected');
  await expect(
    page.locator('[data-demo="tabs"] [data-kui-tab-list]').first(),
  ).toHaveAttribute('aria-label', 'Selected TabBarItem Specimen');
  const guidelinesRoot = page.locator(
    '[data-demo="tabs"] .kui-tab-bar-item[data-tab-id="guidelines"]',
  );
  await expect(guidelinesRoot).toHaveAttribute(
    'data-demo-tab-source',
    'workspace',
  );
  await expect(guidelinesRoot).not.toHaveAttribute('data-action');
  await expect(guidelinesRoot).not.toHaveAttribute('role');
  await expect(
    guidelinesRoot.locator(
      '.kui-tab-bar-item__close [data-lucide="custom-tab-close"]',
    ),
  ).toHaveAttribute('aria-hidden', 'true');
  await expect(
    guidelinesRoot.locator('.kui-tab-bar-item__close-icon'),
  ).toHaveAttribute('aria-hidden', 'true');
  await page
    .locator('[data-action="select-tab"][data-tab-id="guidelines"]')
    .click();
  await expect(
    page.locator('[data-action="select-tab"][data-tab-id="guidelines"]'),
  ).toHaveAttribute('aria-selected', 'true');
  await page
    .locator('[data-action="select-tab"][data-tab-id="guidelines"]')
    .press('Backspace');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Close requested for guidelines',
  );
  await expect(
    page.locator('[data-demo="tabs"] [data-catalog-example]'),
  ).toHaveCount(8);
  if (browserName === 'chromium')
    await page
      .locator('[data-demo="tabs"]')
      .screenshot({ path: 'test-results/tab-bar-item-shared-tab-bar.png' });

  await page
    .locator('#kui-catalog-left-rail [data-item-id="feedback"]')
    .click();
  const feedbackBanner = page.locator('[data-component="state-banner"]');
  for (const tone of ['pop', 'success', 'warning', 'danger']) {
    await page.locator('[data-action="cycle-tone"]').click();
    await expect(feedbackBanner).toHaveAttribute('data-tone', tone);
    await expect(feedbackBanner).toHaveAttribute(
      'role',
      tone === 'danger' ? 'alert' : 'status',
    );
  }

  await page.goto('/?component=resize');
  const handle = page.locator(
    '[data-region-id="catalog-panel"] [data-kui-resize-handle]',
  );
  await handle.focus();
  await handle.press('ArrowRight');
  await expect(page.locator('[data-region-size]')).toHaveText('292px');
  await handle.press('End');
  await expect(page.locator('[data-region-size]')).toHaveText('420px');

  await page.goto('/?component=select');
  await page.locator('[name="rendering-balance"]').evaluate((element) => {
    const select = element as HTMLElement & { value: string };
    select.value = 'explicit';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.locator('[data-select-value]')).toHaveText('explicit');

  if (browserName === 'chromium') {
    await page.goto('/?component=wa-button');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({
      path: 'test-results/webawesome-catalog-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/webawesome-catalog-narrow.png',
      fullPage: true,
    });
    await page.goto('/?component=select');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page
      .locator('[data-demo="select"]')
      .screenshot({ path: 'test-results/web-awesome-select-wide.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/web-awesome-select-narrow.png',
      fullPage: true,
    });
    await page.goto('/?component=toolbar');
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.screenshot({
      path: 'test-results/ux-demo-wide.png',
      fullPage: true,
    });
    await page.locator('[data-action="toggle-theme"]').click();
    await page.screenshot({
      path: 'test-results/ux-demo-dark.png',
      fullPage: true,
    });
    await page.goto('/?component=toolbar');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/ux-demo-narrow.png',
      fullPage: true,
    });
  }
});

test('renders self-styled Badge variants without app CSS', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=badge');
  const demo = page.locator('[data-demo="badge"]');
  const allBadges = demo.locator('[data-component="badge"]');
  // The settings-driven playground badge, six text badges, and the text-free
  // dot, whose 8px geometry is covered by tab-navigator-badge.spec.ts; the
  // text-badge checks below skip it.
  await expect(allBadges).toHaveCount(8);
  await expect(
    demo.locator('[data-badge-playground] [data-component="badge"]'),
  ).toHaveAttribute('data-tone', 'info');
  await expect(
    demo.locator('[data-component="badge"][data-size="dot"]'),
  ).toHaveAttribute('aria-label', 'New activity');
  const badges = demo.locator(
    '[data-component="badge"]:not([data-size="dot"])',
  );
  await expect(badges).toHaveCount(7);
  await expect(badges.nth(1)).toHaveAttribute('data-tone', 'success');
  await expect(badges.nth(2)).toHaveAttribute('aria-label', '12 unread items');
  await expect(badges.nth(2)).toHaveAttribute('role', 'img');
  await expect(badges.nth(2)).toHaveAttribute('data-appearance', 'solid');
  const iconBadge = badges.nth(3);
  await expect(iconBadge).toHaveAttribute('data-band', 'high');
  await expect(iconBadge).toHaveAttribute(
    'title',
    'Confidence of the latest completion',
  );
  const iconGap = await iconBadge.evaluate((node) => {
    const icon = node
      .querySelector('.kui-badge__icon')!
      .getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(node.lastChild!);
    return range.getBoundingClientRect().left - icon.right;
  });
  expect(iconGap).toBeCloseTo(4, 0);
  await expect(badges.nth(4)).toHaveAttribute('data-shape', 'rounded');
  await expect(badges.nth(4)).toHaveAttribute('data-appearance', 'outline');
  // The long-text badge truncates (badge.spec.ts covers its geometry).
  await expect(badges.nth(5)).toHaveAttribute('data-truncate', 'true');
  expect(
    await badges.evaluateAll((nodes) =>
      nodes.every((node) => {
        const bounds = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        return (
          bounds.height >= 20 &&
          Number.parseFloat(style.paddingInlineStart) > 0 &&
          (style.display === 'inline-flex' || style.display === 'flex')
        );
      }),
    ),
  ).toBe(true);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/badge-wide.png',
      fullPage: true,
    });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(badges.last()).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/badge-narrow.png',
      fullPage: true,
    });
});

test('contains a wrapped ListHeader title beside its count and overflow action at narrow width', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 900, height: 760 });
  await page.goto('/?component=list-header');
  const example = page.locator('[data-demo-list-header-wrapped-overflow]');
  const header = example.locator('.kui-list-header[data-toggle="true"]');
  await header.evaluate((element) => {
    element.parentElement!.style.width = '272px';
  });
  const geometry = await header.evaluate((element) => {
    const title = element.querySelector<HTMLElement>('.kui-text')!;
    const badge = element.querySelector<HTMLElement>(
      '[data-component="badge"]',
    )!;
    const disclosure = element.querySelector<HTMLElement>(
      '.kui-list-header__action-layer',
    )!;
    const overflow = element.querySelector<HTMLElement>(
      '[data-list-header-overflow]',
    )!;
    const headerBounds = element.getBoundingClientRect();
    const titleBounds = title.getBoundingClientRect();
    const firstLine = document.createRange();
    firstLine.setStart(title.firstChild!, 0);
    firstLine.setEnd(title.firstChild!, 1);
    const firstLineBounds = firstLine.getBoundingClientRect();
    const center = (rect: DOMRect) => rect.top + rect.height / 2;
    return {
      lineCount: Math.round(titleBounds.height / firstLineBounds.height),
      titleBottom: titleBounds.bottom - headerBounds.bottom,
      badgeCenter:
        center(badge.getBoundingClientRect()) - center(firstLineBounds),
      disclosureCenter:
        center(disclosure.getBoundingClientRect()) - center(firstLineBounds),
      overflowCenter:
        center(overflow.getBoundingClientRect()) - center(firstLineBounds),
    };
  });
  expect(geometry.lineCount).toBeGreaterThan(1);
  expect(geometry.titleBottom).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.badgeCenter)).toBeLessThanOrEqual(8);
  expect(Math.abs(geometry.disclosureCenter)).toBeLessThanOrEqual(8);
  expect(Math.abs(geometry.overflowCenter)).toBeLessThanOrEqual(16);
  if (browserName === 'chromium')
    await example.screenshot({
      path: 'test-results/list-header-wrapped-narrow.png',
    });
});

test('renders ListHeader counts as accessible neutral pills across scale and theme', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=list-header');
  const demo = page.locator('[data-demo="list-header"]');
  const headerWithHeading = (name: string) =>
    demo
      .locator('.kui-list-header')
      .filter({ has: page.getByRole('heading', { name }) });
  const attachments = headerWithHeading('Attachments, 12 attachments');
  const count = attachments.locator('[data-component="badge"]');
  const notes = headerWithHeading('Notes, 0 notes');
  const duplicates = headerWithHeading('Duplicates, 2 duplicates');
  const preview = headerWithHeading('Preview');

  await expect(attachments).toHaveAttribute('data-has-count', 'true');
  await expect(attachments).toHaveAttribute('data-has-badge', 'false');
  await expect(
    attachments.getByRole('heading', { name: 'Attachments, 12 attachments' }),
  ).toBeVisible();
  await expect(
    attachments.getByRole('button', { name: 'Add attachment' }),
  ).toBeVisible();
  await expect(count).toHaveText('12');
  await expect(count).toHaveAttribute('aria-hidden', 'true');
  await expect(
    notes.getByRole('heading', { name: 'Notes, 0 notes' }),
  ).toBeVisible();
  await expect(notes.locator('[data-component="badge"]')).toHaveText('0');
  await expect(
    duplicates.getByRole('heading', { name: 'Duplicates, 2 duplicates' }),
  ).toBeVisible();
  await expect(duplicates.locator('[data-component="badge"]')).toHaveText('2');
  await expect(preview).toHaveAttribute('data-has-count', 'false');
  await expect(preview).toHaveAttribute('data-has-badge', 'true');
  await expect(preview.locator('[data-component="badge"]')).toHaveText('New');

  const countGeometry = () =>
    count.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return {
        background: style.backgroundColor,
        borderRadius: parseFloat(style.borderRadius),
        fontSize: parseFloat(style.fontSize),
        height: bounds.height,
        width: bounds.width,
      };
    });
  const containment = () =>
    attachments.evaluate((header) => {
      const root = header.getBoundingClientRect();
      const title = header
        .querySelector<HTMLElement>('.kui-list-header__title')!
        .getBoundingClientRect();
      const countBounds = header
        .querySelector<HTMLElement>('[data-component="badge"]')!
        .getBoundingClientRect();
      const action = header
        .querySelector<HTMLElement>('.kui-list-header__action')!
        .getBoundingClientRect();
      return {
        actionAfterCount: action.left >= countBounds.right,
        countInsideRoot:
          countBounds.left >= root.left && countBounds.right <= root.right,
        countInsideTitle:
          countBounds.left >= title.left && countBounds.right <= title.right,
        documentOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
  const expectContained = async () =>
    expect(await containment()).toEqual({
      actionAfterCount: true,
      countInsideRoot: true,
      countInsideTitle: true,
      documentOverflow: 0,
    });
  const baseline = await countGeometry();
  expect(baseline.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(baseline.borderRadius).toBeGreaterThanOrEqual(baseline.height / 2);
  expect(baseline.width).toBeGreaterThanOrEqual(baseline.height);
  await expectContained();
  if (browserName === 'chromium') {
    await attachments
      .locator('.kui-list-header__title')
      .screenshot({ path: 'test-results/list-header-count-wide.png' });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(attachments).toBeVisible();
  await expect(
    attachments.getByRole('heading', { name: 'Attachments, 12 attachments' }),
  ).toBeVisible();
  await expectContained();
  if (browserName === 'chromium') {
    await notes
      .locator('.kui-list-header__title')
      .screenshot({ path: 'test-results/list-header-count-narrow.png' });
  }

  await page.setViewportSize({ width: 720, height: 900 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  const scaled = await countGeometry();
  expect(scaled.height).toBeCloseTo(baseline.height * 2, 1);
  expect(scaled.fontSize).toBeCloseTo(baseline.fontSize * 2, 1);
  expect(scaled.width).toBeGreaterThanOrEqual(scaled.height);
  await expectContained();
  if (browserName === 'chromium') {
    await duplicates
      .locator('.kui-list-header__title')
      .screenshot({ path: 'test-results/list-header-count-zoom-200.png' });
  }

  await page.goto('/?component=list-header');
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(count).toBeVisible();
  expect((await countGeometry()).background).not.toBe('rgba(0, 0, 0, 0)');
  if (browserName === 'chromium') {
    await attachments
      .locator('.kui-list-header__title')
      .screenshot({ path: 'test-results/list-header-count-dark.png' });
  }
});

test('fills ListHeader rows and keeps 18px action visuals at the logical end', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=list-header');
  const demo = page.locator('[data-demo="list-header"]');
  const headers = demo.locator(
    '.kui-list-header[data-inline="false"]:not([data-catalog-example-label], [data-leading-edge="summary-row"])',
  );
  const attachments = demo.locator('.kui-list-header').filter({
    has: page.getByRole('heading', { name: 'Attachments, 12 attachments' }),
  });
  const unavailable = demo
    .locator('.kui-list-header')
    .filter({ has: page.getByRole('button', { name: 'Unavailable action' }) });

  const geometry = (header: typeof attachments) =>
    header.evaluate((root) => {
      const wrapper = root.parentElement!;
      const wrapperBounds = wrapper.getBoundingClientRect();
      const wrapperStyle = window.getComputedStyle(wrapper);
      const rootBounds = root.getBoundingClientRect();
      const titleBounds = root
        .querySelector<HTMLElement>('.kui-list-header__title')!
        .getBoundingClientRect();
      const action = root.querySelector<HTMLElement>(
        '.kui-list-header__action',
      );
      const actionBounds = action?.getBoundingClientRect();
      const visual = root.querySelector<HTMLElement>(
        '.kui-list-header__action > svg, [data-component="disclosure-arrow"]',
      );
      const visualBounds = visual?.getBoundingClientRect();
      const direction = window.getComputedStyle(root).direction;
      const contentLeft =
        wrapperBounds.left +
        parseFloat(wrapperStyle.borderLeftWidth) +
        parseFloat(wrapperStyle.paddingLeft);
      const contentRight =
        wrapperBounds.right -
        parseFloat(wrapperStyle.borderRightWidth) -
        parseFloat(wrapperStyle.paddingRight);
      const logicalStart = (left: number, right: number) =>
        direction === 'rtl' ? contentRight - right : left - contentLeft;
      const logicalEnd = (left: number, right: number) =>
        direction === 'rtl' ? left - contentLeft : contentRight - right;
      const rootLogicalEnd = (bounds: DOMRect) =>
        direction === 'rtl'
          ? bounds.left - rootBounds.left
          : rootBounds.right - bounds.right;
      return {
        actionHeight: actionBounds?.height,
        actionLogicalEnd: actionBounds && rootLogicalEnd(actionBounds),
        actionWidth: actionBounds?.width,
        documentOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        rootEnd: logicalEnd(rootBounds.left, rootBounds.right),
        rootStart: logicalStart(rootBounds.left, rootBounds.right),
        titleActionOverlap: actionBounds
          ? Math.max(
              0,
              Math.min(titleBounds.right, actionBounds.right) -
                Math.max(titleBounds.left, actionBounds.left),
            )
          : 0,
        visualHeight: visualBounds?.height,
        visualInsideAction:
          actionBounds && visualBounds
            ? visualBounds.left >= actionBounds.left &&
              visualBounds.right <= actionBounds.right &&
              visualBounds.top >= actionBounds.top &&
              visualBounds.bottom <= actionBounds.bottom
            : undefined,
        visualCenterDelta:
          actionBounds && visualBounds
            ? Math.abs(
                visualBounds.left +
                  visualBounds.width / 2 -
                  (actionBounds.left + actionBounds.width / 2),
              )
            : undefined,
        visualWidth: visualBounds?.width,
      };
    });
  const rootGeometry = () =>
    headers.evaluateAll((roots) =>
      roots.map((root) => {
        const wrapper = root.parentElement!;
        const wrapperBounds = wrapper.getBoundingClientRect();
        const wrapperStyle = window.getComputedStyle(wrapper);
        const rootBounds = root.getBoundingClientRect();
        const direction = window.getComputedStyle(root).direction;
        const contentLeft =
          wrapperBounds.left +
          parseFloat(wrapperStyle.borderLeftWidth) +
          parseFloat(wrapperStyle.paddingLeft);
        const contentRight =
          wrapperBounds.right -
          parseFloat(wrapperStyle.borderRightWidth) -
          parseFloat(wrapperStyle.paddingRight);
        return {
          end:
            direction === 'rtl'
              ? rootBounds.left - contentLeft
              : contentRight - rootBounds.right,
          start:
            direction === 'rtl'
              ? contentRight - rootBounds.right
              : rootBounds.left - contentLeft,
        };
      }),
    );
  const expectLayout = async (scale: number) => {
    for (const root of await rootGeometry()) {
      expect(root.start).toBeCloseTo(8 * scale, 0);
      expect(root.end).toBeCloseTo(8 * scale, 0);
    }
    const attachmentGeometry = await geometry(attachments);
    const unavailableGeometry = await geometry(unavailable);
    for (const measured of [attachmentGeometry, unavailableGeometry]) {
      expect(measured.rootStart).toBeCloseTo(8 * scale, 0);
      expect(measured.rootEnd).toBeCloseTo(8 * scale, 0);
      expect(measured.visualWidth).toBeCloseTo(18 * scale, 0);
      expect(measured.visualHeight).toBeCloseTo(18 * scale, 0);
      expect(measured.documentOverflow).toBeLessThanOrEqual(1);
    }
    for (const measured of [attachmentGeometry, unavailableGeometry]) {
      // The action is a fitted square: 18px icon + 8px padding each side (both
      // rem-based, so they track the font scale) + a 1px border each side (literal
      // px, unscaled) = 36px at 1x — not a forced 44px box with a halo, nor a
      // stretched oval.
      expect(measured.actionWidth).toBeCloseTo((18 + 16) * scale + 2, 0);
      expect(measured.actionHeight).toBeCloseTo((18 + 16) * scale + 2, 0);
      // KF-78N7HE: the bordered action ends flush with the root's end, on the
      // outer edge the selected ListItem rows share, with no glyph-centering inset.
      expect(measured.actionLogicalEnd).toBeCloseTo(0, 0);
      expect(measured.titleActionOverlap).toBe(0);
      expect(measured.visualInsideAction).toBe(true);
      expect(measured.visualCenterDelta).toBeLessThanOrEqual(1);
    }
  };

  // KF-X2MRCT: this section has one toggle and one independent overflow action.
  await expect(
    demo.locator(
      '[data-demo-list-header-overflow] .kui-list-header[data-toggle="true"]',
    ),
  ).toHaveCount(1);

  await expectLayout(1);
  await attachments.evaluate((element) =>
    element.style.setProperty('--kui-list-header-action-icon-size', '20px'),
  );
  // A larger icon grows the fitted square with it (20 + 8 + 8 + 1 + 1 = 38).
  expect(await geometry(attachments)).toMatchObject({
    actionHeight: 38,
    actionWidth: 38,
    visualHeight: 20,
    visualWidth: 20,
  });
  await attachments.evaluate((element) =>
    element.style.removeProperty('--kui-list-header-action-icon-size'),
  );
  await expectLayout(1);
  if (browserName === 'chromium')
    await demo.screenshot({ path: 'test-results/list-header-layout-wide.png' });

  await page.setViewportSize({ width: 390, height: 900 });
  await demo.scrollIntoViewIfNeeded();
  await expectLayout(1);
  if (browserName === 'chromium')
    await demo.screenshot({
      path: 'test-results/list-header-layout-narrow.png',
    });

  await page.setViewportSize({ width: 1100, height: 900 });
  await page.locator('[data-action="toggle-theme"]').click();
  await expectLayout(1);
  if (browserName === 'chromium')
    await demo.screenshot({ path: 'test-results/list-header-layout-dark.png' });

  await page.locator('[data-action="toggle-theme"]').click();
  await demo.evaluate((element) => element.setAttribute('dir', 'rtl'));
  await expectLayout(1);
  if (browserName === 'chromium')
    await demo.screenshot({ path: 'test-results/list-header-layout-rtl.png' });
  await demo.evaluate((element) => element.removeAttribute('dir'));

  await page.setViewportSize({ width: 720, height: 1100 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  await demo.scrollIntoViewIfNeeded();
  await expectLayout(2);
  if (browserName === 'chromium')
    await demo.screenshot({
      path: 'test-results/list-header-layout-zoom-200.png',
    });
});

test('extends the fitted ListHeader action to a 44px pointer target without overlapping dense neighbors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=list-header');
  const demo = page.locator('[data-demo="list-header"]');
  await expect(
    demo.getByRole('button', { name: 'Add attachment' }).first(),
  ).toBeVisible();

  const report = await demo.evaluate((root) => {
    const source = [...root.querySelectorAll<HTMLElement>('.kui-list-header')]
      .filter((header) => header.dataset.inline === 'false')
      .find((header) =>
        header.querySelector('.kui-list-header__action:not(:disabled)'),
      )!;
    // A dense stack: standard and compact headers touching with no gap, so any
    // hit-area extension that escapes its own header would contest a neighbor.
    const stack = document.createElement('div');
    stack.setAttribute('data-dense-list-header-probe', '');
    for (const density of ['standard', 'standard', 'compact', 'compact']) {
      const clone = source.cloneNode(true) as HTMLElement;
      clone.dataset.density = density;
      clone.dataset.divider = 'none';
      stack.append(clone);
    }
    root.append(stack);
    // elementFromPoint only resolves points inside the viewport.
    stack.scrollIntoView({ block: 'center' });
    const actions = [
      ...stack.querySelectorAll<HTMLElement>('.kui-list-header__action'),
    ];
    const hitOwner = (x: number, y: number) =>
      document
        .elementFromPoint(x, y)
        ?.closest<HTMLElement>('.kui-list-header__action') ?? null;
    return actions.map((action) => {
      const header = action.closest<HTMLElement>('.kui-list-header')!;
      const headerBounds = header.getBoundingClientRect();
      const bounds = action.getBoundingClientRect();
      const cx = bounds.left + bounds.width / 2;
      const compact = header.dataset.density === 'compact';
      // KF-6GT9QT: a bottom-aligned standard header seats the square on its
      // bottom edge, so the 44px layer grows upward only and ends on that
      // edge; elsewhere it stays centered on the square.
      const cy =
        !compact && header.dataset.vAlign === 'bottom'
          ? bounds.bottom - 22
          : bounds.top + bounds.height / 2;
      const halfWidth = 22;
      const halfHeight = compact ? bounds.height / 2 : 22;
      // Probe 1px inside and outside each edge: engines snap the fractional
      // layer box to device pixels, so a half-pixel probe is not stable.
      const inside = [
        [cx - halfWidth + 1, cy],
        [cx + halfWidth - 1, cy],
        [cx, cy - halfHeight + 1],
        [cx, cy + halfHeight - 1],
        [cx - halfWidth + 1, cy - halfHeight + 1],
        [cx + halfWidth - 1, cy + halfHeight - 1],
      ] as const;
      const outside = [
        [cx - halfWidth - 1, cy],
        [cx + halfWidth + 1, cy],
        [cx, cy - halfHeight - 1],
        [cx, cy + halfHeight + 1],
      ] as const;
      return {
        density: header.dataset.density,
        visualWidth: bounds.width,
        visualHeight: bounds.height,
        layerBackground: window.getComputedStyle(action, '::before')
          .backgroundColor,
        // Probe points (relative to the square's center) that resolve wrongly.
        insideMisses: inside
          .filter(([x, y]) => hitOwner(x, y) !== action)
          .map(([x, y]) => [x - cx, y - cy]),
        outsideHits: outside
          .filter(([x, y]) => hitOwner(x, y) === action)
          .map(([x, y]) => [x - cx, y - cy]),
        // Block-wise the extension never leaves its header. The action ends
        // flush at the header's end, so inline-wise its 44px target may reach
        // into the header's own empty 8px inline margin, never past it.
        hitInsideHeader:
          cy - halfHeight >= headerBounds.top - 0.5 &&
          cy + halfHeight <= headerBounds.bottom + 0.5 &&
          cx - halfWidth >= headerBounds.left - 0.5 &&
          cx + halfWidth <=
            headerBounds.right +
              parseFloat(window.getComputedStyle(header).marginRight) +
              0.5,
      };
    });
  });
  expect(report).toHaveLength(4);
  for (const entry of report) {
    expect(entry, entry.density).toMatchObject({
      insideMisses: [],
      outsideHits: [],
      hitInsideHeader: true,
      layerBackground: 'rgba(0, 0, 0, 0)',
    });
    // The visual and hover surface stays the fitted 36px square.
    expect(Math.abs(entry.visualWidth - 36)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(entry.visualHeight - 36)).toBeLessThanOrEqual(0.5);
  }

  // Pointing at the extension (outside the square) hovers the action and paints
  // only the unchanged fitted square.
  const probeAction = page
    .locator('[data-dense-list-header-probe] .kui-list-header__action')
    .first();
  const before = await probeAction.boundingBox();
  await page.mouse.move(
    before!.x + before!.width + 3,
    before!.y + before!.height / 2,
  );
  expect(await probeAction.evaluate((action) => action.matches(':hover'))).toBe(
    true,
  );
  await expect(probeAction).not.toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  expect(await probeAction.boundingBox()).toEqual(before);
});

test('shrink-wraps inline ListHeader without root geometry or split action layout', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=list-header');
  const context = page.locator('[data-demo-inline-list-header]');
  const header = context.locator('.kui-list-header');

  const geometry = () =>
    header.evaluate((root) => {
      const bounds = root.getBoundingClientRect();
      const style = window.getComputedStyle(root);
      const title = root
        .querySelector<HTMLElement>('.kui-list-header__title')!
        .getBoundingClientRect();
      const action = root
        .querySelector<HTMLElement>('.kui-list-header__action')!
        .getBoundingClientRect();
      const parent = root.parentElement!.getBoundingClientRect();
      return {
        borderWidths: [
          style.borderTopWidth,
          style.borderRightWidth,
          style.borderBottomWidth,
          style.borderLeftWidth,
        ],
        display: style.display,
        documentOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        marginWidths: [
          style.marginTop,
          style.marginRight,
          style.marginBottom,
          style.marginLeft,
        ],
        paddingWidths: [
          style.paddingTop,
          style.paddingRight,
          style.paddingBottom,
          style.paddingLeft,
        ],
        shrinkWrapped: bounds.width < parent.width - 2,
        titleActionSameLine:
          Math.abs(
            title.top + title.height / 2 - (action.top + action.height / 2),
          ) <= 1,
      };
    });

  const expectInlineGeometry = async () => {
    await expect(header).toHaveAttribute('data-inline', 'true');
    expect(await geometry()).toEqual({
      borderWidths: ['0px', '0px', '0px', '0px'],
      display: 'flex',
      documentOverflow: 0,
      marginWidths: ['0px', '0px', '0px', '0px'],
      paddingWidths: ['0px', '0px', '0px', '0px'],
      shrinkWrapped: true,
      titleActionSameLine: true,
    });
  };

  await expectInlineGeometry();
  if (browserName === 'chromium')
    await context.screenshot({
      path: 'test-results/list-header-inline-wide.png',
    });

  await page.setViewportSize({ width: 390, height: 844 });
  await context.scrollIntoViewIfNeeded();
  await expectInlineGeometry();
  if (browserName === 'chromium')
    await context.screenshot({
      path: 'test-results/list-header-inline-narrow.png',
    });

  await page.setViewportSize({ width: 720, height: 900 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  await context.scrollIntoViewIfNeeded();
  await expectInlineGeometry();
  await context.evaluate((element) => element.setAttribute('dir', 'rtl'));
  await expectInlineGeometry();
});

test('preserves menu extension metadata without surrendering native semantics', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=list-header');
  const headerDemo = page.locator('[data-demo="list-header"]');
  await expect(
    headerDemo.getByRole('heading', { name: 'Attachments, 12 attachments' }),
  ).toHaveCount(1);
  const popoverTrigger = headerDemo.getByRole('button', {
    name: 'Add attachment',
  });
  await expect(popoverTrigger).toHaveAttribute(
    'popovertarget',
    'list-header-attachments-popover',
  );
  await expect(popoverTrigger).toHaveAttribute('popovertargetaction', 'toggle');
  await expect(popoverTrigger).toHaveAttribute(
    'aria-controls',
    'list-header-attachments-popover',
  );
  await expect(popoverTrigger).toHaveAttribute('aria-haspopup', 'dialog');
  await popoverTrigger.press('Enter');
  const popover = page.locator('#list-header-attachments-popover');
  await expect
    .poll(() => popover.evaluate((element) => element.matches(':popover-open')))
    .toBe(true);
  await expect(page.locator('.catalog-log')).toHaveText('Add action requested');
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/list-header-popover-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await headerDemo.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: 'test-results/list-header-popover-narrow.png',
    });
    await page.setViewportSize({ width: 1100, height: 760 });
  }
  await page.keyboard.press('Escape');
  await expect
    .poll(() => popover.evaluate((element) => element.matches(':popover-open')))
    .toBe(false);

  // KF-X2MRCT: this section has one toggle and one independent overflow action.
  await expect(
    headerDemo.locator(
      '[data-demo-list-header-overflow] .kui-list-header[data-toggle="true"]',
    ),
  ).toHaveCount(1);
  const disabled = headerDemo.getByRole('button', {
    name: 'Unavailable action',
  });
  await expect(disabled).toBeDisabled();
  expect(
    await disabled.evaluate((button) => {
      let activations = 0;
      button.addEventListener(
        'click',
        () => {
          activations += 1;
        },
        { once: true },
      );
      (button as HTMLButtonElement).click();
      return activations;
    }),
  ).toBe(0);
  await expect(page.locator('.catalog-log')).toHaveText('Add action requested');
  await expect
    .poll(() => popover.evaluate((element) => element.matches(':popover-open')))
    .toBe(false);
  await expect
    .poll(() =>
      popover.evaluate((element) => window.getComputedStyle(element).display),
    )
    .toBe('none');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-header-disabled-action-wide.png',
      fullPage: true,
    });

  await page.goto('/?component=list-item');
  const row = page.locator('[data-demo="list-item"] [data-item-id="selected"]');
  await expect(row).toHaveAttribute('data-demo-drop-status', 'ready');
  await expect(row).toHaveAttribute('data-action', 'log-inbox');
  const selectedContrast = () =>
    row.evaluate((element) => {
      const context = document.createElement('canvas').getContext('2d');
      const colors = window.getComputedStyle(element);
      const luminance = (color: string): number => {
        if (!context) return 0;
        context.canvas.width = 1;
        context.canvas.height = 1;
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const channels = [
          ...context.getImageData(0, 0, 1, 1).data.slice(0, 3),
        ].map((channel) => {
          const value = channel / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
        return (
          0.2126 * (channels[0] ?? 0) +
          0.7152 * (channels[1] ?? 0) +
          0.0722 * (channels[2] ?? 0)
        );
      };
      const foreground = luminance(colors.color);
      const background = luminance(colors.backgroundColor);
      return (
        (Math.max(foreground, background) + 0.05) /
        (Math.min(foreground, background) + 0.05)
      );
    });
  // poll so the ratio is read only once color-mix()/light-dark() have settled
  // (Firefox recomputes the mixed background a paint tick after the class flips).
  await expect
    .poll(selectedContrast, 'light selected ListItem contrast')
    .toBeGreaterThanOrEqual(4.5);
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await expect
    .poll(selectedContrast, 'dark selected ListItem contrast')
    .toBeGreaterThanOrEqual(4.5);
  await page.locator('[data-action="toggle-theme"]').click();
  await row.press('Enter');
  await expect(page.locator('.catalog-log')).toHaveText('Inbox selected');
  await row.press('Space');
  await expect(page.locator('.catalog-log')).toHaveText('Inbox selected');
  await row.dispatchEvent('dragover');
  await expect(row).toHaveAttribute('data-demo-drop-status', 'over');
  await expect(page.locator('.catalog-log')).toHaveText('Drop target ready');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-item-drop-feedback-wide.png',
      fullPage: true,
    });
  await row.dispatchEvent('drop');
  await expect(page.locator('.catalog-log')).toHaveText('Dropped on selected');
  await expect(row).toHaveAttribute('data-demo-drop-status', 'ready');
  if (browserName === 'chromium') {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/list-item-extension-narrow.png',
      fullPage: true,
    });
  }
});

test('renders configured List family density, status, busy, dividers, and interaction actions', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=list-item');
  const statusItem = page.locator('[data-item-id="status"]');
  await expect(statusItem).toHaveAttribute('data-density', 'compact');
  await expect(statusItem).toHaveAttribute('data-divider', 'before');
  await expect(statusItem.locator('.kui-list-item__description')).toHaveText(
    'Updated a moment ago',
  );
  await expect(statusItem.locator('.kui-list-item__status')).toHaveText(
    'Passing',
  );
  await expect(statusItem).toHaveCSS('overflow', 'hidden');
  const statusGeometry = await statusItem.evaluate((element) => {
    const root = element.getBoundingClientRect();
    const children = [
      ...element.querySelectorAll<HTMLElement>(
        '.kui-list-item__label, .kui-list-item__trailing',
      ),
    ].map((child) => child.getBoundingClientRect());
    return {
      childrenWithinBlock: children.every(
        (child) => child.top >= root.top - 1 && child.bottom <= root.bottom + 1,
      ),
      documentOverflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });
  expect(statusGeometry).toEqual({
    childrenWithinBlock: true,
    documentOverflow: 0,
  });
  if (browserName === 'chromium') {
    await statusItem.screenshot({
      path: 'test-results/list-item-clipping-wide.png',
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await statusItem.screenshot({
      path: 'test-results/list-item-clipping-narrow.png',
    });
    await page.setViewportSize({ width: 1100, height: 760 });
  }
  const busyItem = page.locator('[data-item-id="busy"]');
  await expect(busyItem).toHaveAttribute('aria-busy', 'true');
  await expect(
    busyItem.locator('[data-component="loading-spinner"]'),
  ).toBeVisible();

  await page.goto('/?component=list-header');
  const attention = page.locator('.kui-list-header', {
    hasText: 'Needs Attention',
  });
  await expect(attention).toHaveAttribute('data-density', 'compact');
  await expect(attention).toHaveAttribute('data-indicator-tone', 'danger');
  await expect(attention.locator('[data-component="badge"]')).toHaveText(
    '3 blocked',
  );

  await page.goto('/?component=list-action-row');
  const actionRow = page.locator('[data-demo-action-row="status"]');
  const trailing = actionRow.getByRole('button', {
    name: 'Actions for generated report',
  });
  await expect(
    actionRow.locator('.kui-list-action-row__description'),
  ).toHaveText('Ready to review');
  await expect(actionRow.locator('.kui-list-action-row__status')).toHaveText(
    '3 warnings',
  );
  await expect(trailing).toHaveCSS('opacity', '0');
  await actionRow
    .getByRole('button', { name: 'generated-report.json' })
    .focus();
  await expect(trailing).toHaveCSS('opacity', '1');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-family-configured-variants-wide.png',
      fullPage: true,
    });
  if (browserName === 'chromium') {
    await page.setViewportSize({ width: 390, height: 844 });
    await actionRow.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: 'test-results/list-family-configured-variants-narrow.png',
      fullPage: true,
    });
  }
});

test('keeps ListActionRow primary and trailing controls independent across interaction and layout states', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=list-action-row');
  const demo = page.locator('[data-demo="list-action-row"]');
  const selectedRow = demo.locator('[data-demo-action-row="selected"]');
  const primary = selectedRow.getByRole('button', {
    name: 'Select src/main.ts',
  });
  const trailing = selectedRow.getByRole('button', {
    name: 'Actions for src/main.ts',
  });
  const pressedRow = demo.locator('[data-demo-action-row="multiline"]');
  const pressedPrimary = pressedRow.getByRole('button', {
    name: 'Select long file',
  });

  await expect(selectedRow.locator(':scope > button')).toHaveCount(2);
  await expect(selectedRow).not.toHaveAttribute('role');
  await expect(selectedRow).not.toHaveAttribute('data-action');
  await expect(primary).toHaveAttribute(
    'data-action',
    'select-list-action-row',
  );
  await expect(trailing).toHaveAttribute(
    'data-action',
    'open-list-action-row-actions',
  );
  await expect(primary).toHaveAttribute('data-item-id', 'src/main.ts');
  await expect(trailing).toHaveAttribute('data-item-id', 'src/main.ts');
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');
  await expect(selectedRow).not.toHaveAttribute('data-pressed');
  await expect(primary).toHaveAttribute('aria-current', 'page');
  await expect(primary).not.toHaveAttribute('aria-pressed');
  await expect(trailing).not.toHaveAttribute('aria-pressed');

  // Selected-row text must clear WCAG AA (4.5:1) over its brand-tinted fill in
  // both themes, the same guarantee the selected ListItem row makes. Resolve
  // colors through a canvas so any serialization (rgb()/color(srgb …)) works.
  const selectedContrast = () =>
    primary.evaluate((element) => {
      const context = document.createElement('canvas').getContext('2d');
      const luminance = (color: string): number => {
        if (!context) return 0;
        context.canvas.width = 1;
        context.canvas.height = 1;
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const channels = [
          ...context.getImageData(0, 0, 1, 1).data.slice(0, 3),
        ].map((channel) => {
          const value = channel / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
        return (
          0.2126 * (channels[0] ?? 0) +
          0.7152 * (channels[1] ?? 0) +
          0.0722 * (channels[2] ?? 0)
        );
      };
      let backgroundHost: Element | null = element;
      let background = 'rgba(0, 0, 0, 0)';
      while (backgroundHost) {
        const candidate =
          window.getComputedStyle(backgroundHost).backgroundColor;
        if (candidate && !/rgba\(0, 0, 0, 0\)|transparent/.test(candidate)) {
          background = candidate;
          break;
        }
        backgroundHost = backgroundHost.parentElement;
      }
      const foreground = luminance(window.getComputedStyle(element).color);
      const back = luminance(background);
      return (
        (Math.max(foreground, back) + 0.05) /
        (Math.min(foreground, back) + 0.05)
      );
    });
  await expect
    .poll(selectedContrast, 'light selected ListActionRow contrast')
    .toBeGreaterThanOrEqual(4.5);
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await expect
    .poll(selectedContrast, 'dark selected ListActionRow contrast')
    .toBeGreaterThanOrEqual(4.5);
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(page.locator('html')).not.toHaveClass(/demo-dark/);
  await expect(pressedRow).toHaveAttribute('data-selected', 'false');
  await expect(pressedRow).toHaveAttribute('data-pressed', 'false');
  await expect(pressedPrimary).not.toHaveAttribute('aria-current');
  await expect(pressedPrimary).toHaveAttribute('aria-pressed', 'false');
  await expect(primary.locator('button, a, [role="button"]')).toHaveCount(0);
  await expect(trailing.locator('button, a, [role="button"]')).toHaveCount(0);

  await primary.focus();
  await expect(primary).toBeFocused();
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-action-row-primary-focus-wide.png',
      fullPage: true,
    });
  expect(
    await selectedRow.locator(':scope > button').evaluateAll((buttons) =>
      buttons.map((button) => ({
        name: button.getAttribute('aria-label'),
        tabIndex: (button as HTMLButtonElement).tabIndex,
      })),
    ),
  ).toEqual([
    { name: 'Select src/main.ts', tabIndex: 0 },
    { name: 'Actions for src/main.ts', tabIndex: 0 },
  ]);
  if (browserName === 'webkit') await trailing.focus();
  else await page.keyboard.press('Tab');
  await expect(trailing).toBeFocused();
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-action-row-trailing-focus-wide.png',
      fullPage: true,
    });

  await primary.press('Enter');
  await expect(page.locator('.catalog-log')).toHaveText('src/main.ts selected');
  await primary.press('Space');
  await expect(page.locator('.catalog-log')).toHaveText('src/main.ts selected');
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');

  const popover = page.locator('#list-action-row-popover');
  await trailing.press('Enter');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for src/main.ts',
  );
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');
  await expect
    .poll(() => popover.evaluate((element) => element.matches(':popover-open')))
    .toBe(true);
  await page.keyboard.press('Escape');
  await trailing.press('Space');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for src/main.ts',
  );
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');
  await expect
    .poll(() => popover.evaluate((element) => element.matches(':popover-open')))
    .toBe(true);
  await page.keyboard.press('Escape');
  await trailing.click();
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for src/main.ts',
  );
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');
  await page.keyboard.press('Escape');

  await trailing.dispatchEvent('dblclick');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for src/main.ts',
  );
  await trailing.dispatchEvent('contextmenu');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for src/main.ts',
  );
  await primary.dispatchEvent('dblclick');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Double-clicked src/main.ts primary',
  );
  await primary.dispatchEvent('contextmenu');
  await expect(page.locator('.catalog-log')).toHaveText(
    'Context menu for src/main.ts primary',
  );

  await pressedPrimary.click();
  await expect(page.locator('.catalog-log')).toHaveText('long-file pressed');
  await expect(pressedRow).toHaveAttribute('data-pressed', 'true');
  await expect(pressedPrimary).toHaveAttribute('aria-pressed', 'true');
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');
  const pressedTrailing = pressedRow.getByRole('button', {
    name: 'Actions for long file',
  });
  await pressedTrailing.click();
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for long-file',
  );
  await expect(pressedRow).toHaveAttribute('data-pressed', 'true');
  await expect(selectedRow).toHaveAttribute('data-selected', 'true');

  const disabledPrimary = demo.locator(
    '[data-demo-action-row="disabled-primary"]',
  );
  await expect(
    disabledPrimary.locator('.kui-list-action-row__primary'),
  ).toBeDisabled();
  const availableTrailing = disabledPrimary.getByRole('button', {
    name: 'Actions for unavailable primary',
  });
  await expect(availableTrailing).toBeEnabled();
  await availableTrailing.click();
  await expect(page.locator('.catalog-log')).toHaveText(
    'Actions requested for disabled-primary',
  );

  const disabledTrailing = demo.locator(
    '[data-demo-action-row="disabled-trailing"]',
  );
  const availablePrimary = disabledTrailing.getByRole('button', {
    name: 'Unavailable Trailing Action',
  });
  await expect(availablePrimary).toBeEnabled();
  await expect(
    disabledTrailing.getByRole('button', { name: 'Unavailable actions' }),
  ).toBeDisabled();
  await availablePrimary.click();
  await expect(page.locator('.catalog-log')).toHaveText(
    'disabled-trailing selected',
  );
  await expect(disabledTrailing).toHaveAttribute('data-selected', 'true');
  await expect(availablePrimary).toHaveAttribute('aria-current', 'page');
  await expect(pressedRow).toHaveAttribute('data-pressed', 'true');

  await pressedPrimary.click();
  await expect(pressedRow).toHaveAttribute('data-pressed', 'false');
  const resolveListActionRowColors = () =>
    pressedRow.evaluate((element) => {
      const resolveBackground = (property: string) => {
        const probe = document.createElement('span');
        probe.style.backgroundColor = `var(${property})`;
        element.append(probe);
        const color = window.getComputedStyle(probe).backgroundColor;
        probe.remove();
        return color;
      };
      return {
        trailingHover: resolveBackground(
          '--kui-list-action-row-trailing-hover-background',
        ),
        neutralFill: resolveBackground('--kui-color-neutral-fill-normal'),
      };
    });
  const lightColors = await resolveListActionRowColors();
  expect(lightColors.trailingHover).toBe(lightColors.neutralFill);
  const themeButton = page.locator('[data-action="toggle-theme"]');
  await themeButton.click();
  const darkColors = await resolveListActionRowColors();
  expect(darkColors.trailingHover).toBe(darkColors.neutralFill);
  expect(darkColors.trailingHover).not.toBe(lightColors.trailingHover);
  await pressedTrailing.hover();
  await expect
    .poll(() =>
      pressedTrailing.evaluate(
        (element) => window.getComputedStyle(element).backgroundColor,
      ),
    )
    .toBe(darkColors.trailingHover);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-action-row-dark-hover-wide.png',
      fullPage: true,
    });
  await themeButton.click();
  await page.mouse.move(0, 0);

  const geometry = () =>
    demo.evaluate((node) => {
      const row = node.querySelector<HTMLElement>(
        '[data-demo-action-row="selected"]',
      )!;
      const parent = row.parentElement!;
      const primaryControl = row.querySelector<HTMLElement>(
        ':scope > .kui-list-action-row__primary',
      )!;
      const trailingControl = row.querySelector<HTMLElement>(
        ':scope > .kui-list-action-row__trailing-action',
      )!;
      const icon = row.querySelector<HTMLElement>(
        '.kui-list-action-row__icon',
      )!;
      const multilineRow = node.querySelector<HTMLElement>(
        '[data-demo-action-row="multiline"]',
      )!;
      const multilinePrimary = multilineRow.querySelector<HTMLElement>(
        ':scope > .kui-list-action-row__primary',
      )!;
      const multilineTrailing = multilineRow.querySelector<HTMLElement>(
        ':scope > .kui-list-action-row__trailing-action',
      )!;
      const longLabel = multilineRow.querySelector<HTMLElement>(
        '.kui-list-action-row__label',
      )!;
      const rowBox = row.getBoundingClientRect();
      const parentBox = parent.getBoundingClientRect();
      const primaryBox = primaryControl.getBoundingClientRect();
      const trailingBox = trailingControl.getBoundingClientRect();
      const iconBox = icon.getBoundingClientRect();
      const multilineRowBox = multilineRow.getBoundingClientRect();
      const multilinePrimaryBox = multilinePrimary.getBoundingClientRect();
      const multilineTrailingBox = multilineTrailing.getBoundingClientRect();
      const longLabelBox = longLabel.getBoundingClientRect();
      const parentStyle = window.getComputedStyle(parent);
      const direction = window.getComputedStyle(row).direction;
      const parentContentStart =
        direction === 'rtl'
          ? parentBox.right -
            parseFloat(parentStyle.borderRightWidth) -
            parseFloat(parentStyle.paddingRight)
          : parentBox.left +
            parseFloat(parentStyle.borderLeftWidth) +
            parseFloat(parentStyle.paddingLeft);
      const rowStart =
        direction === 'rtl'
          ? parentContentStart - rowBox.right
          : rowBox.left - parentContentStart;
      const iconStart =
        direction === 'rtl'
          ? rowBox.right - iconBox.right
          : iconBox.left - rowBox.left;
      const controlsOverlap = Math.max(
        0,
        Math.min(primaryBox.right, trailingBox.right) -
          Math.max(primaryBox.left, trailingBox.left),
      );
      return {
        rowStart,
        iconStart,
        rowHeight: rowBox.height,
        primaryWidth: primaryBox.width,
        primaryHeight: primaryBox.height,
        trailingWidth: trailingBox.width,
        trailingHeight: trailingBox.height,
        controlsOverlap,
        longLabelOverflow: longLabel.scrollWidth - longLabel.clientWidth,
        longLabelVerticalOverflow:
          longLabel.scrollHeight - longLabel.clientHeight,
        multilinePrimaryVerticalOverflow:
          multilinePrimary.scrollHeight - multilinePrimary.clientHeight,
        multilineRowVerticalOverflow:
          multilineRow.scrollHeight - multilineRow.clientHeight,
        longLabelTopInset: longLabelBox.top - multilinePrimaryBox.top,
        longLabelBottomInset: multilinePrimaryBox.bottom - longLabelBox.bottom,
        multilinePrimaryTopInset: multilinePrimaryBox.top - multilineRowBox.top,
        multilinePrimaryBottomInset:
          multilineRowBox.bottom - multilinePrimaryBox.bottom,
        multilineTrailingTopInset:
          multilineTrailingBox.top - multilineRowBox.top,
        multilineTrailingBottomInset:
          multilineRowBox.bottom - multilineTrailingBox.bottom,
        multilineRowHeight: multilineRowBox.height,
        multilinePrimaryHeight: multilinePrimaryBox.height,
        multilineTrailingHeight: multilineTrailingBox.height,
        horizontalOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
  const near = (name: string, actual: number, expected: number) =>
    expect(
      Math.abs(actual - expected),
      `${name}: ${actual}`,
    ).toBeLessThanOrEqual(1);
  const expectGeometry = (
    actual: Awaited<ReturnType<typeof geometry>>,
    scale: number,
  ) => {
    near('rowStart', actual.rowStart, 8 * scale);
    near('iconStart', actual.iconStart, 1 + 8 * scale);
    expect(actual.rowHeight).toBeGreaterThanOrEqual(44 * scale);
    expect(actual.primaryWidth).toBeGreaterThanOrEqual(44 * scale);
    expect(actual.primaryHeight).toBeGreaterThanOrEqual(44 * scale);
    expect(actual.trailingWidth).toBeGreaterThanOrEqual(44 * scale);
    expect(actual.trailingHeight).toBeGreaterThanOrEqual(44 * scale);
    expect(actual.controlsOverlap).toBe(0);
    expect(actual.longLabelOverflow).toBeLessThanOrEqual(1);
    expect(actual.longLabelVerticalOverflow).toBeLessThanOrEqual(1);
    expect(actual.multilinePrimaryVerticalOverflow).toBeLessThanOrEqual(1);
    expect(actual.multilineRowVerticalOverflow).toBeLessThanOrEqual(1);
    expect(actual.longLabelTopInset).toBeGreaterThanOrEqual(-1);
    expect(actual.longLabelBottomInset).toBeGreaterThanOrEqual(-1);
    expect(actual.multilinePrimaryTopInset).toBeGreaterThanOrEqual(-1);
    expect(actual.multilinePrimaryBottomInset).toBeGreaterThanOrEqual(-1);
    expect(actual.multilineTrailingTopInset).toBeGreaterThanOrEqual(-1);
    expect(actual.multilineTrailingBottomInset).toBeGreaterThanOrEqual(-1);
    near(
      'multiline primary stretch',
      actual.multilinePrimaryHeight,
      actual.multilineRowHeight,
    );
    near(
      'multiline trailing stretch',
      actual.multilineTrailingHeight,
      actual.multilineRowHeight,
    );
    expect(actual.horizontalOverflow).toBeLessThanOrEqual(1);
  };

  expectGeometry(await geometry(), 1);
  await demo.evaluate((node) => node.setAttribute('dir', 'rtl'));
  expectGeometry(await geometry(), 1);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-action-row-rtl-wide.png',
      fullPage: true,
    });
  await demo.evaluate((node) => node.removeAttribute('dir'));

  await page.setViewportSize({ width: 390, height: 844 });
  await demo.scrollIntoViewIfNeeded();
  expectGeometry(await geometry(), 1);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-action-row-narrow.png',
      fullPage: true,
    });

  await page.setViewportSize({ width: 720, height: 900 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  await demo.scrollIntoViewIfNeeded();
  expectGeometry(await geometry(), 2);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/list-action-row-zoom-200.png',
      fullPage: true,
    });
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(selectedRow).toHaveCSS('outline-style', 'solid');
    await expect(selectedRow).toHaveCSS('outline-width', '1px');
    await page.screenshot({
      path: 'test-results/list-action-row-forced-colors.png',
      fullPage: true,
    });
    await page.emulateMedia({ forcedColors: 'none' });
  }
});

test('composes one truthful production disclosure in the menu', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 820 });
  await page.goto('/?component=list');
  const menu = page.locator('[data-demo="list"]');
  const toggle = menu.getByRole('button', { name: 'Tools' });
  const panel = menu.locator('#menu-tools-content');
  const arrow = toggle.locator('[data-component="disclosure-arrow"]');
  const arrowGeometry = () =>
    arrow.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const owner = element.closest('button')!.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      const transform = new DOMMatrixReadOnly(style.transform);
      return {
        height: bounds.height,
        insideOwner:
          bounds.left >= owner.left &&
          bounds.right <= owner.right &&
          bounds.top >= owner.top &&
          bounds.bottom <= owner.bottom,
        transform: [transform.a, transform.b, transform.c, transform.d].map(
          (value) => Math.round(value),
        ),
        transitionDuration: style.transitionDuration,
        width: bounds.width,
      };
    });

  await expect(menu.locator('[data-component="disclosure-arrow"]')).toHaveCount(
    1,
  );
  await expect(
    menu.locator('[data-item-id="projects"] .kui-list-item__trailing'),
  ).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveAttribute('aria-controls', 'menu-tools-content');
  await expect(arrow).toHaveAttribute('data-open', 'true');
  await expect(arrow).toHaveAttribute('data-direction', 'down');
  await expect(panel).toBeVisible();
  const openGeometry = await arrowGeometry();
  expect(openGeometry).toMatchObject({
    height: 18,
    insideOwner: true,
    transform: [0, 1, -1, 0],
    width: 18,
  });
  expect(openGeometry.transitionDuration).not.toBe('0s');
  const originalArrow = await arrow.elementHandle();
  if (!originalArrow)
    throw new Error('Expected the menu disclosure arrow to be attached');
  if (browserName === 'chromium')
    await menu.screenshot({
      path: 'test-results/menu-disclosure-wide-open.png',
    });

  await toggle.press('Enter');
  await expect(menu.getByRole('button', { name: 'Tools' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(arrow).toHaveAttribute('data-open', 'false');
  await expect(arrow).toHaveAttribute('data-direction', 'right');
  await expect(panel).toBeHidden();
  await expect(page.locator('.catalog-log')).toHaveText('Tools closed');
  expect(
    await arrow.evaluate((node, original) => node === original, originalArrow),
  ).toBe(true);
  await expect
    .poll(async () => (await arrowGeometry()).transform)
    .toEqual([1, 0, 0, 1]);
  expect(await arrowGeometry()).toMatchObject({
    height: 18,
    insideOwner: true,
    width: 18,
  });
  if (browserName === 'chromium')
    await menu.screenshot({
      path: 'test-results/menu-disclosure-wide-closed.png',
    });

  await toggle.press('Space');
  await expect(menu.getByRole('button', { name: 'Tools' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(arrow).toHaveAttribute('data-open', 'true');
  await expect(panel).toBeVisible();
  await expect(page.locator('.catalog-log')).toHaveText('Tools opened');
  await expect
    .poll(async () => (await arrowGeometry()).transform)
    .toEqual([0, 1, -1, 0]);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    parseFloat((await arrowGeometry()).transitionDuration),
  ).toBeLessThanOrEqual(0.001);
  await menu.evaluate((element) => element.setAttribute('dir', 'rtl'));
  expect((await arrowGeometry()).insideOwner).toBe(true);
  await menu.evaluate((element) => element.removeAttribute('dir'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(toggle).toBeVisible();
  expect((await arrowGeometry()).insideOwner).toBe(true);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
  if (browserName === 'chromium')
    await menu.screenshot({
      path: 'test-results/menu-disclosure-narrow-open.png',
    });

  await page.setViewportSize({ width: 720, height: 960 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  expect(await arrowGeometry()).toMatchObject({
    height: 36,
    insideOwner: true,
    transform: [0, 1, -1, 0],
    width: 36,
  });
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
  if (browserName === 'chromium')
    await menu.screenshot({
      path: 'test-results/menu-disclosure-zoom-200.png',
    });
});

test('matches shared menu, content-item, and toolbar geometry', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=list');
  const menu = page.locator('[data-demo="list"]');
  const paneGeometry = () =>
    menu.evaluate((node) => {
      const contentElement = node.querySelector<HTMLElement>(
        '.kui-pane__content > [data-component="list"]',
      )!;
      const content = contentElement.getBoundingClientRect();
      const toolbar = node
        .querySelector<HTMLElement>('.kui-pane__footer .kui-toolbar')!
        .getBoundingClientRect();
      const direction = window.getComputedStyle(node).direction;
      const start = (container: DOMRect, item: DOMRect) =>
        direction === 'rtl'
          ? container.right - item.right
          : item.left - container.left;
      const end = (container: DOMRect, item: DOMRect) =>
        direction === 'rtl'
          ? item.left - container.left
          : container.right - item.right;
      const action = node
        .querySelector<HTMLElement>('.kui-list-header button')!
        .getBoundingClientRect();
      const row = node
        .querySelector<HTMLElement>('[data-item-id="projects"]')!
        .getBoundingClientRect();
      const rowLabel = node
        .querySelector<HTMLElement>(
          '[data-item-id="projects"] .kui-list-item__label',
        )!
        .getBoundingClientRect();
      const rowIcon = node
        .querySelector<HTMLElement>(
          '[data-item-id="projects"] .kui-list-item__icon',
        )!
        .getBoundingClientRect();
      const trailing = node
        .querySelector<HTMLElement>(
          '[data-item-id="inbox"] .kui-list-item__trailing',
        )!
        .getBoundingClientRect();
      const iconlessLabel = node
        .querySelector<HTMLElement>(
          '[data-item-id="drafts"] .kui-list-item__label',
        )!
        .getBoundingClientRect();
      const sectionLabelElement = contentElement.querySelector<HTMLElement>(
        '.kui-list-header h2',
      )!;
      const sectionLabel = sectionLabelElement.getBoundingClientRect();
      const sectionLabelStyle = window.getComputedStyle(sectionLabelElement);
      const surfaceElement = node.querySelector<HTMLElement>(
        '[data-content-item]',
      )!;
      const surface = surfaceElement.getBoundingClientRect();
      const surfaceLabel = node
        .querySelector<HTMLElement>('[data-content-item] strong')!
        .getBoundingClientRect();
      const toggleLayer = node
        .querySelector<HTMLElement>('.kui-list-header__action-layer')!
        .getBoundingClientRect();
      const toggleArrow = node
        .querySelector<HTMLElement>(
          '.kui-list-header__action-layer [data-component="disclosure-arrow"]',
        )!
        .getBoundingClientRect();
      const toolbarText = node
        .querySelector<HTMLElement>('.kui-pane__footer .kui-toolbar-text')!
        .getBoundingClientRect();
      const toolbarAction = node
        .querySelector<HTMLElement>(
          '.kui-pane__footer .kui-toolbar__trailing .kui-toolbar-control-group',
        )!
        .getBoundingClientRect();
      return {
        contentGap: parseFloat(window.getComputedStyle(contentElement).rowGap),
        list: (() => {
          const style = window.getComputedStyle(contentElement);
          return {
            alignItems: style.alignItems,
            display: style.display,
            dividerSides: contentElement.getAttribute('divider-sides'),
            flex: style.flex,
            overflowY: style.overflowY,
          };
        })(),
        rowStart: start(content, row),
        rowEnd: end(content, row),
        rowHeight: row.height,
        plainStart: start(content, iconlessLabel),
        sectionStart:
          start(content, sectionLabel) +
          parseFloat(sectionLabelStyle.borderInlineStartWidth) +
          parseFloat(sectionLabelStyle.paddingInlineStart),
        surfaceStart: start(content, surface),
        surfaceContentStart: start(content, surfaceLabel),
        surfacePadding: parseFloat(
          window.getComputedStyle(surfaceElement).paddingLeft,
        ),
        surfaceBorder: parseFloat(
          window.getComputedStyle(surfaceElement).borderLeftWidth,
        ),
        iconStart: start(content, rowIcon),
        iconWidth: rowIcon.width,
        iconLabelStart: start(content, rowLabel),
        trailingEnd: end(content, trailing),
        headerActionEnd: end(content, action),
        headerActionWidth: action.width,
        headerActionHeight: action.height,
        toggleArrowEnd: end(content, toggleArrow),
        toggleLayerWidth: toggleLayer.width,
        toggleLayerHeight: toggleLayer.height,
        toolbarTextStart: start(toolbar, toolbarText),
        toolbarActionEnd: end(toolbar, toolbarAction),
        toolbarActionWidth: toolbarAction.width,
        toolbarActionHeight: toolbarAction.height,
      };
    });
  const near = (name: string, actual: number, expected: number) =>
    expect(
      Math.abs(actual - expected),
      `${name}: ${actual}`,
    ).toBeLessThanOrEqual(1);
  const expectPaneGeometry = (
    geometry: Awaited<ReturnType<typeof paneGeometry>>,
  ) => {
    expect(geometry.list).toEqual({
      alignItems: 'stretch',
      display: 'flex',
      // The standalone list card has no neighbor, so no side divider.
      dividerSides: null,
      flex: '1 1 auto',
      overflowY: 'auto',
    });
    near('contentGap', geometry.contentGap, 24);
    for (const name of [
      'rowStart',
      'rowEnd',
      'surfaceStart',
      'toolbarActionEnd',
      // KF-78N7HE: the bordered ListHeader action ends on the rows' outer edge.
      'headerActionEnd',
    ] as const)
      near(name, geometry[name], 8);
    for (const name of [
      'plainStart',
      'sectionStart',
      'surfaceContentStart',
      'iconStart',
      'trailingEnd',
      // KF-HZKKK9: the borderless disclosure arrow ends on the rows' nested
      // trailing content edge (border + padding), like a row's trailing icon.
      'toggleArrowEnd',
    ] as const)
      near(name, geometry[name], 17);
    near('toolbarTextStart', geometry.toolbarTextStart, 8);
    near('iconLabelStart', geometry.iconLabelStart, 43);
    near('iconWidth', geometry.iconWidth, 18);
    near('surfacePadding', geometry.surfacePadding, 8);
    near('surfaceBorder', geometry.surfaceBorder, 1);
    for (const name of ['toolbarActionWidth', 'toolbarActionHeight'] as const)
      near(name, geometry[name], 44);
    // The ListHeader action is a fitted square (18px icon + 8px padding + 1px
    // border each side = 36px), not the toolbar control group's 44px.
    for (const name of ['headerActionWidth', 'headerActionHeight'] as const)
      near(name, geometry[name], 36);
    near('toggleLayerWidth', geometry.toggleLayerWidth, 18);
    near('toggleLayerHeight', geometry.toggleLayerHeight, 24);
    expect(geometry.rowHeight).toBeGreaterThanOrEqual(44);
  };
  const baseline = await paneGeometry();
  expectPaneGeometry(baseline);
  await menu.locator('[data-item-id="projects"]').hover();
  expect(await paneGeometry()).toEqual(baseline);
  await menu.locator('[data-item-id="drafts"]').focus();
  expect(await paneGeometry()).toEqual(baseline);
  if (browserName === 'chromium') {
    await menu.screenshot({
      path: 'test-results/pane-content-geometry-wide.png',
    });
    await page.locator('[data-catalog-related]').screenshot({
      path: 'test-results/related-components-selector-wide.png',
    });
    await page.setViewportSize({ width: 390, height: 844 });
    expectPaneGeometry(await paneGeometry());
    await menu.screenshot({
      path: 'test-results/pane-content-geometry-narrow.png',
    });
    await page.locator('[data-catalog-related]').screenshot({
      path: 'test-results/related-components-selector-narrow.png',
    });
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await menu.evaluate((node) => node.setAttribute('dir', 'rtl'));
  expectPaneGeometry(await paneGeometry());
  await menu.evaluate((node) => node.removeAttribute('dir'));

  await page.goto('/?component=toolbar-control-group');
  const demo = page.getByRole('region', { name: 'ToolbarControlGroup Demo' });
  await expect(page.locator('.kui-popup-menu').first()).toBeAttached();
  await expect(demo.locator('.kui-list-header__title > .kui-text')).toHaveText([
    'Icon Tile Tones',
    'Shape',
    'Corner Count',
    'Segmented Choices',
    'Popup Menu',
    'Popup Menu (Icon Only)',
    'Action Link',
    'Button Group',
    'Select Beside Actions',
    'Single Button',
    'Busy Action',
    'Borderless Group',
    'Push Button, Resting',
    'Push Button, Pressed',
    'Pop Selected Tone',
    'Icon-State Toggle',
    'Dark Group',
    'Glass Material',
    'Compact Mixed Controls',
    'Avatar Profile',
    'Avatar Selection',
    'Collapsible Search',
    'Wrapping Zone Sizing',
    'Centered Actions',
  ]);
  const groups = demo.locator('[data-component="toolbar-control-group"]');
  const expectedGroupCount = 36;
  await expect(groups).toHaveCount(expectedGroupCount);
  const standardGroups = demo.locator(
    '[data-component="toolbar-control-group"]:not([data-size="compact"])',
  );
  const heights = await standardGroups.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().height),
  );
  expect(new Set(heights).size).toBe(1);
  const compact = demo.getByRole('group', { name: 'Compact Formatting' });
  await expect(compact).toHaveAttribute('data-content', 'mixed');
  expect(
    Math.round(
      await compact.evaluate((node) => node.getBoundingClientRect().height),
    ),
  ).toBe(34);
  const compactSpacing = await compact.evaluate((node) => {
    const button = node
      .querySelector(':scope > button')!
      .getBoundingClientRect();
    const dropdown = node
      .querySelector(':scope > .kui-popup-menu')!
      .getBoundingClientRect();
    const group = node.getBoundingClientRect();
    const buttonStyle = window.getComputedStyle(
      node.querySelector(':scope > button')!,
    );
    const dropdownStyle = window.getComputedStyle(
      node.querySelector(':scope > .kui-popup-menu')!,
    );
    return {
      gap: dropdown.left - button.right,
      declaredGap: window.getComputedStyle(node).gap,
      paddingInline: buttonStyle.paddingInlineStart,
      separatorWidth: dropdownStyle.borderInlineStartWidth,
      selectedTop: button.top - group.top,
      selectedBottom: group.bottom - button.bottom,
      selectedBackground: buttonStyle.backgroundColor,
      selectedShadow: buttonStyle.boxShadow,
    };
  });
  // Compact mixed groups declare a 4px gap that their PopupMenu / wa-button
  // children offset with -2px margins, so the rendered gap stays closed.
  expect(compactSpacing.declaredGap).toBe('4px');
  // Sub-pixel tolerance: Linux Firefox measured 0.0000153px here.
  expect(compactSpacing.gap).toBeLessThanOrEqual(0.01);
  expect(compactSpacing.paddingInline).toBe('8px');
  expect(compactSpacing.separatorWidth).toBe('0px');
  expect(Math.abs(compactSpacing.selectedTop)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(compactSpacing.selectedBottom)).toBeLessThanOrEqual(0.5);
  expect(compactSpacing.selectedBackground).toBe('rgb(255, 255, 255)');
  expect(compactSpacing.selectedShadow).not.toBe('none');
  await expect(
    demo.getByRole('group', { name: 'Profile', exact: true }),
  ).toHaveAttribute('data-scrim', 'true');
  const singleAvatar = demo.getByRole('group', {
    name: 'Profile',
    exact: true,
  });
  await expect(singleAvatar.locator('img')).toHaveCount(0);
  await expect(singleAvatar).toHaveCSS('background-size', 'contain');
  expect(
    await singleAvatar.evaluate(
      (node) => window.getComputedStyle(node).backgroundImage,
    ),
  ).toContain('logo');
  await expect(singleAvatar.getByRole('button')).toHaveCSS(
    'background-image',
    'none',
  );
  const avatarChoices = demo.getByRole('group', { name: 'Profile View' });
  const primaryAvatar = avatarChoices.getByRole('button', {
    name: 'Primary Profile',
  });
  const secondaryAvatar = avatarChoices.getByRole('button', {
    name: 'Secondary Profile',
  });
  await expect(avatarChoices).toHaveCSS('background-image', 'none');
  expect(
    await primaryAvatar.evaluate(
      (node) => window.getComputedStyle(node).backgroundImage,
    ),
  ).toContain('logo');
  await expect(secondaryAvatar).toHaveCSS('background-image', 'none');
  await secondaryAvatar.click();
  await expect(secondaryAvatar).toHaveAttribute('aria-pressed', 'true');
  expect(
    await secondaryAvatar.evaluate(
      (node) => window.getComputedStyle(node).backgroundImage,
    ),
  ).toContain('logo');
  await expect(primaryAvatar).toHaveCSS('background-image', 'none');
  await demo.getByRole('button', { name: 'Columns View' }).click();
  await expect(
    demo.getByRole('button', { name: 'Columns View' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(demo.getByRole('button', { name: 'Columns View' })).toHaveCSS(
    'color',
    'rgb(12, 98, 243)',
  );
  const dropdown = demo.locator('.kui-popup-menu').first();
  const dropdownItems = dropdown.locator('.kui-popup-menu__item');
  await expect(dropdown).toHaveAttribute('data-morph-skip-children', '');
  await expect(dropdownItems).toHaveCount(2);
  const originalFirstItem = await dropdownItems.first().elementHandle();
  const originalLastItem = await dropdownItems.last().elementHandle();
  expect(originalFirstItem).not.toBeNull();
  expect(originalLastItem).not.toBeNull();
  await expect(dropdownItems.first()).toBeHidden();
  await demo
    .locator('.kui-popup-menu__trigger')
    .filter({ hasText: 'Sort Tickets' })
    .click();
  await expect(dropdownItems.first()).toBeVisible();
  await dropdownItems.filter({ hasText: 'Priority' }).click();
  await expect(page.locator('.catalog-log')).toHaveText('Sorted by priority');
  await expect(dropdownItems.first()).toBeHidden();
  expect(
    await dropdownItems
      .first()
      .evaluate((node, original) => node === original, originalFirstItem),
  ).toBe(true);
  expect(
    await dropdownItems
      .last()
      .evaluate((node, original) => node === original, originalLastItem),
  ).toBe(true);
  await expect(
    demo.getByRole('button', { name: 'Pressed Comparison' }).locator('..'),
  ).toHaveCSS('background-color', 'rgb(72, 72, 74)');
  await expect(demo.getByRole('group', { name: 'Dark Navigation' })).toHaveCSS(
    'border-color',
    'rgb(53, 53, 54)',
  );
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/toolbar-control-groups-wide.png',
      fullPage: true,
    });
  if (browserName === 'chromium') {
    await compact.screenshot({
      path: 'test-results/toolbar-control-group-compact-mixed.png',
    });
    await demo
      .getByRole('group', { name: 'Profile', exact: true })
      .screenshot({ path: 'test-results/toolbar-control-group-avatar.png' });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(groups).toHaveCount(expectedGroupCount);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/toolbar-control-groups-narrow.png',
      fullPage: true,
    });
});

test('expands and collapses the ToolbarControlGroup collapsible search without stretching the group', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/?component=toolbar-control-group');
  const group = page
    .locator('[data-demo-section="toolbar-group-search"]')
    .locator('[data-component="toolbar-control-group"]');
  const field = group.locator('.kui-search-field');
  const groupHeight = () =>
    group.evaluate((node) => Math.round(node.getBoundingClientRect().height));

  await page.getByRole('button', { name: 'Rounded' }).click();
  await expect(group).toHaveCSS('border-radius', '12px');
  await expect(field).toHaveCSS('border-radius', '10px');
  await expect(field.locator('.kui-search-field__expand')).toHaveCSS(
    'border-radius',
    '10px',
  );

  // Collapsed: one iconic control at the toolbar-control height (not a tall box).
  await expect(field).toHaveAttribute('data-expanded', 'false');
  await expect(group.locator('.kui-search-field__editor')).toBeHidden();
  expect(await groupHeight()).toBeLessThanOrEqual(48);

  // Activating the iconic control expands the editor in place; the group stays a
  // single toolbar row (the group's row-oriented flex-basis must not size its
  // height in the demo's column layout).
  await group.locator('.kui-search-field__expand').click();
  await expect(field).toHaveAttribute('data-expanded', 'true');
  await expect(group.locator('.kui-search-field__editor')).toBeVisible();
  expect(await groupHeight()).toBeLessThanOrEqual(48);
  await expect(field).toHaveCSS('border-radius', '10px');
  if (browserName === 'chromium')
    await group.screenshot({
      path: 'test-results/toolbar-control-group-rounded-search.png',
    });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(group.locator('.kui-search-field__editor')).toBeVisible();
  await expect
    .poll(() =>
      group.evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= window.innerWidth;
      }),
    )
    .toBe(true);
  if (browserName === 'chromium')
    await group.screenshot({
      path: 'test-results/toolbar-control-group-search-narrow.png',
    });
  await group.locator('.kui-search-field__editor').blur();
  await expect(field).toHaveAttribute('data-expanded', 'false');
  await expect(group.locator('.kui-search-field__editor')).toBeHidden();
});

test('intrinsically sizes popup, compact mixed, and catalog dropdown content across group shapes', async ({
  page,
  browserName,
}) => {
  await page.goto('/?component=toolbar-control-group');
  await expect(page.locator('.kui-popup-menu').first()).toBeAttached();
  const demo = page.getByRole('region', { name: 'ToolbarControlGroup Demo' });
  const group = demo.getByRole('group', { name: 'Compact Formatting' });

  const expectTriggerContentContained = async (
    trigger: Locator,
    contentSelector: string,
  ) => {
    const measured = await trigger.evaluate((node, selector) => {
      const group = node.closest('.kui-toolbar-control-group')!;
      const base = node;
      const caret = node.querySelector('.kui-popup-menu__caret')!;
      const content = node.querySelector(selector)!;
      const bounds = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width };
      };
      return {
        group: bounds(group),
        trigger: bounds(node),
        base: bounds(base),
        caret: bounds(caret),
        content: bounds(content),
      };
    }, contentSelector);
    expect(measured.content.width).toBeGreaterThan(0);
    expect(measured.caret.width).toBeGreaterThan(0);
    for (const part of ['trigger', 'base', 'content', 'caret'] as const) {
      expect(measured[part].left).toBeGreaterThanOrEqual(
        measured.group.left - 0.5,
      );
      expect(measured[part].right).toBeLessThanOrEqual(
        measured.group.right + 0.5,
      );
    }
  };

  const popupTrigger = demo
    .locator('.kui-popup-menu__trigger')
    .filter({ hasText: 'Sort Tickets' });
  const relatedTrigger = page
    .locator('[data-catalog-related]')
    .locator('.kui-popup-menu__trigger');
  await expectTriggerContentContained(
    popupTrigger,
    '[data-lucide="arrow-down-a-z"]',
  );
  await expectTriggerContentContained(relatedTrigger, 'span');
  await popupTrigger
    .locator('xpath=ancestor::*[@data-catalog-example]')
    .screenshot({
      path: `test-results/toolbar-control-group-popup-${browserName}.png`,
    });
  await page
    .locator('[data-catalog-related]')
    .locator('xpath=ancestor::*[@data-component="toolbar-control-group"]')
    .screenshot({
      path: `test-results/related-components-selector-${browserName}.png`,
    });

  const geometry = () =>
    group.evaluate((node) => {
      const selected = node.querySelector(':scope > button')!;
      const dropdown = node.querySelector(':scope > .kui-popup-menu')!;
      const trigger = dropdown.querySelector('.kui-popup-menu__trigger')!;
      const base = trigger;
      const caret = trigger.querySelector('.kui-popup-menu__caret')!;
      const bounds = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      };
      return {
        group: bounds(node),
        selected: bounds(selected),
        dropdown: bounds(dropdown),
        trigger: bounds(trigger),
        base: {
          ...bounds(base),
          paddingInlineStart: window.getComputedStyle(base).paddingInlineStart,
          paddingInlineEnd: window.getComputedStyle(base).paddingInlineEnd,
        },
        caret: bounds(caret),
      };
    });

  for (const shape of ['Pill', 'Rounded']) {
    await demo.getByRole('button', { name: shape, exact: true }).click();
    const measured = await geometry();
    // The 4px compact gap minus the dropdown's -2px margin: the dropdown now
    // abuts the selected native segment instead of overlapping it by 2px.
    expect(measured.dropdown.left - measured.selected.right).toBeCloseTo(0, 1);
    expect(measured.trigger.left).toBeCloseTo(measured.dropdown.left, 1);
    expect(measured.base.paddingInlineStart).toBe('8px');
    expect(measured.base.paddingInlineEnd).toBe('8px');
    expect(measured.caret.left).toBeGreaterThan(measured.trigger.left);
    expect(measured.caret.right).toBeLessThanOrEqual(measured.group.right - 1);
    // The compact mixed -2px margin lets the trailing trigger (and its hover
    // pill) reach the group's outer border, but never past it.
    expect(measured.trigger.right).toBeLessThanOrEqual(
      measured.group.right + 0.5,
    );
    await group.screenshot({
      path: `test-results/toolbar-control-group-compact-${browserName}-${shape.toLowerCase()}.png`,
    });
    if (browserName === 'chromium' && shape === 'Pill')
      await group
        .locator('xpath=ancestor::*[@data-catalog-example]')
        .screenshot({
          path: 'test-results/toolbar-control-group-compact-example.png',
        });
  }

  if (browserName === 'chromium') {
    await page.setViewportSize({ width: 390, height: 844 });
    await expectTriggerContentContained(
      popupTrigger,
      '[data-lucide="arrow-down-a-z"]',
    );
    await expectTriggerContentContained(relatedTrigger, 'span');
    await group.locator('xpath=ancestor::*[@data-catalog-example]').screenshot({
      path: 'test-results/toolbar-control-group-compact-narrow.png',
    });
    await popupTrigger
      .locator('xpath=ancestor::*[@data-catalog-example]')
      .screenshot({
        path: 'test-results/toolbar-control-group-popup-narrow.png',
      });
    await page
      .locator('[data-catalog-related]')
      .locator('xpath=ancestor::*[@data-component="toolbar-control-group"]')
      .screenshot({
        path: 'test-results/related-components-selector-narrow.png',
      });
  }
});

test('keeps slide-motion ResizableRegion content at the live width during a pointer drag', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=resize');
  const region = page.locator(
    '[data-demo="resize"] [data-component="resizable-region"][data-region-id="catalog-panel"]',
  );
  const handle = region.locator('[data-kui-resize-handle]');
  const size = page.locator('[data-region-size]');
  await expect(region).toHaveAttribute('data-collapse-motion', 'slide');
  const widths = () =>
    region.evaluate((element) => {
      const content = element.querySelector<HTMLElement>(
        ':scope > .kui-resizable-region__content',
      )!;
      return {
        content: content.getBoundingClientRect().width,
        region: element.getBoundingClientRect().width,
        resizing: element.dataset.resizing ?? null,
      };
    });
  const drag = async (deltas: readonly number[]) => {
    const bounds = (await handle.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    const samples = [];
    for (const delta of deltas) {
      await page.mouse.move(x + delta, y, { steps: 3 });
      samples.push(await widths());
    }
    await page.mouse.up();
    return samples;
  };

  const start = (await widths()).region;
  // Grow, then shrink below the starting width, sampling before release.
  const samples = await drag([48, 96, -40]);
  expect(samples.map(({ resizing }) => resizing)).toEqual([
    'true',
    'true',
    'true',
  ]);
  for (const [index, delta] of [48, 96, -40].entries()) {
    const sample = samples[index]!;
    expect(Math.abs(sample.region - (start + delta))).toBeLessThanOrEqual(1);
    expect(Math.abs(sample.content - sample.region)).toBeLessThanOrEqual(1);
  }
  await expect(size).toHaveText(`${start - 40}px`);
  const committed = await widths();
  expect(Math.abs(committed.content - committed.region)).toBeLessThanOrEqual(1);

  // A region that reaches an unsafe screen edge (as a SplitView list does)
  // grows by the edge extent; its content grows with it mid-drag.
  await region.evaluate((element) =>
    element.style.setProperty('--kui-resizable-region-edge-extent', '24px'),
  );
  const extentStart = (await widths()).region;
  const [extended] = await drag([60]);
  expect(Math.abs(extended!.region - (extentStart + 60))).toBeLessThanOrEqual(
    1,
  );
  expect(Math.abs(extended!.content - extended!.region)).toBeLessThanOrEqual(1);
  await region.evaluate((element) =>
    element.style.removeProperty('--kui-resizable-region-edge-extent'),
  );

  // The slide still reads as a slide after a live resize: collapsing snaps the
  // track to zero while the content keeps the resized expanded width and
  // translates out on its transform transition.
  const expanded = (await widths()).content;
  const collapse = await region.evaluate((element) => {
    element.dataset.collapsed = 'true';
    element.style.setProperty('--kui-resizable-region-size', '0px');
    const content = element.querySelector<HTMLElement>(
      ':scope > .kui-resizable-region__content',
    )!;
    const style = window.getComputedStyle(content);
    return {
      contentWidth: parseFloat(style.width),
      regionWidth: element.getBoundingClientRect().width,
      transitionProperty: style.transitionProperty,
      transform: style.transform,
    };
  });
  expect(collapse.regionWidth).toBe(0);
  expect(Math.abs(collapse.contentWidth - expanded)).toBeLessThanOrEqual(1);
  expect(collapse.transitionProperty).toContain('transform');
  expect(collapse.transform).not.toBe('none');
});

test('renders the Hot Sheet split treatment on ResizableRegion', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=resize');
  const shell = page.locator(
    '[data-demo="resize"] [data-catalog-example-viewport]:has([data-region-id="catalog-panel"])',
  );
  const region = page.locator(
    '[data-component="resizable-region"][data-region-id="catalog-panel"]',
  );
  const handle = region.locator('[data-kui-resize-handle]');
  const iconLayer = handle.locator('.kui-resizable-region__handle-icon');
  const grip = iconLayer.locator('svg');
  const size = page.locator('[data-region-size]');
  const responsiveGeometry = () =>
    shell.evaluate((element) => {
      const regionElement = element.querySelector<HTMLElement>(
        '[data-component="resizable-region"]',
      )!;
      const panelElement = regionElement.querySelector<HTMLElement>(
        '.kui-resizable-region__content > .kui-pane',
      )!;
      const committedElement =
        document.querySelector<HTMLElement>('[data-region-size]')!;
      const statusElement = committedElement.closest<HTMLElement>(
        '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer [data-component="row"]',
      )!;
      const handleElement = element.querySelector<HTMLElement>(
        '[data-kui-resize-handle]',
      )!;
      const shellRect = element.getBoundingClientRect();
      const regionRect = regionElement.getBoundingClientRect();
      const panelRect = panelElement.getBoundingClientRect();
      const committedRect = committedElement.getBoundingClientRect();
      const statusRect = statusElement.getBoundingClientRect();
      const handleRect = handleElement.getBoundingClientRect();
      const contains = (outer: DOMRect, inner: DOMRect) =>
        inner.left >= outer.left - 1 &&
        inner.right <= outer.right + 1 &&
        inner.top >= outer.top - 1 &&
        inner.bottom <= outer.bottom + 1;
      const textFits = (container: HTMLElement) => {
        const containerRect = container.getBoundingClientRect();
        return [
          ...container.querySelectorAll<HTMLElement>('strong, span'),
        ].every((child) =>
          contains(containerRect, child.getBoundingClientRect()),
        );
      };
      return {
        committedFitsFooter: contains(statusRect, committedRect),
        committedInFooter:
          committedElement.closest(
            '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"] > .kui-pane__footer [data-component="row"]',
          ) === statusElement,
        documentOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        handleInsideShell: contains(shellRect, handleRect),
        panelFillsRegion:
          Math.abs(panelRect.top - regionRect.top) <= 1 &&
          Math.abs(panelRect.bottom - regionRect.bottom) <= 1,
        // The region spans the frame's full inner height (1px frame border).
        regionFillsShell:
          Math.abs(regionRect.top - shellRect.top) <= 2 &&
          Math.abs(regionRect.bottom - shellRect.bottom) <= 2,
        panelTextFits: textFits(panelElement),
        shellClientWidth: element.clientWidth,
        shellScrollWidth: element.scrollWidth,
      };
    });
  await expect(iconLayer).toHaveAttribute('aria-hidden', 'true');
  await expect(grip).toHaveAttribute('data-lucide', 'custom-resize-handle');
  await expect(grip).toHaveAttribute('aria-hidden', 'true');
  await expect(handle).toHaveAttribute('role', 'separator');
  await expect(handle).toHaveAttribute('aria-label', 'Resize Catalog Panel');
  const separator = await handle.evaluate((element) => {
    const style = window.getComputedStyle(element, '::before');
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(--kui-color-neutral-border-normal)';
    element.append(probe);
    const tokenColor = window.getComputedStyle(probe).backgroundColor;
    probe.remove();
    return {
      width: style.width,
      background: style.backgroundColor,
      tokenColor,
    };
  });
  expect(separator.width).toBe('1px');
  expect(separator.background).toBe(separator.tokenColor);
  expect(separator.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(await responsiveGeometry()).toMatchObject({
    committedFitsFooter: true,
    committedInFooter: true,
    documentOverflow: 0,
    handleInsideShell: true,
    panelFillsRegion: true,
    regionFillsShell: true,
    panelTextFits: true,
  });
  await expect(iconLayer).toHaveCSS('opacity', '0');
  await handle.hover();
  await expect(iconLayer).toHaveCSS('opacity', '1');
  await handle.focus();
  await handle.press('End');
  await expect(size).toHaveText('420px');
  await handle.press('Home');
  await expect(size).toHaveText('180px');
  await handle.press('ArrowRight');
  await expect(size).toHaveText('196px');
  const handleBounds = await handle.boundingBox();
  expect(handleBounds).not.toBeNull();
  await page.mouse.move(
    handleBounds!.x + handleBounds!.width / 2,
    handleBounds!.y + handleBounds!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    handleBounds!.x + handleBounds!.width / 2 + 40,
    handleBounds!.y + handleBounds!.height / 2,
  );
  await page.mouse.up();
  await expect(size).toHaveText('236px');

  await region.evaluate((element) =>
    element.style.setProperty(
      '--kui-resizable-region-separator-color',
      '#7540a8',
    ),
  );
  await expect
    .poll(() =>
      handle.evaluate(
        (element) =>
          window.getComputedStyle(element, '::before').backgroundColor,
      ),
    )
    .toBe('rgb(117, 64, 168)');
  await region.evaluate((element) =>
    element.style.removeProperty('--kui-resizable-region-separator-color'),
  );
  if (browserName === 'chromium') {
    await handle.hover();
    await page.screenshot({
      path: 'test-results/resizable-region-layout-after-wide.png',
      fullPage: true,
    });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await handle.hover();
  const lightNarrow = await responsiveGeometry();
  expect(lightNarrow).toMatchObject({
    committedFitsFooter: true,
    committedInFooter: true,
    documentOverflow: 0,
    handleInsideShell: true,
    panelFillsRegion: true,
    regionFillsShell: true,
    panelTextFits: true,
  });
  expect(lightNarrow.shellScrollWidth).toBeLessThanOrEqual(
    lightNarrow.shellClientWidth + 1,
  );
  const overlayGeometry = await shell.evaluate((element) => {
    element.style.position = 'relative';
    const region = element.querySelector<HTMLElement>(
        '[data-component="resizable-region"]',
      )!,
      content = region.querySelector<HTMLElement>(
        '.kui-resizable-region__content',
      )!;
    region.dataset.presentation = 'overlay';
    region.style.setProperty('--kui-resizable-region-size', '352px');
    region.style.setProperty('--kui-resizable-region-expanded-size', '352px');
    const regionRect = region.getBoundingClientRect(),
      contentRect = content.getBoundingClientRect();
    return {
      contentInsideRegion:
        contentRect.left >= regionRect.left - 1 &&
        contentRect.right <= regionRect.right + 1,
      contentWidth: contentRect.width,
      regionWidth: regionRect.width,
      viewportWidth: window.innerWidth,
    };
  });
  expect(overlayGeometry).toMatchObject({
    contentInsideRegion: true,
    contentWidth: overlayGeometry.regionWidth,
    viewportWidth: 390,
  });
  expect(overlayGeometry.regionWidth).toBeLessThanOrEqual(390 * 0.85 + 1);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/resizable-region-overlay-narrow.png',
      fullPage: true,
    });
  await region.evaluate((element) => {
    element.dataset.presentation = 'inline';
    element.style.removeProperty('--kui-resizable-region-size');
    element.style.removeProperty('--kui-resizable-region-expanded-size');
  });
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/resizable-region-layout-light-narrow.png',
      fullPage: true,
    });

  await page.locator('[data-action="toggle-theme"]').click();
  await handle.hover();
  expect(await responsiveGeometry()).toMatchObject({
    committedFitsFooter: true,
    committedInFooter: true,
    documentOverflow: 0,
    handleInsideShell: true,
    panelFillsRegion: true,
    regionFillsShell: true,
    panelTextFits: true,
  });
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/resizable-region-layout-dark-narrow.png',
      fullPage: true,
    });

  await handle.focus();
  await handle.press('End');
  // The narrow stage clamps the track below the declared 420 maximum, so End
  // stops at the visible width and the separator reports it.
  const visibleMax = await region.evaluate((element) =>
    Math.floor(element.getBoundingClientRect().width),
  );
  expect(visibleMax).toBeLessThan(420);
  await expect(size).toHaveText(`${visibleMax}px`);
  await expect(handle).toHaveAttribute('aria-valuemax', String(visibleMax));
  // At the clamped edge the handle sits inside the region instead of
  // overhanging the frame, so the frame has nothing to scroll to and the
  // whole handle is visible without scrolling.
  await expect(region).toHaveAttribute('data-handle-inset', '');
  const maxScroll = await shell.evaluate((element) => {
    const shellRect = element.getBoundingClientRect();
    const handleRect = element
      .querySelector<HTMLElement>('[data-kui-resize-handle]')!
      .getBoundingClientRect();
    return {
      handleInsideShell:
        handleRect.left >= shellRect.left - 1 &&
        handleRect.right <= shellRect.right + 1,
      scrollLeft: element.scrollLeft,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    };
  });
  expect(maxScroll.scrollWidth).toBeLessThanOrEqual(maxScroll.clientWidth);
  expect(maxScroll.scrollLeft).toBe(0);
  expect(maxScroll.handleInsideShell).toBe(true);
  await expect(handle).toBeFocused();
  if (browserName === 'chromium') {
    await expect(iconLayer).toHaveCSS('opacity', '1');
    await page.screenshot({
      path: 'test-results/resizable-region-layout-max-scroll-narrow.png',
      fullPage: true,
    });
  }

  await handle.press('Home');
  for (let index = 0; index < 6; index += 1) await handle.press('ArrowRight');
  await expect(size).toHaveText('276px');
  await shell.evaluate((element) => {
    element.scrollLeft = 0;
  });
  await page.locator('[data-action="toggle-theme"]').click();
  await page.setViewportSize({ width: 640, height: 720 });
  await page.locator('html').evaluate((element) => {
    element.style.fontSize = '200%';
  });
  // At 200% the handle is taller than the catalog's preview scroller, whose
  // fixed footer covers its center: bring its top into view and hover there.
  await handle.evaluate((element) =>
    element.scrollIntoView({ block: 'start' }),
  );
  await handle.hover({ position: { x: 10, y: 24 } });
  const zoomed = await responsiveGeometry();
  expect(zoomed).toMatchObject({
    committedFitsFooter: true,
    committedInFooter: true,
    documentOverflow: 0,
    handleInsideShell: true,
    panelFillsRegion: true,
    regionFillsShell: true,
    panelTextFits: true,
  });
  expect(zoomed.shellScrollWidth).toBeLessThanOrEqual(
    zoomed.shellClientWidth + 1,
  );
  await expect(iconLayer).toHaveCSS('opacity', '1');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/resizable-region-layout-zoom-200.png',
      fullPage: true,
    });
});

test('keeps TabBarItem extension metadata and replacement close icons inside the shared tab lifecycle', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=tabs');
  const demo = page.locator('[data-demo="tabs"]');
  const root = demo.locator('.kui-tab-bar-item[data-tab-id="guidelines"]');
  const tab = root.getByRole('tab', { name: 'Guidelines' });
  const close = root.getByRole('button', { name: 'Close Guidelines' });

  await expect(root).toHaveAttribute('data-demo-tab-source', 'workspace');
  await expect(root).toHaveAttribute('data-tab-id', 'guidelines');
  await expect(root).not.toHaveAttribute('data-action');
  await expect(root).not.toHaveAttribute('role');
  await expect(root).not.toHaveAttribute('data-tab-dragging');
  await expect(root).not.toHaveAttribute('data-tab-drop-position');
  await expect(
    close.locator('[data-lucide="custom-tab-close"]'),
  ).toHaveAttribute('aria-hidden', 'true');
  await expect(close.locator('.kui-tab-bar-item__close-icon')).toHaveAttribute(
    'aria-hidden',
    'true',
  );

  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await close.click();
  await expect(page.locator('.catalog-log')).toHaveText(
    'Close requested for guidelines',
  );

  if (browserName === 'chromium') {
    await tab.focus();
    await page.screenshot({
      path: 'test-results/tab-bar-item-extension-light-wide.png',
      fullPage: true,
    });
    await page.locator('[data-action="toggle-theme"]').click();
    await root.hover();
    await page.screenshot({
      path: 'test-results/tab-bar-item-extension-dark-wide.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await root.hover();
    await page.screenshot({
      path: 'test-results/tab-bar-item-extension-dark-narrow.png',
      fullPage: true,
    });
  }
});

test('separates focused TabBarItem and TabBar specimens from the application-tabs composition', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto('/?component=tabs');
  const tabBarItems = page.locator('[data-demo="tabs"]');
  await expect(tabBarItems.locator('[data-catalog-example]')).toHaveCount(8);
  await expect(
    tabBarItems.locator('[data-component="tab-bar-item"]'),
  ).toHaveCount(14);
  await expect(
    tabBarItems
      .getByRole('tablist', { name: 'Mixed Project Tabs' })
      .getByRole('tab', { name: 'Remote Docs' }),
  ).toHaveAccessibleDescription('Build Mac Workspace');
  if (browserName === 'chromium')
    await tabBarItems.screenshot({
      path: 'test-results/tab-bar-item-focused-wide.png',
    });

  await page.goto('/?component=tab-bar');
  const tabBars = page.locator('[data-demo="tab-bar"]');
  await expect(tabBars.locator('[data-catalog-example]')).toHaveCount(14);
  await expect(tabBars.locator('[data-component="tab-bar"]')).toHaveCount(14);
  await expect(
    tabBars.getByRole('navigation', { name: 'Whole Tabs' }),
  ).toBeVisible();
  const splitBar = tabBars.locator('[data-tab-bar-id="inspector-tab-bar"]');
  const splitTabs = splitBar.locator('[data-kui-tab-list]');
  const adjacentAction = splitBar.getByRole('button', {
    name: 'Add Inspector Section',
  });
  const endAction = splitBar.getByRole('button', {
    name: 'Create Workspace Item',
  });
  await expect(adjacentAction).toBeVisible();
  await expect(endAction).toBeVisible();
  await expect(splitBar.locator(':scope > .kui-tab-bar__trailing')).toHaveCount(
    1,
  );
  await expect(splitBar.locator(':scope > .kui-tab-bar__end')).toHaveCount(1);
  if (browserName === 'chromium')
    await tabBars.screenshot({ path: 'test-results/tab-bar-focused-wide.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await expect(splitBar).toBeVisible();
  await splitBar.evaluate((bar) => {
    bar.style.width = '320px';
  });
  await expect(adjacentAction).toBeVisible();
  await expect(endAction).toBeVisible();
  const splitDimensions = await splitTabs.evaluate((node) => ({
    clientWidth: node.clientWidth,
    scrollWidth: node.scrollWidth,
    tabWidths: Array.from(node.children).map(
      (child) => child.getBoundingClientRect().width,
    ),
  }));
  expect(
    splitDimensions.scrollWidth,
    JSON.stringify(splitDimensions),
  ).toBeGreaterThan(splitDimensions.clientWidth);
  const splitGeometry = await splitBar.evaluate((bar) => {
    const tabs = bar.querySelector<HTMLElement>('.kui-tab-bar__tabs')!;
    const trailing = bar.querySelector<HTMLElement>('.kui-tab-bar__trailing')!;
    const end = bar.querySelector<HTMLElement>('.kui-tab-bar__end')!;
    const barRect = bar.getBoundingClientRect();
    const tabsRect = tabs.getBoundingClientRect();
    const trailingRect = trailing.getBoundingClientRect();
    const endRect = end.getBoundingClientRect();
    return {
      order: Array.from(bar.children).map((child) => child.className),
      tabsRight: tabsRect.right,
      trailingLeft: trailingRect.left,
      trailingRight: trailingRect.right,
      endLeft: endRect.left,
      endRight: endRect.right,
      barRight: barRect.right,
      trailingFlexShrink:
        bar.ownerDocument.defaultView!.getComputedStyle(trailing).flexShrink,
      endFlexShrink:
        bar.ownerDocument.defaultView!.getComputedStyle(end).flexShrink,
    };
  });
  expect(splitGeometry.order).toEqual([
    'kui-tab-bar__tabs',
    'kui-tab-bar__trailing',
    'kui-tab-bar__end',
  ]);
  expect(splitGeometry.tabsRight).toBeLessThan(splitGeometry.trailingLeft);
  expect(splitGeometry.trailingRight).toBeLessThan(splitGeometry.endLeft);
  expect(splitGeometry.endRight).toBeLessThanOrEqual(splitGeometry.barRight);
  expect(splitGeometry.trailingFlexShrink).toBe('0');
  expect(splitGeometry.endFlexShrink).toBe('0');
  if (browserName === 'chromium')
    await tabBars.screenshot({
      path: 'test-results/tab-bar-focused-narrow.png',
    });

  await page.goto('/?component=application-tabs');
  await expect(page.locator('[data-demo-stage-inner]')).toHaveAttribute(
    'data-demo-mode',
    'composition',
  );
  await expect(
    page.locator('[data-demo="application-tabs"] #catalog-active-panel'),
  ).toContainText('components');
});

test('draws a loading active wa-step spinner against its filled marker', async ({
  page,
}) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/?component=wa-step');
    const step = page.locator('wa-step[name="checks"]');
    await expect(step).toHaveAttribute('loading', '');
    const colors = await step.evaluate(async (element) => {
      await customElements.whenDefined('wa-spinner');
      const marker = element.shadowRoot!.querySelector('[part~="marker"]')!;
      const spinner = element.shadowRoot!.querySelector('[part~="spinner"]')!;
      return {
        marker: globalThis.getComputedStyle(marker).backgroundColor,
        foreground: globalThis.getComputedStyle(marker).color,
        spinner: globalThis
          .getComputedStyle(spinner)
          .getPropertyValue('--indicator-color'),
        color: globalThis.getComputedStyle(spinner).color,
      };
    });
    expect(colors.spinner.trim()).toBe('currentColor');
    expect(colors.color).toBe(colors.foreground);
    expect(colors.color).not.toBe(colors.marker);
  }
});

test('communicates preferred Kerf patterns on ecosystem alternatives', async ({
  page,
  browserName,
}) => {
  for (const [route, description] of [
    [
      'wa-popup',
      'Ecosystem positioning primitive; use Kerf AnchoredSurface or kerfjs/overlay positioning.',
    ],
    ['wa-card', 'Ecosystem card; use Kerf ContentItem or SunkenPanel.'],
    [
      'wa-split-panel',
      'Alternative split API; use Kerf ResizableRegion for application panes.',
    ],
    [
      'wa-icon',
      'Ecosystem icon renderer; use Kerf LucideIcon in application UI.',
    ],
    ['wa-button', 'Ecosystem action button; use Kerf Button.'],
    ['wa-input', 'Ecosystem text input; use Kerf TextField.'],
    [
      'wa-zoomable-frame',
      'Avoid for application UI; keep embedded-media behavior application-owned.',
    ],
  ] as const) {
    await page.goto(`/?component=${route}`);
    await expect(
      page
        .locator('[data-catalog-description]')
        .getByText(description, { exact: true }),
    ).toBeVisible();
  }

  if (browserName === 'chromium') {
    await page.goto('/?component=wa-split-panel');
    await page.screenshot({
      path: 'test-results/webawesome-selection-guidance-wide.png',
      fullPage: true,
    });
  }
});

test('renders controlled toolbar, rounded, and pill SegmentedControl Variants', async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 1511, height: 2029 });
  await page.goto('/?component=segmented-control');
  const demo = page.locator('[data-demo="segmented-control"]');
  const controls = demo.locator(
    '[data-component="segmented-control"]:not([data-placeholder="true"], [data-disabled="true"])',
  );
  // Toolbar, two Corner Count controls, Notification Badge Palette, Rounded, and Pill.
  await expect(controls).toHaveCount(6);
  await expect(demo.locator('.kui-list-header__title > .kui-text')).toHaveText([
    'Toolbar',
    'Corner Count',
    'Notification Badge Palette',
    'Rounded Rectangle',
    'Pill',
    'Placeholder',
    'Disabled',
  ]);

  const toolbar = demo.locator(
    '[data-segmented-control-id="standalone-toolbar-view"]',
  );
  const rounded = demo.locator(
    '[data-segmented-control-id="inspector-section"]',
  );
  const pill = demo.locator('[data-segmented-control-id="display-density"]');
  await expect(toolbar).toHaveAttribute('data-appearance', 'toolbar');
  await expect(toolbar).toHaveAttribute('data-shape', 'pill');
  await expect(rounded).toHaveAttribute('data-layout', 'equal');
  await expect(pill).toHaveAttribute('data-appearance', 'outlined');
  await expect(pill).toHaveAttribute('data-shape', 'pill');
  await expect(demo.getByRole('button', { name: 'Roomy' })).toBeDisabled();
  const leftEdges = await demo.evaluate((root) =>
    [
      'standalone-toolbar-view',
      'corner-count-toolbar',
      'corner-count-track',
      'notification-badge-palette',
      'inspector-section',
      'display-density',
      'segmented-placeholder',
      'segmented-disabled',
    ].map((id) => {
      const control = root.querySelector(
        `[data-segmented-control-id="${id}"]`,
      )!;
      return (
        control.closest('.kui-toolbar-control-group') ?? control
      ).getBoundingClientRect().x;
    }),
  );
  expect(Math.max(...leftEdges) - Math.min(...leftEdges)).toBeLessThanOrEqual(
    1,
  );

  const radii = await Promise.all(
    [rounded, pill].map((control) =>
      control.evaluate((node) =>
        parseFloat(window.getComputedStyle(node).borderRadius),
      ),
    ),
  );
  expect(radii[0]).toBeLessThan(20);
  expect(radii[1]).toBeGreaterThanOrEqual(21);
  expect(radii[1]).toBeLessThanOrEqual(23);
  const roundedCornerGeometry = await rounded.evaluate((control) => {
    const item = control.querySelector<HTMLElement>(
      '.kui-segmented-control__item',
    );
    if (!item) throw new Error('Missing rounded SegmentedControl item');
    const controlStyle = window.getComputedStyle(control);
    const itemStyle = window.getComputedStyle(item);
    return {
      controlRadius: parseFloat(controlStyle.borderTopLeftRadius),
      itemRadius: parseFloat(itemStyle.borderTopLeftRadius),
      itemInset:
        parseFloat(controlStyle.borderLeftWidth) +
        parseFloat(controlStyle.paddingLeft),
    };
  });
  expect(
    roundedCornerGeometry.controlRadius - roundedCornerGeometry.itemRadius,
  ).toBeCloseTo(roundedCornerGeometry.itemInset, 5);
  const widths = await rounded
    .getByRole('button')
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().width),
    );
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);

  const summary = rounded.getByRole('button', { name: 'Summary' });
  const activity = rounded.getByRole('button', { name: 'Activity' });
  await rounded.evaluate((node) => {
    node.style.setProperty('--kui-segmented-selected-background', '#7540a8');
    node.style.setProperty('--kui-segmented-selected-foreground', '#ffffff');
  });
  await expect(summary).toHaveCSS('background-color', 'rgb(117, 64, 168)');
  await expect(summary).toHaveCSS('color', 'rgb(255, 255, 255)');
  await rounded.evaluate((node) => {
    node.style.removeProperty('--kui-segmented-selected-background');
    node.style.removeProperty('--kui-segmented-selected-foreground');
  });

  await activity.click();
  await expect(activity).toHaveAttribute('aria-pressed', 'true');
  await expect(summary).toHaveAttribute('aria-pressed', 'false');
  await expect(rounded).toHaveAttribute('data-value', 'activity');
  await expect(page.locator('.catalog-log')).toHaveText('Selected activity');
  await summary.focus();
  await page.keyboard.press('Tab');
  await expect(activity).toBeFocused();
  await summary.focus();
  await page.keyboard.press('Space');
  await expect(summary).toHaveAttribute('aria-pressed', 'true');
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/segmented-control-wide.png',
      fullPage: true,
    });
    await demo.screenshot({
      path: testInfo.outputPath('segmented-control-demo-wide.png'),
    });
  }

  await page.locator('[data-action="toggle-theme"]').click();
  await expect(summary).toHaveCSS('background-color', 'rgb(28, 28, 30)');
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/segmented-control-dark-wide.png',
      fullPage: true,
    });
  await page.locator('[data-action="toggle-theme"]').click();

  await page.setViewportSize({ width: 390, height: 2400 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await expect(controls.last()).toBeVisible();
  if (browserName === 'chromium') {
    await page.screenshot({
      path: 'test-results/segmented-control-narrow.png',
      fullPage: true,
    });
    await demo.screenshot({
      path: testInfo.outputPath('segmented-control-demo-narrow.png'),
    });
  }
});

test('ships semantic banner palettes with scoped overrides', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?component=state-banner');
  const banners = page.locator(
    '[data-demo="state-banner"] .kui-catalog-example:not([data-demo-state-banner-action-group]) [data-component="state-banner"]:not([data-placeholder="true"]):not([data-copy-layout="stacked"])',
  );
  const articles = page.locator(
    '[data-demo="state-banner"] .kui-catalog-example:not([data-demo-state-banner-action-group]):not(:has([data-placeholder="true"], [data-copy-layout="stacked"]))',
  );
  const badges = banners.locator('[data-component="badge"]');
  await expect(banners).toHaveCount(7);
  await expect(articles).toHaveCount(7);
  await expect(badges).toHaveCount(6);
  await expect(badges).toHaveText(['1', '2', '3', '4', '5', '6']);
  const labelIconOffsets = () =>
    articles.evaluateAll((nodes) =>
      nodes.map((node) => {
        const label = node.querySelector<HTMLElement>(
          '.kui-list-header__title > .kui-text',
        )!;
        const icon = node.querySelector<HTMLElement>(
          '.kui-state-banner__icon',
        )!;
        const labelBounds = label.getBoundingClientRect();
        const labelStyle = window.getComputedStyle(label);
        return Math.abs(
          labelBounds.left +
            Number.parseFloat(labelStyle.borderLeftWidth) +
            Number.parseFloat(labelStyle.paddingLeft) -
            icon.getBoundingClientRect().left,
        );
      }),
    );
  // The badge sits one item gap after the title, sized to its content, at
  // every width (a narrow grid once stretched it across the free column).
  const badgeFit = () =>
    banners.evaluateAll((nodes) =>
      nodes
        .filter((node) => node.querySelector('[data-component="badge"]'))
        .map((node) => {
          const title = node
            .querySelector('.kui-state-banner__copy > strong')!
            .getBoundingClientRect();
          const badge = node
            .querySelector('[data-component="badge"]')!
            .getBoundingClientRect();
          return {
            gap: Math.round(badge.left - title.right),
            width: Math.round(badge.width),
          };
        }),
    );
  const expectBadgesFit = async () => {
    const fits = await badgeFit();
    expect(fits).toHaveLength(6);
    for (const fit of fits) {
      expect(fit.gap).toBe(8);
      expect(fit.width).toBeLessThanOrEqual(24);
    }
  };
  await expectBadgesFit();
  const styles = await banners.evaluateAll((nodes) =>
    nodes.map((node) => {
      const style = window.getComputedStyle(node);
      return {
        tone: node.getAttribute('data-tone'),
        color: style.color,
        background: style.backgroundColor,
        border: style.borderColor,
      };
    }),
  );
  expect(styles.slice(0, 6).map(({ color }) => color)).toEqual([
    'rgb(29, 29, 31)',
    'rgb(26, 93, 207)',
    'rgb(121, 36, 152)',
    'rgb(0, 121, 44)',
    'rgb(143, 94, 0)',
    'rgb(194, 11, 32)',
  ]);
  expect(
    new Set(styles.slice(0, 6).map(({ background }) => background)).size,
  ).toBe(6);
  expect(new Set(styles.slice(0, 6).map(({ border }) => border)).size).toBe(6);
  expect(styles[6]!.color).toBe('rgb(109, 63, 156)');
  const badgeStyles = await badges.evaluateAll((nodes) =>
    nodes.map((node) => {
      const style = window.getComputedStyle(node);
      const bounds = node.getBoundingClientRect();
      return {
        width: bounds.width,
        height: bounds.height,
        radius: Number.parseFloat(style.borderRadius),
        color: style.color,
        background: style.backgroundColor,
      };
    }),
  );
  expect(
    badgeStyles.every(({ width, height }) => width >= 20 && height >= 20),
  ).toBe(true);
  expect(
    badgeStyles.every(
      ({ width, height, radius }) => radius >= Math.min(width, height) / 2,
    ),
  ).toBe(true);
  expect(new Set(badgeStyles.map(({ background }) => background)).size).toBe(6);
  // The info/success/warning tones use darker on-fill accents so their text clears
  // WCAG AA over the tinted banner fills (brand/success/warning-on-quiet resolved
  // to 4.15/4.05/4.39:1 there). Assert every tone's text clears 4.5:1 in both themes.
  expect(styles[1]!.color).toBe('rgb(26, 93, 207)');
  const minToneContrast = () => minPaintedTextContrast(banners);
  const minBadgeContrast = () => minPaintedTextContrast(badges);
  await expect
    .poll(minToneContrast, 'light StateBanner tone contrast (min across tones)')
    .toBeGreaterThanOrEqual(4.5);
  await expect
    .poll(
      minBadgeContrast,
      'light StateBanner badge contrast (min across tones)',
    )
    .toBeGreaterThanOrEqual(4.5);
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(page.locator('html')).toHaveClass(/demo-dark/);
  await expect
    .poll(minToneContrast, 'dark StateBanner tone contrast (min across tones)')
    .toBeGreaterThanOrEqual(4.5);
  await expect
    .poll(
      minBadgeContrast,
      'dark StateBanner badge contrast (min across tones)',
    )
    .toBeGreaterThanOrEqual(4.5);
  if (browserName === 'chromium')
    await banners.nth(1).screenshot({
      path: 'test-results/state-banner-badge-dark.png',
    });
  await page.locator('[data-action="toggle-theme"]').click();
  await expect(page.locator('html')).not.toHaveClass(/demo-dark/);
  expect(await labelIconOffsets()).toEqual(Array(7).fill(0));
  if (browserName === 'chromium')
    await banners.nth(1).screenshot({
      path: 'test-results/state-banner-badge-wide.png',
    });
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/state-banner-type-label-alignment-after.png',
      fullPage: true,
    });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(banners.last()).toBeVisible();
  expect(await labelIconOffsets()).toEqual(Array(7).fill(0));
  await expectBadgesFit();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  if (browserName === 'chromium')
    await banners.nth(1).screenshot({
      path: 'test-results/state-banner-badge-narrow.png',
    });
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/state-banner-type-label-alignment-after-narrow.png',
      fullPage: true,
    });
});

test('reorders and horizontally scrolls controlled TabBars', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/?component=application-tabs');
  const bar = page.locator(
    '[data-demo="application-tabs"] [data-tab-bar-id="catalog-tabs"]',
  );
  const strip = bar.locator('[data-kui-tab-list]');
  await expect(bar.getByRole('tab')).toHaveCount(7);
  expect(
    await strip.evaluate((node) => node.scrollWidth > node.clientWidth),
  ).toBe(true);
  const integration = bar.getByRole('tab', { name: 'Integration Patterns' });
  await integration.click();
  await expect(integration).toHaveAttribute('aria-selected', 'true');
  await integration.press('Alt+Shift+ArrowRight');
  await expect(page.locator('[data-tab-order]')).toContainText(
    'Release Notes · Integration Patterns',
  );
  await expect(
    bar.getByRole('tab', { name: 'Integration Patterns' }),
  ).toBeFocused();
  await bar.getByRole('button', { name: 'Add Tab' }).click();
  await expect(bar.getByRole('tab')).toHaveCount(8);
  const added = bar.getByRole('tab', { name: 'New Tab 8' });
  await expect(added).toHaveAttribute('aria-selected', 'true');
  await expect
    .poll(() => strip.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(0);
  // A new tab opens pending; close stays disabled until it loads.
  await expect(bar.locator('[data-demo-tab-id="new-8"]')).not.toHaveAttribute(
    'data-pending',
  );
  await added.press('Backspace');
  await expect(bar.getByRole('tab')).toHaveCount(7);
  const source = bar.locator('.kui-tab-bar-item[data-tab-id="components"]');
  const target = bar.locator(
    '.kui-tab-bar-item[data-tab-id="design-guidance"]',
  );
  await strip.evaluate((node) => {
    node.scrollLeft = 0;
  });
  await expect.poll(() => strip.evaluate((node) => node.scrollLeft)).toBe(0);
  await source.dragTo(target, { targetPosition: { x: 100, y: 16 } });
  await expect(page.locator('[data-tab-order]')).toContainText(
    'Design Guidance · Components',
  );
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/tab-bar-overflow-wide.png',
      fullPage: true,
    });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await strip.evaluate((node) => node.scrollWidth > node.clientWidth),
  ).toBe(true);
  if (browserName === 'chromium')
    await page.screenshot({
      path: 'test-results/tab-bar-overflow-narrow.png',
      fullPage: true,
    });
});

test('opens an added tab pending with a placeholder panel, selectable until it loads', async ({
  page,
}, testInfo) => {
  await page.goto('/?component=application-tabs');
  const demo = page.locator('[data-demo="application-tabs"]');
  const bar = demo.locator('[data-tab-bar-id="catalog-tabs"]');
  await bar.getByRole('button', { name: 'Add Tab' }).click();
  const root = bar.locator('[data-demo-tab-id="new-8"]');
  const added = root.getByRole('tab', { name: 'New Tab 8', exact: true });

  // Pending: selected, busy, undimmed, with a spinner; the panel shows a
  // placeholder instead of content.
  await expect(root).toHaveAttribute('data-pending', 'true');
  await expect(root).toHaveAttribute('aria-busy', 'true');
  await expect(added).toHaveAttribute('aria-selected', 'true');
  await expect(added).toBeEnabled();
  await expect(added).toHaveCSS('opacity', '1');
  await expect(root.locator('.kui-loading-spinner')).toBeVisible();
  const panel = demo.locator('#catalog-active-panel');
  await expect(panel).toHaveAttribute('aria-busy', 'true');
  await expect(panel.locator('.kui-skeleton')).toBeVisible();
  // The application's selection of the added tab scrolls the strip to it.
  await expect(added).toBeInViewport();
  if (testInfo.project.name === 'chromium')
    await demo.screenshot({
      path: testInfo.outputPath('application-tabs-pending.png'),
    });

  // Another tab can be selected while it opens, and the pending tab selected
  // back by pointer: it is not disabled.
  await bar.getByRole('tab', { name: 'Components' }).click();
  await expect(panel).toContainText('components');
  await expect(panel).not.toHaveAttribute('aria-busy');
  await added.click();
  await expect(added).toHaveAttribute('aria-selected', 'true');

  // Loaded: the live tab and panel replace the placeholders in place.
  await expect(root).not.toHaveAttribute('data-pending');
  await expect(root).not.toHaveAttribute('aria-busy');
  await expect(root.locator('.kui-loading-spinner')).toHaveCount(0);
  await expect(panel).not.toHaveAttribute('aria-busy');
  await expect(panel).toContainText('new-8');
  if (testInfo.project.name === 'chromium')
    await demo.screenshot({
      path: testInfo.outputPath('application-tabs-loaded.png'),
    });
});

test('keeps added tab IDs unique after another tab closes', async ({
  page,
}) => {
  await page.goto('/?component=application-tabs');
  const bar = page.locator(
    '[data-demo="application-tabs"] [data-tab-bar-id="catalog-tabs"]',
  );
  const add = bar.getByRole('button', { name: 'Add Tab' });

  await add.click();
  const firstAdded = bar.locator('[data-demo-tab-id="new-8"]');
  await expect(firstAdded).toHaveCount(1);
  await expect(firstAdded.getByRole('tab')).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await bar.getByRole('tab', { name: 'Components' }).press('Backspace');
  await add.click();
  const secondAdded = bar.locator('[data-demo-tab-id="new-9"]');
  await expect(firstAdded).toHaveCount(1);
  await expect(secondAdded).toHaveCount(1);
  // Added tabs open pending and can be closed once they load.
  for (const tab of [firstAdded, secondAdded])
    await expect(tab).not.toHaveAttribute('data-pending');
  await expect(secondAdded.getByRole('tab')).toHaveAttribute(
    'aria-selected',
    'true',
  );

  const firstAddedTab = firstAdded.getByRole('tab');
  await firstAddedTab.click();
  await expect(firstAddedTab).toHaveAttribute('aria-selected', 'true');
  await firstAddedTab.press('Alt+Shift+ArrowRight');
  await expect(page.locator('[data-tab-order]')).toContainText(
    'New Tab 9 · New Tab 8',
  );
  await expect(firstAddedTab).toBeFocused();

  await firstAddedTab.press('Backspace');
  await expect(firstAdded).toHaveCount(0);
  await expect(secondAdded).toHaveCount(1);
  await expect(secondAdded.getByRole('tab')).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

// KF-RE1EBK: each TabPanel is named by its tab and only the selected tab's
// panel is visible; a pending tab's panel is busy.
test('switches TabPanels with their tabs and marks a loading panel busy', async ({
  page,
}) => {
  await page.goto('/?component=tab-panel');
  const demo = page.locator('[data-demo="tab-panel"]');
  const notes = demo.locator('#tab-panel-demo-notes');
  const activity = demo.locator('#tab-panel-demo-activity');
  await expect(notes).toHaveAttribute('role', 'tabpanel');
  await expect(notes).toHaveAttribute(
    'aria-labelledby',
    'tab-panel-demo-notes-tab',
  );
  await expect(
    demo.getByRole('tabpanel', { name: 'Notes', exact: true }),
  ).toBeVisible();
  await expect(activity).toBeHidden();
  await demo.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(activity).toBeVisible();
  await expect(activity).toContainText('Three reviews');
  await expect(notes).toBeHidden();
  const busy = demo.locator('#tab-panel-demo-busy');
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await expect(busy.locator('.kui-skeleton')).toBeVisible();
});

test('autoscrolls the TabBar while a dragged tab rests near either scroll edge', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?component=application-tabs');
  const frame = page.locator('[data-demo-application-tabs-frame]');
  const bar = frame.locator('[data-tab-bar-id="catalog-tabs"]');
  const strip = bar.locator('[data-kui-tab-list]');
  const source = bar.locator('.kui-tab-bar-item').first();
  const stripBounds = await strip.boundingBox();
  expect(stripBounds).not.toBeNull();
  await source.dispatchEvent('dragstart');
  await strip.dispatchEvent('dragover', {
    clientX: stripBounds!.x + stripBounds!.width - 3,
    clientY: stripBounds!.y + stripBounds!.height / 2,
  });
  await expect
    .poll(() => strip.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(24);
  if (browserName === 'chromium')
    await frame.screenshot({
      path: 'test-results/tab-bar-edge-autoscroll-end.png',
    });
  await source.dispatchEvent('dragend');
  await expect(bar.locator('[data-tab-autoscroll]')).toHaveCount(0);

  const startScroll = await strip.evaluate((node) => {
    node.scrollLeft = node.scrollWidth - node.clientWidth;
    return node.scrollLeft;
  });
  const endSource = bar.locator('.kui-tab-bar-item').last();
  await endSource.dispatchEvent('dragstart');
  const startEdgeBounds = await strip.boundingBox();
  expect(startEdgeBounds).not.toBeNull();
  await strip.dispatchEvent('dragover', {
    clientX: startEdgeBounds!.x + 3,
    clientY: startEdgeBounds!.y + startEdgeBounds!.height / 2,
  });
  await expect(bar.locator('[data-tab-autoscroll="start"]')).toHaveCount(1);
  await expect
    .poll(() => strip.evaluate((node) => node.scrollLeft))
    .toBeLessThan(startScroll - 24);
  if (browserName === 'chromium')
    await frame.screenshot({
      path: 'test-results/tab-bar-edge-autoscroll-start.png',
    });
  await endSource.dispatchEvent('dragend');
  await expect(bar.locator('[data-tab-autoscroll]')).toHaveCount(0);
});
