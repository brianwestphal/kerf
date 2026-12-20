import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { raw, signal } from 'kerfjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  Catalog,
  CatalogExample,
  CatalogExampleStack,
  type CatalogSection,
} from '../../src/catalog.js';
import {
  revealCatalogEntry,
  wireCatalog,
} from '../../src/catalog/wiring/wire-catalog.js';

const asHtml = (value: unknown) => String(value);

const sections: CatalogSection[] = [
  {
    category: 'Controls',
    entries: [
      {
        id: 'button',
        name: 'Button',
        description: 'A pressable control.',
        tags: ['Discouraged', 'Preview'],
      },
      {
        id: 'select',
        name: 'Select',
        description: 'A value list.',
        resources: [
          {
            label: 'Source',
            href: 'https://example.com/select.ts',
            detail: 'src/select.ts',
          },
        ],
        related: [
          { id: 'button', name: 'Button', group: 'Used By' },
          { id: 'banner', name: 'Banner', group: 'Uses' },
        ],
      },
    ],
  },
  { category: 'Feedback', entries: [{ id: 'banner', name: 'Banner' }] },
];

describe('Catalog', () => {
  it('renders a category sidebar, a titled stage, and a resources footer', () => {
    const html = asHtml(
      Catalog({
        brand: {
          title: 'Acme UI',
          subtitle: 'Design system',
          logoUrl: '/logo.svg',
        },
        sections,
        active: 'select',
        content: raw('<div class="preview">Select preview</div>'),
        theme: 'light',
      }),
    );
    // Shell + brand
    expect(html).toContain('data-component="catalog"');
    expect(html).toContain('data-sidebar-collapsed="false"');
    // The shell is a Workbench whose left rail holds the navigation.
    expect(html).toContain('data-component="workbench"');
    expect(html).toContain('id="kui-catalog-left-rail"');
    const host = document.createElement('div');
    host.innerHTML = html;
    const mainPane = host.querySelector(
      '.kui-workbench__main [data-component="pane"]',
    );
    expect(mainPane?.getAttribute('data-appearance')).toBe('sunken');
    expect(mainPane?.hasAttribute('data-deep-inset')).toBe(false);
    expect(
      mainPane?.querySelector(
        ':scope > .kui-pane__content > .kui-catalog__stage',
      ),
    ).not.toBeNull();
    expect(html).toContain(
      '<nav aria-label="Acme UI Components" data-catalog-sidebar>',
    );
    expect(html).toContain(
      'data-component="toolbar-text" data-size="large" role="heading" aria-level="1"><span class="kui-toolbar-text__text" data-toolbar-text-title>Acme UI</span>',
    );
    expect(html).toContain(
      'data-component="text" data-tone="quiet" data-size="compact"',
    );
    expect(html).toContain('Design system</span>');
    expect(html).toContain('data-content="avatar"');
    expect(html).toContain(
      '--kui-toolbar-avatar-image:url(&quot;/logo.svg&quot;)',
    );
    // Category groups + items (ListHeader per section, ListItem per entry)
    expect(html).toContain('data-component="list-header"');
    expect(html).toContain(
      'data-action="catalog-select" data-item-id="button"',
    );
    expect(html).toContain(
      'data-action="catalog-select" data-item-id="select"',
    );
    expect(html).toContain(
      'class="kui-list-item__status">Discouraged · Preview</span>',
    );
    // Active item marked selected
    expect(html).toContain(
      'data-item-id="select" data-has-icon="false" data-has-description="false" data-multiline="true" data-icon-align="first-line" data-density="default" data-divider="none" aria-current="page"',
    );
    // Detail header shows the active name + description
    expect(html).toContain(
      'data-component="toolbar-text" data-size="xlarge" role="heading" aria-level="2"><span class="kui-toolbar-text__text" data-toolbar-text-title>Select</span>',
    );
    expect(html).toContain('A value list.');
    // Stage renders the app-provided content
    expect(html).toContain('class="preview">Select preview');
    expect(html).toContain('data-background-style="checkerboard"');
    // Footer resource link + related popup menu (grouped by `group`)
    expect(html).toContain('data-component="toolbar-action-link"');
    expect(html).toContain('data-overflow="wrap"');
    expect(html).toContain('href="https://example.com/select.ts"');
    expect(html).toContain('data-catalog-related');
    expect(html).toContain('data-menu-inset="compact"');
    expect(html).toContain(
      'data-responsive="stack" data-responsive-at="narrow"',
    );
    expect(html).toContain(
      '<span class="kui-popup-menu__text">Components</span>',
    );
    // Group headings are the Select's group titles, not slotted h3s.
    expect(html).toContain(
      '<div class="kui-popup-menu__heading" aria-hidden="true">Used By</div>',
    );
    expect(html).toContain(
      '<div class="kui-popup-menu__heading" aria-hidden="true">Uses</div>',
    );
    expect(html).toContain(
      '<div class="kui-popup-menu__divider" role="separator"></div>',
    );
    expect(html).toContain(
      'data-action="catalog-select" data-item-id="banner"',
    );
    // Theme toggle present (theme set), previews the opposite theme
    expect(html).toContain('data-action="catalog-toggle-theme"');
    expect(html).toContain('Use Dark Theme');
  });

  it('omits the theme toggle, subtitle, logo, and footer links when not provided', () => {
    const html = asHtml(
      Catalog({
        brand: { title: 'Bare' },
        sections: [{ category: 'One', entries: [{ id: 'a', name: 'A' }] }],
        active: 'a',
        content: raw('<span>a</span>'),
      }),
    );
    expect(html).not.toContain('catalog-toggle-theme');
    expect(html).not.toContain('data-tone="quiet" data-size="compact"');
    expect(html).not.toContain('--kui-toolbar-avatar-image');
    expect(html).not.toContain('kui-catalog__resource"');
    expect(html).not.toContain('data-catalog-related');
  });

  it('renders only requested display controls with controlled states and background selection', () => {
    const props = {
      brand: { title: 'Display' },
      sections,
      active: 'button',
      content: raw('<b/>'),
      increasedContrast: true,
      reducedMotion: false,
      backgroundControl: true,
      backgroundStyle: 'surface' as const,
    };
    const host = document.createElement('div');
    host.innerHTML = String(Catalog(props));
    expect(
      host
        .querySelector('[data-action="catalog-toggle-contrast"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      host
        .querySelector('[data-action="catalog-toggle-motion"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('false');
    expect(
      host.querySelector('[data-action="catalog-toggle-theme"]'),
    ).toBeNull();
    const options = host.querySelectorAll(
      '[data-action="catalog-select-background"]',
    );
    expect(options).toHaveLength(5);
    expect(
      host
        .querySelector('[data-background-choice="surface"]')
        ?.getAttribute('aria-checked'),
    ).toBe('true');
    host.innerHTML = String(
      Catalog({
        ...props,
        increasedContrast: false,
        backgroundStyle: 'sunken',
      }),
    );
    expect(
      host
        .querySelector('[data-action="catalog-toggle-contrast"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('false');
    expect(
      host
        .querySelector('[data-background-choice="sunken"]')
        ?.getAttribute('aria-checked'),
    ).toBe('true');
  });

  // KF-8J8TAK: named preview widths frame the stage at that width.
  it('offers viewport presets and frames the stage at the chosen width', () => {
    const viewportPresets = [
      { value: 'desktop', label: 'Desktop Web', width: 1280 },
      { value: 'phone', label: 'Phone', width: 390 },
      { value: 'broken', label: 'Broken', width: Number.NaN },
      { value: 'zero', label: 'Zero', width: 0 },
    ];
    const props = {
      brand: { title: 'Viewports' },
      sections,
      active: 'button',
      content: raw('<span data-specimen>Preview</span>'),
      viewportPresets,
    };
    const host = document.createElement('div');
    host.innerHTML = String(Catalog(props));
    const choices = () =>
      Array.from(
        host.querySelectorAll('[data-action="catalog-select-viewport"]'),
        (item) => [
          item.getAttribute('data-viewport-choice'),
          item.getAttribute('aria-checked'),
        ],
      );
    // Unusable widths are dropped; Fill Stage is chosen by default.
    expect(choices()).toEqual([
      ['', 'true'],
      ['desktop', 'false'],
      ['phone', 'false'],
    ]);
    expect(host.querySelector('[data-catalog-viewport-menu]')).not.toBeNull();
    expect(host.textContent).toContain('390 px');
    const stage = () => host.querySelector('[data-catalog-stage]')!;
    expect(stage().hasAttribute('data-viewport-preset')).toBe(false);
    expect(host.querySelector('[data-catalog-viewport]')).toBeNull();
    expect(
      host.querySelector('.kui-catalog__canvas > [data-specimen]'),
    ).not.toBeNull();

    host.innerHTML = String(Catalog({ ...props, viewportPreset: 'phone' }));
    expect(choices()[2]).toEqual(['phone', 'true']);
    expect(stage().getAttribute('data-viewport-preset')).toBe('phone');
    const frame = host.querySelector<HTMLElement>(
      '.kui-catalog__canvas > [data-catalog-viewport]',
    )!;
    expect(frame.getAttribute('style')).toBe(
      '--_kui-catalog-viewport-width:390px',
    );
    expect(frame.querySelector(':scope > [data-specimen]')).not.toBeNull();

    // A preset that is not offered, or was dropped, fills the stage.
    for (const viewportPreset of ['tablet', 'broken']) {
      host.innerHTML = String(Catalog({ ...props, viewportPreset }));
      expect(stage().hasAttribute('data-viewport-preset')).toBe(false);
      expect(choices()[0]).toEqual(['', 'true']);
    }
    // No usable preset: no menu, and the display group stays absent.
    host.innerHTML = String(
      Catalog({
        ...props,
        viewportPresets: [viewportPresets[2]],
        viewportPreset: 'broken',
      }),
    );
    expect(host.querySelector('[data-catalog-viewport-menu]')).toBeNull();
    expect(
      host.querySelector('[aria-label="Catalog Display Settings"]'),
    ).toBeNull();
    // Metadata cannot override the catalog-owned preset marker.
    host.innerHTML = String(
      Catalog({
        ...props,
        stageRootAttributes: {
          'data-viewport-preset': 'phone',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(stage().hasAttribute('data-viewport-preset')).toBe(false);
  });

  it('places filtered consumer metadata on the catalog-owned preview stage', () => {
    const html = asHtml(
      Catalog({
        brand: { title: 'Metadata' },
        sections: [{ category: 'One', entries: [{ id: 'a', name: 'A' }] }],
        active: 'a',
        content: raw('<span>a</span>'),
        stageRootAttributes: {
          'data-demo-mode': 'component',
          'data-review-state': 'ready',
        },
      }),
    );
    expect(html).toContain(
      'data-demo-mode="component" data-review-state="ready" class="kui-catalog__stage" data-catalog-stage',
    );
  });

  it('renders each selected preview background without allowing metadata to override it', () => {
    for (const backgroundStyle of [
      'vertical-stripes',
      'layout-guide',
      'surface',
      'sunken',
    ] as const) {
      const html = asHtml(
        Catalog({
          brand: { title: 'Backgrounds' },
          sections,
          active: 'button',
          content: raw('<span>Preview</span>'),
          backgroundStyle,
          stageRootAttributes: {
            'data-background-style': 'checkerboard',
          } as unknown as Record<`data-${string}`, string>,
        }),
      );
      const host = document.createElement('div');
      host.innerHTML = html;
      expect(
        host
          .querySelector('[data-catalog-stage]')
          ?.getAttribute('data-background-style'),
      ).toBe(backgroundStyle);
    }
  });

  it('shows the expand affordance and reflects collapse state', () => {
    const collapsed = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'button',
        content: raw('<b/>'),
        collapsed: true,
      }),
    );
    expect(collapsed).toContain('data-sidebar-collapsed="true"');
    // The Workbench moves the sidebar's standard toggle into the entry toolbar.
    expect(collapsed).toContain('aria-label="Show X Catalog"');
    expect(collapsed).toContain('data-action="catalog-toggle-sidebar"');
    const open = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'button',
        content: raw('<b/>'),
      }),
    );
    expect(open).not.toContain('Show X Catalog');
    expect(open).toContain('aria-label="Hide X Catalog"');
  });

  it('renders an empty title when the active id is not in any section', () => {
    const html = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'does-not-exist',
        content: raw('<b/>'),
      }),
    );
    expect(html).toContain(
      'data-component="toolbar-text" data-size="xlarge" role="heading" aria-level="2"><span class="kui-toolbar-text__text" data-toolbar-text-title></span>',
    );
    expect(html).not.toContain('kui-catalog__description');
    expect(html).not.toContain('kui-catalog__resource"');
  });

  it('places custom header actions, a sidebar footer, and a status slot', () => {
    const html = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'button',
        content: raw('<b/>'),
        headerActions: raw('<button data-action="custom">Custom</button>'),
        sidebarFooter: raw('<section class="ecosystem">Ecosystem</section>'),
        status: raw('<output>Ready</output>'),
      }),
    );
    expect(html).toContain('data-action="custom"');
    expect(html).toContain('class="ecosystem">Ecosystem');
    // The status slot sits in a text-inset Row above the resource toolbar.
    expect(html).toMatch(
      /data-component="row"[^>]*data-text-insets="trl"[^>]*><output>Ready/,
    );
  });

  it('renders a collapsible secondary (ecosystem) section group', () => {
    const secondarySections = {
      label: 'Ecosystem',
      collapsible: true,
      expanded: true,
      sections: [
        { category: 'Forms', entries: [{ id: 'wa-input', name: 'Input' }] },
      ],
    };
    const open = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'button',
        content: raw('<b/>'),
        secondarySections,
      }),
    );
    // A top-divided List; each nested section opens with a ListHeader.
    expect(open).toMatch(/data-component="list"[^>]*divider-sides="t"/);
    expect(open).toContain('data-catalog-secondary');
    expect(open).toMatch(/data-component="list-header"[\s\S]*Forms/);
    expect(open).toContain(
      'data-action="catalog-select" data-item-id="wa-input"',
    );
    // The group label is a disclosure toggle when collapsible.
    expect(open).toContain('data-action="catalog-toggle-secondary"');
    // Collapsed keeps its entries in the DOM so the shared filter can search them.
    const collapsed = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'button',
        content: raw('<b/>'),
        secondarySections: { ...secondarySections, expanded: false },
      }),
    );
    expect(collapsed).toContain('data-catalog-secondary-collapsed="true"');
    expect(collapsed).toContain('data-action="catalog-toggle-secondary"');
  });

  it('hides tagged secondary entries behind a tag-filter switch', () => {
    const group = {
      label: 'Ecosystem',
      collapsible: true,
      expanded: true,
      sections: [
        {
          category: 'Forms',
          entries: [
            { id: 'wa-input', name: 'Input', tags: ['Discouraged'] },
            { id: 'wa-rating', name: 'Rating' },
          ],
        },
        {
          category: 'Ecosystem Status',
          entries: [{ id: 'wa-badge', name: 'Badge', tags: ['Discouraged'] }],
        },
      ],
    };
    const render = (show: boolean, active = 'button') =>
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active,
          content: raw('<b/>'),
          secondarySections: {
            ...group,
            tagFilter: { tag: 'Discouraged', label: 'Show Discouraged', show },
          },
        }),
      );
    const hidden = render(false);
    expect(hidden).toContain('data-catalog-secondary-filter');
    expect(hidden).toContain('data-action="catalog-toggle-secondary-filter"');
    expect(hidden).toContain('Show Discouraged');
    expect(hidden).toContain('data-item-id="wa-rating"');
    expect(hidden).not.toContain('data-item-id="wa-input"');
    // A section whose every entry is hidden disappears with them.
    expect(hidden).not.toContain('data-catalog-section="Ecosystem Status"');
    expect(hidden).not.toMatch(/data-catalog-secondary-filter[^>]*checked/);

    const shown = render(true);
    expect(shown).toContain('data-item-id="wa-input"');
    expect(shown).toContain('data-item-id="wa-badge"');
    expect(shown).toMatch(
      /<input[^>]*checked[^>]*data-action="catalog-toggle-secondary-filter"|data-action="catalog-toggle-secondary-filter"[^>]*checked/,
    );

    // The active entry stays listed even while its tag is hidden.
    const active = render(false, 'wa-badge');
    expect(active).toContain('data-item-id="wa-badge"');
    expect(active).not.toContain('data-item-id="wa-input"');
  });

  it('finds an active entry inside the secondary group for the detail header', () => {
    const secondarySections = {
      label: 'Ecosystem',
      sections: [
        {
          category: 'Forms',
          entries: [
            { id: 'wa-input', name: 'Input', description: 'A form field.' },
          ],
        },
      ],
    };
    const html = asHtml(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'wa-input',
        content: raw('<b/>'),
        secondarySections,
      }),
    );
    expect(html).toContain(
      'data-component="toolbar-text" data-size="xlarge" role="heading" aria-level="2"><span class="kui-toolbar-text__text" data-toolbar-text-title>Input</span>',
    );
    expect(html).toContain('A form field.');
  });
});

describe('Catalog UX Review link', () => {
  const capture = (html: string) => {
    const root = document.createElement('div');
    root.innerHTML = html;
    const link = root.querySelector<HTMLAnchorElement>(
      'a[href^="uxreview://capture"]',
    );
    return link && { link, url: new URL(link.getAttribute('href')!) };
  };

  it('presets a region capture for the active entry after the header actions', () => {
    const html = asHtml(
      Catalog({
        brand: { title: 'Acme UI' },
        sections,
        active: 'banner',
        content: raw('<b/>'),
        headerActions: raw('<button data-app-action>App</button>'),
        uxReview: { projectDirectory: '/work/acme' },
      }),
    );
    const found = capture(html)!;
    expect(found.link.getAttribute('aria-label')).toBe(
      'Capture Banner in UX Review',
    );
    expect(found.link.textContent).toContain('Capture Region');
    expect(Object.fromEntries(found.url.searchParams)).toEqual({
      kind: 'screenshot',
      target: 'region',
      project: '/work/acme',
      title: 'Acme UI: Banner',
      context: 'Acme UI catalog\nSelected Feedback: Banner (banner)',
    });
    expect(html.indexOf('data-app-action')).toBeLessThan(
      html.indexOf('uxreview://capture'),
    );
  });

  it('names the catalog as asked and finds entries in the secondary group', () => {
    const found = capture(
      asHtml(
        Catalog({
          brand: { title: 'Acme' },
          sections,
          secondarySections: {
            label: 'Ecosystem',
            sections: [
              { category: 'Vendor', entries: [{ id: 'wa', name: 'WA' }] },
            ],
          },
          active: 'wa',
          content: raw('<b/>'),
          uxReview: { projectDirectory: '/w', name: 'Acme UI' },
        }),
      ),
    )!;
    expect(found.url.searchParams.get('title')).toBe('Acme UI: WA');
    expect(found.url.searchParams.get('context')).toBe(
      'Acme UI catalog\nSelected Vendor: WA (wa)',
    );
  });

  it('shows no link without a project or without an active entry', () => {
    const base = {
      brand: { title: 'Acme' },
      sections,
      content: raw('<b/>'),
    };
    expect(capture(asHtml(Catalog({ ...base, active: 'button' })))).toBeNull();
    expect(
      capture(
        asHtml(
          Catalog({
            ...base,
            active: 'missing',
            uxReview: { projectDirectory: '/w' },
          }),
        ),
      ),
    ).toBeNull();
  });
});

describe('CatalogExample', () => {
  it('renders a labeled, noted example with an alignment inset', () => {
    const html = asHtml(
      CatalogExample({
        label: 'Default',
        note: 'A note.',
        align: 'glyph',
        children: raw('<svg data-icon />'),
      }),
    );
    expect(html).toContain('data-catalog-example');
    expect(html).toContain('data-align="glyph"');
    expect(html).toContain('data-component="list-header"');
    expect(html).toContain('data-catalog-example-label');
    expect(html).toContain('data-width="content"');
    // The label wraps in a narrow stage instead of running past it.
    expect(html).toContain('data-wrap="true"');
    // The note is ListInsetText + quiet compact Text.
    expect(html).toMatch(
      /data-catalog-example-note[^>]*class="kui-list-inset-text kui-catalog-example__note"[\s\S]*data-tone="quiet" data-size="compact"[^>]*>A note\./,
    );
    expect(html).toContain('<svg data-icon />');
    expect(html).not.toContain('kui-catalog-example__specimen');
  });

  it('defaults to no inset and omits the note when absent', () => {
    const html = asHtml(
      CatalogExample({ label: 'Bare', children: raw('<b/>') }),
    );
    expect(html).toContain('data-align="none"');
    expect(html).not.toContain('kui-catalog-example__note');
  });

  it('renders the sidebar-width viewport', () => {
    const html = asHtml(
      CatalogExample({
        label: 'Project summary',
        viewport: { width: 'sidebar' },
        children: raw('<div data-sidebar-specimen />'),
      }),
    );
    expect(html).toContain('data-width="sidebar"');
  });

  it('renders catalog-owned viewport constraints and compact guidance', () => {
    const html = asHtml(
      CatalogExample({
        label: 'Layout',
        viewport: {
          layout: 'grid',
          width: 'wide',
          height: 'reduced',
          minHeight: 'short',
          frame: 'dashed',
          surface: 'lowered',
          overflow: 'auto-x',
          responsive: 'roomy-only',
          shadow: true,
          tokens: { '--kui-pane-width': '18rem' },
        },
        compactFallback: 'Open this specimen on a wider viewport.',
        children: raw('<div data-layout-specimen />'),
      }),
    );
    expect(html).toContain('class="kui-catalog-example__viewport"');
    expect(html).toContain('data-layout="grid"');
    expect(html).toContain('data-width="wide"');
    expect(html).toContain('data-height="reduced"');
    expect(html).toContain('data-min-height="short"');
    expect(html).toContain('data-frame="dashed"');
    expect(html).toContain('data-surface="lowered"');
    expect(html).toContain('data-overflow="auto-x"');
    expect(html).toContain('data-responsive="roomy-only"');
    expect(html).toContain('data-shadow="true"');
    expect(html).not.toContain('data-fill-children');
    expect(html).toContain('style="--kui-pane-width:18rem"');
    expect(html).toMatch(
      /class="kui-text kui-catalog-example__compact-fallback"[^>]*>Open this specimen on a wider viewport\./,
    );
  });

  it('names the frame as a CSS anchor beside its public tokens', () => {
    const html = asHtml(
      CatalogExample({
        label: 'Anchored Popup',
        viewport: {
          width: 'full',
          minHeight: 'app',
          anchorName: '--app-shell-main',
          tokens: { '--kui-pane-width': '18rem' },
        },
        children: raw('<div popover="manual" />'),
      }),
    );
    expect(html).toContain('data-min-height="app"');
    expect(html).toContain(
      'style="--kui-pane-width:18rem;anchor-name:--app-shell-main"',
    );
    expect(
      asHtml(
        CatalogExample({
          viewport: { anchorName: '--shell_main-2' },
          children: raw('<b/>'),
        }),
      ),
    ).toContain('style="anchor-name:--shell_main-2"');
  });

  it('omits the viewport style when no tokens or anchor are supplied', () => {
    expect(
      asHtml(
        CatalogExample({ viewport: { tokens: {} }, children: raw('<b/>') }),
      ),
    ).not.toContain('style=');
  });

  it.each(['app-shell-main', '--', '--app shell', '--app;color:red', '-app'])(
    'rejects %j as a viewport anchor name',
    (anchorName) => {
      expect(() =>
        CatalogExample({
          viewport: { anchorName: anchorName as `--${string}` },
          children: raw('<b/>'),
        }),
      ).toThrow(/anchorName must be a CSS dashed-ident/);
    },
  );

  it('renders a content column and aligns it only when a width is set', () => {
    const centered = asHtml(
      CatalogExample({
        viewport: { contentWidth: 'medium', contentAlign: 'center' },
        children: raw('<b/>'),
      }),
    );
    expect(centered).toContain('data-content-width="medium"');
    expect(centered).toContain('data-content-align="center"');
    const alignOnly = asHtml(
      CatalogExample({
        viewport: { contentAlign: 'center' },
        children: raw('<b/>'),
      }),
    );
    expect(alignOnly).not.toContain('data-content-align');
    expect(alignOnly).not.toContain('data-content-width');

    const css = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/catalog/components/catalog-example.css',
      ),
      'utf8',
    );
    const columns = Object.fromEntries(
      [
        ...css.matchAll(
          /\[data-content-width="([a-z]+)"\] \{\s*--_kui-catalog-example-content-width: remify\((\d+)px\);/g,
        ),
      ].map(([, name, px]) => [name, Number(px)]),
    );
    expect(columns).toEqual({ compact: 440, medium: 640, wide: 864 });
    expect(css).toMatch(
      /\[data-min-height="app"\] \{\s*min-height: remify\(592px\);/,
    );
    expect(css).toContain('[data-content-width] > :not([popover])');
  });

  it('offers an application-sized specimen frame taller than the component heights', () => {
    expect(
      asHtml(
        CatalogExample({
          viewport: { width: 'full', height: 'app' },
          children: raw('<div data-app-specimen />'),
        }),
      ),
    ).toContain('data-height="app"');
    const css = readFileSync(
      resolve(
        import.meta.dirname,
        '../../src/catalog/components/catalog-example.css',
      ),
      'utf8',
    );
    const heights = Object.fromEntries(
      [
        ...css.matchAll(
          /\[data-height="([a-z]+)"\] \{\s*height: remify\((\d+)px\);/g,
        ),
      ].map(([, name, px]) => [name, Number(px)]),
    );
    expect(heights.app).toBe(592);
    expect(heights.app).toBeGreaterThan(
      Math.max(
        heights.short!,
        heights.reduced!,
        heights.medium!,
        heights.tall!,
      ),
    );
  });

  it('omits the label ListHeader for a bare specimen', () => {
    const html = asHtml(
      CatalogExample({ children: raw('<b data-specimen />') }),
    );
    expect(html).toContain('data-catalog-example');
    expect(html).not.toContain('data-component="list-header"');
    expect(html).toContain('<b data-specimen />');
  });

  it('names a labelled example as a region and leaves an unlabeled one generic', () => {
    const labelled = asHtml(
      CatalogExample({ label: 'Default', children: raw('<i/>') }),
    );
    expect(labelled).toMatch(/<section[^>]*aria-label="Default"/);
    const unlabeled = asHtml(CatalogExample({ children: raw('<i/>') }));
    expect(unlabeled).not.toContain('aria-label');
  });

  it('stacks examples under a labeled region', () => {
    const html = asHtml(
      CatalogExampleStack({ label: 'Variants', children: raw('<section/>') }),
    );
    expect(html).toContain('data-catalog-example-stack');
    expect(html).toContain('<section');
    expect(html).toContain('aria-label="Variants"');
    expect(html).toContain('<section/>');
  });

  it('keeps a reading measure by default and spans the stage when full', () => {
    const reading = asHtml(CatalogExampleStack({ children: raw('<i/>') }));
    expect(reading).not.toContain('data-width');
    expect(
      asHtml(CatalogExampleStack({ width: 'reading', children: raw('<i/>') })),
    ).not.toContain('data-width');
    expect(
      asHtml(CatalogExampleStack({ width: 'full', children: raw('<i/>') })),
    ).toContain('data-width="full"');
    const spoofed = asHtml(
      CatalogExampleStack({
        rootAttributes: { 'data-width': 'full' } as Record<string, string>,
        children: raw('<i/>'),
      }),
    );
    expect(spoofed).not.toContain('data-width');
  });

  it('places safe authoring metadata on the intended example roots', () => {
    const example = asHtml(
      CatalogExample({
        rootAttributes: {
          'data-demo': 'button',
          'data-review': 'ready',
        },
        children: raw('<button/>'),
      }),
    );
    expect(example).toContain(
      '<section data-demo="button" data-review="ready" class="kui-catalog-example" data-catalog-example data-align="none">',
    );

    const stack = asHtml(
      CatalogExampleStack({
        rootAttributes: { 'data-demo': 'buttons' },
        children: raw('<section/>'),
      }),
    );
    expect(stack).toContain(
      '<section data-demo="buttons" class="kui-catalog-example-stack" data-catalog-example-stack>',
    );
  });

  it('filters structurally widened attributes and preserves helper-owned semantics', () => {
    const exampleAttributes = {
      'data-demo': 'safe',
      'DATA-ALIGN': 'glyph',
      'Data-Catalog-Example': 'unsafe',
      'Data-Catalog-Example-Stack': 'unsafe',
      'Data-Catalog-Example-Label': 'unsafe',
      'Data-Catalog-Example-Note': 'unsafe',
      role: 'presentation',
    } as Record<string, string>;
    const example = asHtml(
      CatalogExample({
        align: 'inline-control',
        rootAttributes: exampleAttributes,
        children: raw('<button/>'),
      }),
    );
    expect(example).toContain('data-demo="safe"');
    expect(example).toContain('data-catalog-example');
    expect(example).toContain('data-align="inline-control"');
    expect(example).not.toContain('unsafe');
    expect(example).not.toContain('role="presentation"');
    expect(example.match(/data-align=/g)).toHaveLength(1);

    const stackAttributes = {
      'data-demo': 'safe-stack',
      'Data-Catalog-Example-Stack': 'unsafe',
      'Data-Catalog-Example': 'unsafe',
      'Data-Align': 'glyph',
      class: 'unsafe-class',
    } as Record<string, string>;
    const stack = asHtml(
      CatalogExampleStack({
        rootAttributes: stackAttributes,
        children: raw('<section/>'),
      }),
    );
    expect(stack).toContain('data-demo="safe-stack"');
    expect(stack).toContain('data-catalog-example-stack');
    expect(stack).not.toContain('unsafe');
    expect(stack.match(/data-catalog-example-stack/g)).toHaveLength(1);
  });

  it('rejects protected structural metadata at the typed boundary', () => {
    CatalogExample({
      // @ts-expect-error CatalogExample owns its structural marker.
      rootAttributes: { 'data-catalog-example': 'unsafe' },
    });
    CatalogExample({
      // @ts-expect-error CatalogExample owns its alignment marker.
      rootAttributes: { 'data-align': 'glyph' },
    });
    CatalogExampleStack({
      // @ts-expect-error CatalogExampleStack owns its structural marker.
      rootAttributes: { 'data-catalog-example-stack': 'unsafe' },
    });
  });
});

describe('wireCatalog', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function mountShell(html: string): HTMLElement {
    const root = document.createElement('div');
    root.innerHTML = html;
    document.body.append(root);
    return root;
  }

  it('reports viewport preset choices, Fill Stage as undefined', () => {
    const root = mountShell(
      String(
        Catalog({
          brand: { title: 'Viewports' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          viewportPresets: [{ value: 'phone', label: 'Phone', width: 390 }],
          viewportPreset: 'phone',
        }),
      ),
    );
    const onSelectViewport = vi.fn();
    const dispose = wireCatalog(root, { onSelect: () => {}, onSelectViewport });
    root.querySelector<HTMLElement>('[data-viewport-choice="phone"]')!.click();
    root.querySelector<HTMLElement>('[data-viewport-choice=""]')!.click();
    expect(onSelectViewport.mock.calls).toEqual([['phone'], [undefined]]);
    // An item that lost its choice marker reports nothing.
    const item = root.querySelector<HTMLElement>(
      '[data-viewport-choice="phone"]',
    )!;
    item.removeAttribute('data-viewport-choice');
    item.click();
    expect(onSelectViewport).toHaveBeenCalledTimes(2);
    dispose();
    root.querySelector<HTMLElement>('[data-viewport-choice=""]')!.click();
    expect(onSelectViewport).toHaveBeenCalledTimes(2);
  });

  it('reports optional display actions and leaves state and persistence with the app', () => {
    const root = mountShell(
      String(
        Catalog({
          brand: { title: 'Display' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          increasedContrast: false,
          reducedMotion: true,
          backgroundControl: true,
        }),
      ),
    );
    const onToggleContrast = vi.fn();
    const onToggleMotion = vi.fn();
    const onSelectBackground = vi.fn();
    const dispose = wireCatalog(root, {
      onSelect: () => {},
      onToggleContrast,
      onToggleMotion,
      onSelectBackground,
    });
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-contrast"]')!
      .click();
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-motion"]')!
      .click();
    root
      .querySelector<HTMLElement>('[data-background-choice="surface"]')!
      .click();
    expect(onToggleContrast).toHaveBeenCalledOnce();
    expect(onToggleMotion).toHaveBeenCalledOnce();
    expect(onSelectBackground).toHaveBeenCalledExactlyOnceWith('surface');
    expect(
      root
        .querySelector('[data-action="catalog-toggle-contrast"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('false');
    root
      .querySelector<HTMLElement>('[data-action="catalog-select-background"]')!
      .setAttribute('data-background-choice', 'invalid');
    root
      .querySelector<HTMLElement>('[data-action="catalog-select-background"]')!
      .click();
    expect(onSelectBackground).toHaveBeenCalledOnce();
    dispose();
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-contrast"]')!
      .click();
    expect(onToggleContrast).toHaveBeenCalledOnce();
  });

  it('filters entry and heading names across groups, then restores the query after a rerender', async () => {
    const props = {
      brand: { title: 'Acme' },
      sections,
      active: 'button',
      content: raw('<b/>'),
      secondarySections: {
        label: 'Ecosystem',
        collapsible: true,
        expanded: false,
        sections: [
          { category: 'Forms', entries: [{ id: 'wa-input', name: 'Input' }] },
        ],
      },
    };
    const root = mountShell(String(Catalog(props)));
    const dispose = wireCatalog(root, { onSelect: () => {} });
    const input = () =>
      root.querySelector<HTMLElement>('[data-catalog-filter]')!;
    const clear = () =>
      root.querySelector<HTMLElement>('[data-action="catalog-clear-filter"]')!;
    const visible = () =>
      Array.from(
        root.querySelectorAll<HTMLElement>('[data-catalog-entry-name]'),
      )
        .filter((entry) => !entry.hidden)
        .map((entry) => entry.dataset.catalogEntryName);
    const type = (value: string) => {
      input().textContent = value;
      input().dispatchEvent(new Event('input', { bubbles: true }));
    };
    type('bUt');
    expect(visible()).toEqual(['Button']);
    expect(
      root.querySelector('[data-catalog-section="Feedback"]'),
    ).toHaveProperty('hidden', true);
    type('controls');
    expect(visible()).toEqual(['Button', 'Select']);
    type('ecosystem');
    expect(visible()).toEqual(['Input']);
    expect(root.querySelector('[data-catalog-secondary-group]')).toHaveProperty(
      'hidden',
      false,
    );
    expect(
      root
        .querySelector('[data-catalog-secondary-group] [aria-expanded]')
        ?.getAttribute('aria-expanded'),
    ).toBe('true');
    expect(
      root
        .querySelector(
          '[data-catalog-secondary-group] [data-component="disclosure-arrow"]',
        )
        ?.getAttribute('data-open'),
    ).toBe('true');
    type('nothing');
    expect(visible()).toEqual([]);
    expect(clear().style.display).toBe('');
    expect(
      root
        .querySelector('[data-catalog-filter-empty]')
        ?.getAttribute('data-visible'),
    ).toBe('true');
    clear().click();
    expect(input().textContent).toBe('');
    expect(clear().style.display).toBe('none');
    expect(visible()).toEqual(['Button', 'Select', 'Banner', 'Input']);
    type('nothing');
    root.innerHTML = String(Catalog(props));
    await vi.waitFor(() => expect(input().textContent).toBe('nothing'));
    expect(visible()).toEqual([]);
    const field = () =>
      root.querySelector<HTMLElement>('[data-component="search-field"]')!;
    field().dataset.placeholderVisible = 'true';
    await vi.waitFor(() =>
      expect(field().dataset.placeholderVisible).toBe('false'),
    );
    expect(input().textContent).toBe('nothing');
    type('');
    expect(field().dataset.placeholderVisible).toBe('true');
    expect(visible()).toEqual(['Button', 'Select', 'Banner', 'Input']);
    expect(
      root
        .querySelector('[data-catalog-secondary-collapsed]')
        ?.getAttribute('data-catalog-secondary-collapsed'),
    ).toBe('true');
    expect(
      root
        .querySelector(
          '[data-catalog-secondary-group] [data-component="disclosure-arrow"]',
        )
        ?.getAttribute('data-open'),
    ).toBe('false');
    expect(
      root
        .querySelector('[data-catalog-filter-empty]')
        ?.getAttribute('data-visible'),
    ).toBe('false');
    const unrelated = document.createElement('input');
    root.append(unrelated);
    unrelated.dispatchEvent(new Event('input', { bubbles: true }));
    unrelated.click();
    root.innerHTML = String(Catalog(props));
    await Promise.resolve();
    expect(input().textContent).toBe('');
    dispose();
  });

  it('filters an always-open secondary group without a disclosure control', () => {
    const root = mountShell(
      String(
        Catalog({
          brand: { title: 'Other package' },
          sections: [],
          active: 'item',
          content: raw('<b/>'),
          secondarySections: {
            label: 'More',
            sections: [
              {
                category: 'Utilities',
                entries: [{ id: 'item', name: 'Item' }],
              },
            ],
          },
        }),
      ),
    );
    const dispose = wireCatalog(root, { onSelect: () => {} });
    const input = root.querySelector<HTMLElement>('[data-catalog-filter]')!;
    input.textContent = 'item';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(root.querySelector('[data-item-id="item"]')).toHaveProperty(
      'hidden',
      false,
    );
    expect(root.querySelector('[data-catalog-secondary-group]')).toHaveProperty(
      'hidden',
      false,
    );
    dispose();
  });

  function stubAnimationFrames(): {
    run: (id: number) => void;
    cancel: ReturnType<typeof vi.fn>;
  } {
    let nextId = 0;
    const frames = new Map<number, FrameRequestCallback>();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      const id = ++nextId;
      frames.set(id, callback);
      return id;
    });
    const cancel = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation((id) => frames.delete(id));
    return {
      run: (id) => {
        const callback = frames.get(id);
        frames.delete(id);
        callback?.(0);
      },
      cancel,
    };
  }

  it('wires the sidebar like a Workbench rail and closes its open overlay on a selection', () => {
    const collapsed = signal(false);
    const root = mountShell(
      String(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          collapsed: collapsed.value,
        }),
      ),
    );
    const rail = root.querySelector<HTMLElement>('#kui-catalog-left-rail')!;
    const real = window.getComputedStyle.bind(window);
    let overlaid = false;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const style = real(element);
      if (element !== rail) return style;
      return new Proxy(style, {
        get: (target, property) =>
          property === 'position'
            ? overlaid
              ? 'absolute'
              : 'relative'
            : Reflect.get(target, property),
      });
    });
    const selected: string[] = [];
    const dispose = wireCatalog(root, {
      onSelect: (id) => selected.push(id),
      collapsed,
    });
    const select = () =>
      root.querySelector<HTMLElement>('[data-item-id="select"]')!.click();
    // Inline, choosing an entry leaves the sidebar open.
    select();
    expect(selected).toEqual(['select']);
    expect(collapsed.value).toBe(false);
    // As an open overlay, choosing an entry closes it.
    overlaid = true;
    select();
    expect(collapsed.value).toBe(true);
    // Already closed, nothing more to do.
    select();
    expect(collapsed.value).toBe(true);
    dispose();
  });

  it('passes the header and footer placement through to its Workbench', () => {
    const pinned = String(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'select',
        content: raw('<b/>'),
        status: raw('<output>Ready</output>'),
      }),
    );
    expect(pinned).toContain('class="kui-pane__footer');
    // Pinned by default, but the entry pane lets its chrome scroll with the
    // preview when it is short, so large text never squeezes the preview out.
    expect(pinned).toContain('data-chrome-placement="auto"');
    const scrolling = String(
      Catalog({
        brand: { title: 'X' },
        sections,
        active: 'select',
        content: raw('<b/>'),
        status: raw('<output>Ready</output>'),
        headerPlacement: 'scroll',
        footerPlacement: 'scroll',
      }),
    );
    // The entry pane's header and footer chrome join its scrolling content.
    const host = document.createElement('div');
    host.innerHTML = scrolling;
    const pane = host.querySelector(
      '#kui-catalog > .kui-workbench__center > [data-workbench-main] > [data-component="pane"]',
    )!;
    expect(pane.querySelector(':scope > .kui-pane__header')).toBeNull();
    expect(pane.querySelector(':scope > .kui-pane__footer')).toBeNull();
    expect(
      pane.querySelector(':scope > .kui-pane__content output'),
    ).not.toBeNull();
  });

  it('forwards sidebar and toolbar configuration to its Workbench', () => {
    const host = document.createElement('div');
    const render = (props: Partial<Parameters<typeof Catalog>[0]>) => {
      host.innerHTML = String(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'select',
          content: raw('<b/>'),
          ...props,
        }),
      );
      return {
        rail: host.querySelector<HTMLElement>('#kui-catalog-left-rail')!,
        toolbar: (label: string) =>
          host.querySelector<HTMLElement>(
            `[data-component="toolbar"][aria-label="${label}"]`,
          )!,
      };
    };

    // Defaults: a fixed 288px rail with no separator handle, a wrapping entry
    // toolbar, divider-free toolbars (the panes draw scroll dividers), and a
    // footer toolbar that stacks when narrow.
    const defaults = render({});
    expect(defaults.rail.getAttribute('style')).toContain('288px');
    expect(defaults.rail.querySelector('[role="separator"]')).toBeNull();
    expect(defaults.rail.dataset.responsiveOverlayAt).toBe('narrow');
    expect(defaults.rail.dataset.compactOverlay).toBe('inset');
    expect(
      defaults.toolbar('X Catalog Header').hasAttribute('divider-sides'),
    ).toBe(false);
    expect(defaults.toolbar('Select Header').dataset.responsive).toBe('wrap');
    const footer = defaults.toolbar('Select Resources');
    expect(footer.hasAttribute('divider-sides')).toBe(false);
    expect(footer.dataset.responsive).toBe('stack');
    expect(footer.dataset.responsiveAt).toBe('narrow');

    const configured = render({
      sidebar: {
        size: 320,
        resizable: { min: 200, max: 400 },
        responsiveOverlayAt: 'compact',
        compactOverlay: 'full',
        collapseMotion: 'none',
        toolbar: { dividerSides: 'b' },
      },
      mainToolbar: { responsive: 'stack', dividerSides: 't' },
      footerToolbar: {
        dividerSides: 't',
        responsive: 'none',
        responsiveAt: 'compact',
        centerAlign: 'stretch',
        safeAreaEdges: ['block-end'],
      },
    });
    expect(configured.rail.getAttribute('style')).toContain('320px');
    const handle = configured.rail.querySelector('[role="separator"]')!;
    expect(handle.getAttribute('aria-valuemin')).toBe('200');
    expect(handle.getAttribute('aria-valuemax')).toBe('400');
    expect(handle.getAttribute('aria-valuenow')).toBe('320');
    expect(configured.rail.dataset.responsiveOverlayAt).toBe('compact');
    expect(configured.rail.dataset.compactOverlay).toBe('full');
    expect(configured.rail.dataset.collapseMotion).toBe('none');
    // The Catalog keeps its own labels whatever the configuration says.
    const sidebarToolbar = configured.toolbar('X Catalog Header');
    expect(sidebarToolbar.getAttribute('divider-sides')).toBe('b');
    const main = configured.toolbar('Select Header');
    expect(main.dataset.responsive).toBe('stack');
    expect(main.getAttribute('divider-sides')).toBe('t');
    const configuredFooter = configured.toolbar('Select Resources');
    expect(configuredFooter.getAttribute('divider-sides')).toBe('t');
    expect(configuredFooter.dataset.responsive).toBe('none');
    expect(configuredFooter.dataset.responsiveAt).toBe('compact');
    expect(configuredFooter.dataset.centerAlign).toBe('stretch');
    expect(configuredFooter.dataset.safeAreaBlockEnd).toBe('true');

    // An explicitly undefined policy keeps the Catalog's default.
    const undefinedPolicy = render({
      mainToolbar: { responsive: undefined },
      footerToolbar: { responsive: undefined },
    });
    expect(undefinedPolicy.toolbar('Select Header').dataset.responsive).toBe(
      'wrap',
    );
    expect(undefinedPolicy.toolbar('Select Resources').dataset.responsive).toBe(
      'stack',
    );
  });

  it('writes sidebar resizes to the app-owned size signal', () => {
    const size = signal(300);
    const storage = new Map<string, string>();
    const root = mountShell(
      String(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          sidebar: { resizable: true, size: size.value },
        }),
      ),
    );
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    const dispose = wireCatalog(root, {
      onSelect: () => {},
      sidebarSize: size,
      sidebarStorageKey: 'catalog-sidebar',
    });
    const handle = root.querySelector<HTMLElement>(
      '#kui-catalog-left-rail [role="separator"]',
    )!;
    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(size.value).toBe(316);
    expect(storage.get('catalog-sidebar')).toBe('316');
    dispose();
  });

  it('renders an entry settings pane only when the entry supplies settings', () => {
    const base = {
      brand: { title: 'X' },
      sections,
      active: 'button',
      content: raw('<b/>'),
    };
    const host = document.createElement('div');
    host.innerHTML = asHtml(
      Catalog({ ...base, settings: raw('<p data-settings-body>Tone</p>') }),
    );
    const catalog = host.querySelector<HTMLElement>('.kui-catalog')!;
    expect(catalog.getAttribute('data-settings-collapsed')).toBe('false');
    const pane = host.querySelector<HTMLElement>('#kui-catalog-right-rail')!;
    expect(pane).not.toBeNull();
    expect(pane.querySelector('[data-settings-body]')).not.toBeNull();
    expect(pane.textContent).toContain('Settings');
    const hide = pane.querySelector<HTMLElement>(
      '[data-action="catalog-toggle-settings"]',
    )!;
    expect(hide.getAttribute('aria-label')).toBe('Hide Settings');

    // Collapsed, the standard toggle moves to the end of the entry toolbar.
    host.innerHTML = asHtml(
      Catalog({
        ...base,
        settings: raw('<p>Tone</p>'),
        settingsCollapsed: true,
        settingsPanel: { title: 'Inspector' },
        toggleSettingsAction: 'inspector-toggle',
      }),
    );
    expect(
      host
        .querySelector('.kui-catalog')!
        .getAttribute('data-settings-collapsed'),
    ).toBe('true');
    expect(
      host
        .querySelector('[data-action="inspector-toggle"]')!
        .getAttribute('aria-label'),
    ).toBe('Show Inspector');

    // Without settings: no pane, no toggle, no state attribute.
    for (const settings of [undefined, null, false] as const) {
      host.innerHTML = asHtml(Catalog({ ...base, settings }));
      expect(host.querySelector('#kui-catalog-right-rail')).toBeNull();
      expect(
        host.querySelector('[data-action="catalog-toggle-settings"]'),
      ).toBeNull();
      expect(
        host
          .querySelector('.kui-catalog')!
          .hasAttribute('data-settings-collapsed'),
      ).toBe(false);
    }
  });

  it('flips the app-owned settings signal from the toggle and reports it', () => {
    const settingsCollapsed = signal(false);
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          settings: raw('<p>Tone</p>'),
          settingsCollapsed: settingsCollapsed.value,
        }),
      ),
    );
    const onToggleSettings = vi.fn(() => settingsCollapsed.value);
    const stop = wireCatalog(root, {
      onSelect: () => {},
      settingsCollapsed,
      onToggleSettings,
    });
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-settings"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(settingsCollapsed.value).toBe(true);
    // The callback sees the already-flipped value.
    expect(onToggleSettings).toHaveReturnedWith(true);
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-settings"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(settingsCollapsed.value).toBe(false);
    stop();
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-settings"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(settingsCollapsed.value).toBe(false);
    expect(onToggleSettings).toHaveBeenCalledTimes(2);
  });

  it('reports the settings toggle without a signal and writes settings resizes', () => {
    const size = signal(288);
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          settings: raw('<p>Tone</p>'),
          settingsPanel: { resizable: true, size: size.value },
        }),
      ),
    );
    const onToggleSettings = vi.fn();
    const stop = wireCatalog(root, {
      onSelect: () => {},
      onToggleSettings,
      settingsSize: size,
      settingsStorageKey: 'catalog-settings',
    });
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-settings"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onToggleSettings).toHaveBeenCalledTimes(1);
    const handle = root.querySelector<HTMLElement>(
      '#kui-catalog-right-rail [role="separator"]',
    )!;
    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(size.value).not.toBe(288);
    expect(storage.get('catalog-settings')).toBe(String(size.value));
    stop();
  });

  it('reveals an exact sidebar id after render without moving focus', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
    } as MediaQueryList);
    const frames = stubAnimationFrames();
    const root = mountShell(
      '<button autofocus>Focus owner</button><button data-item-id="entry">Other</button><button data-item-id="entry&quot;]">Target</button>',
    );
    const target = root.querySelectorAll<HTMLElement>('[data-item-id]')[1]!;
    const scrollIntoView = vi.fn();
    target.scrollIntoView = scrollIntoView;
    const focusOwner = root.querySelector<HTMLElement>('[autofocus]')!;
    focusOwner.focus();

    revealCatalogEntry(root, 'entry"]', {
      block: 'center',
      inline: 'end',
      behavior: 'smooth',
    });
    expect(scrollIntoView).not.toHaveBeenCalled();
    frames.run(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'center',
      inline: 'end',
      behavior: 'smooth',
    });
    expect(document.activeElement).toBe(focusOwner);
  });

  it('honors the compact media guard and permits an explicit all-size reveal', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
    } as MediaQueryList);
    const frames = stubAnimationFrames();
    const root = mountShell('<button data-item-id="button">Button</button>');
    const item = root.querySelector<HTMLElement>('[data-item-id]')!;
    const scrollIntoView = vi.fn();
    item.scrollIntoView = scrollIntoView;

    const cancelSuppressedReveal = revealCatalogEntry(root, 'button');
    cancelSuppressedReveal();
    frames.run(1);
    expect(scrollIntoView).not.toHaveBeenCalled();

    revealCatalogEntry(root, 'button', { media: false });
    frames.run(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'auto',
    });
  });

  it('reports sidebar selection and mirrors it into the URL', () => {
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          theme: 'light',
        }),
      ),
    );
    const onSelect = vi.fn();
    const stop = wireCatalog(root, { onSelect, urlParam: 'component' });

    root
      .querySelector<HTMLElement>('[data-item-id="select"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).toHaveBeenCalledWith('select');
    expect(new URL(location.href).searchParams.get('component')).toBe('select');
    stop();
  });

  it('cancels stale and disposed selection reveals during rapid changes', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
    } as MediaQueryList);
    const frames = stubAnimationFrames();
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
        }),
      ),
    );
    const stop = wireCatalog(root, {
      onSelect: vi.fn(),
      revealSelection: true,
    });

    root
      .querySelector<HTMLElement>('[data-item-id="select"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    root
      .querySelector<HTMLElement>('[data-item-id="button"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(frames.cancel).toHaveBeenCalledWith(1);

    stop();
    expect(frames.cancel).toHaveBeenLastCalledWith(2);
  });

  it('reports collapse and theme toggles, and related-entry selection', () => {
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'select',
          content: raw('<b/>'),
          theme: 'dark',
        }),
      ),
    );
    const onSelect = vi.fn();
    const onToggleSidebar = vi.fn();
    const onToggleTheme = vi.fn();
    const stop = wireCatalog(root, {
      onSelect,
      onToggleSidebar,
      onToggleTheme,
    });

    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-sidebar"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-theme"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    // Choosing an item from the footer related-entries popup menu navigates.
    root
      .querySelector<HTMLElement>(
        '[data-catalog-related] [data-item-id="button"]',
      )!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).toHaveBeenCalledWith('button');
    stop();
  });

  it('reports the secondary-group disclosure toggle', () => {
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          secondarySections: {
            label: 'Eco',
            collapsible: true,
            expanded: false,
            sections: [],
          },
        }),
      ),
    );
    const onSelect = vi.fn();
    const onToggleSecondary = vi.fn();
    const stop = wireCatalog(root, { onSelect, onToggleSecondary });
    root
      .querySelector<HTMLElement>('[data-action="catalog-toggle-secondary"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onToggleSecondary).toHaveBeenCalledTimes(1);
    stop();
  });

  it('routes scoped disclosures and filters to the owning package and finds the selected entry across groups', () => {
    const groups = ['lib', 'donor'].map((id) => ({
      id,
      label: id,
      collapsible: true,
      expanded: true,
      tagFilter: { tag: 'Hidden', label: 'Show Hidden', show: false },
      sections: [
        {
          category: 'Actions',
          entries: [
            {
              id: id + ':button',
              name: id + ' button',
              related: [
                {
                  id: 'lib:button',
                  name: 'Button',
                  group: 'Uses',
                  description: 'lib',
                },
                {
                  id: 'app:button',
                  name: 'Button',
                  group: 'Used by',
                  description: 'app',
                },
              ],
            },
          ],
        },
      ],
    }));
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'Catalog' },
          sections: [],
          secondarySections: groups,
          active: 'donor:button',
          content: raw('<b/>'),
        }),
      ),
    );
    const toggle = vi.fn();
    const filter = vi.fn();
    const stop = wireCatalog(root, {
      onSelect: vi.fn(),
      onToggleSecondary: toggle,
      onToggleSecondaryFilter: filter,
    });
    const group = root.querySelector('[data-catalog-group-id="donor"]')!;
    group
      .querySelector<HTMLElement>('[data-action="catalog-toggle-secondary"]')!
      .click();
    const input = group.querySelector<HTMLInputElement>(
      '[data-action="catalog-toggle-secondary-filter"]',
    )!;
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(toggle.mock.calls).toEqual([['donor']]);
    expect(filter.mock.calls).toEqual([[true, 'donor']]);
    expect(
      root.querySelector('[aria-label="donor button Header"]'),
    ).not.toBeNull();
    expect(root.querySelector('[data-catalog-related]')?.textContent).toContain(
      'Used by',
    );
    stop();
  });

  it('reports the secondary-group tag-filter switch state', () => {
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
          secondarySections: {
            label: 'Eco',
            sections: [],
            tagFilter: {
              tag: 'Discouraged',
              label: 'Show Discouraged',
              show: false,
            },
          },
        }),
      ),
    );
    const onToggleSecondaryFilter = vi.fn();
    const stop = wireCatalog(root, {
      onSelect: vi.fn(),
      onToggleSecondaryFilter,
    });
    const input = root.querySelector<HTMLInputElement>(
      '[data-action="catalog-toggle-secondary-filter"]',
    )!;
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.checked = false;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onToggleSecondaryFilter.mock.calls).toEqual([[true], [false]]);
    stop();
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onToggleSecondaryFilter).toHaveBeenCalledTimes(2);
  });

  it('ignores a related-menu item with no id', () => {
    const root = mountShell(
      '<div data-catalog-related><button class="kui-popup-menu__item" data-action="catalog-select">no id</button></div>',
    );
    const onSelect = vi.fn();
    const stop = wireCatalog(root, { onSelect });
    root
      .querySelector<HTMLElement>('[data-action="catalog-select"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).not.toHaveBeenCalled();
    stop();
  });

  it('stops responding after disposal', () => {
    const root = mountShell(
      asHtml(
        Catalog({
          brand: { title: 'X' },
          sections,
          active: 'button',
          content: raw('<b/>'),
        }),
      ),
    );
    const onSelect = vi.fn();
    wireCatalog(root, { onSelect })();
    root
      .querySelector<HTMLElement>('[data-item-id="select"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  describe('UX Review', () => {
    const shell = (projectDirectory?: string) =>
      mountShell(
        asHtml(
          Catalog({
            brand: { title: 'X' },
            sections,
            active: 'button',
            content: raw('<b/>'),
            uxReview: projectDirectory ? { projectDirectory } : undefined,
          }),
        ),
      );
    const settle = () =>
      new Promise((resolve) => globalThis.setTimeout(resolve, 0));
    const serve = (body: unknown, ok = true) =>
      vi
        .spyOn(window, 'fetch')
        .mockResolvedValue({ ok, json: async () => body } as Response);

    it('reports the project the page server names, once', async () => {
      const fetch = serve({ projectDirectory: '/work/x' });
      const onUxReviewProject = vi.fn();
      const stop = wireCatalog(shell(), {
        onSelect: vi.fn(),
        onUxReviewProject,
      });
      await settle();
      expect(fetch).toHaveBeenCalledOnce();
      expect(String(fetch.mock.calls[0]![0])).toBe(
        new URL('__ux-review/project.json', location.href).href,
      );
      expect(onUxReviewProject).toHaveBeenCalledExactlyOnceWith('/work/x');
      stop();
    });

    it('stays silent without the endpoint, after disposal, or when not asked', async () => {
      const onUxReviewProject = vi.fn();
      serve({}, false);
      wireCatalog(shell(), { onSelect: vi.fn(), onUxReviewProject })();
      serve({ projectDirectory: '/work/x' });
      const stop = wireCatalog(shell(), {
        onSelect: vi.fn(),
        onUxReviewProject,
      });
      stop();
      await settle();
      expect(onUxReviewProject).not.toHaveBeenCalled();
      const fetch = serve({ projectDirectory: '/work/x' });
      fetch.mockClear();
      wireCatalog(shell(), { onSelect: vi.fn() })();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('stamps the current page into the capture context as it is followed', async () => {
      serve({ projectDirectory: '/work/x' });
      const root = shell('/work/x');
      const stop = wireCatalog(root, {
        onSelect: vi.fn(),
        onUxReviewProject: vi.fn(),
      });
      const link = root.querySelector<HTMLAnchorElement>(
        'a[href^="uxreview://capture"]',
      )!;
      // Keep the test page from following the custom scheme.
      link.addEventListener('click', (event) => event.preventDefault());
      // Returns the page the click happened on alongside the stamped context.
      const contextAfterClick = () => {
        const page = location.href;
        link.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return [new URL(link.href).searchParams.get('context'), page];
      };
      history.replaceState(null, '', '?component=button');
      let [context, page] = contextAfterClick();
      expect(context).toBe(
        `X catalog\nSelected Controls: Button (button)\nPage: ${page}`,
      );
      // Followed again from another URL: the page line is replaced, not added.
      history.replaceState(null, '', '?component=button&theme=dark');
      [context, page] = contextAfterClick();
      expect(page).toContain('theme=dark');
      expect(context).toBe(
        `X catalog\nSelected Controls: Button (button)\nPage: ${page}`,
      );
      stop();
      await settle();
    });
  });
});
