import { describe, expect, it } from 'vitest';

import { paneConfigProps } from '../../src/components/layout/pane/model/pane-config-props.js';
import { Pane } from '../../src/components/layout/pane/pane.js';

describe('Pane', () => {
  it('renders one scrolling vertical content owner with separators off by default', () => {
    const html = String(Pane({ children: <span>Content</span> }));

    expect(html).toContain('class="kui-pane" data-component="pane"');
    expect(html).toContain('class="kui-pane__content kui-content"');
    expect(html).toContain('data-separator-block-start="false"');
    expect(html).toContain('data-separator-block-end="false"');
    expect(html).toContain('data-separator-inline-start="false"');
    expect(html).toContain('data-separator-inline-end="false"');
    expect(html).not.toContain('kui-pane__header');
    expect(html).not.toContain('kui-pane__footer');
  });

  it('organizes semantic header, content, and footer slots and opts into every edge', () => {
    const html = String(
      Pane({
        element: 'aside',
        contentElement: 'nav',
        id: 'workspace',
        label: 'Workspace',
        contentLabel: 'Workspace pages',
        className: 'rail',
        headerClassName: 'rail-header',
        contentClassName: 'rail-content',
        footerClassName: 'rail-footer',
        separators: ['block-start', 'block-end', 'inline-start', 'inline-end'],
        header: [<strong>Primary</strong>, <span>Secondary</span>],
        children: <a href="/inbox">Inbox</a>,
        footer: <small>Ready</small>,
        rootAttributes: { 'data-demo': 'pane' },
      }),
    );

    expect(html).toContain(
      '<aside data-demo="pane" class="kui-pane rail" id="workspace" data-component="pane"',
    );
    expect(html).toContain('aria-label="Workspace"');
    expect(html).toContain(
      '<header class="kui-pane__header kui-pane__toolbar rail-header" data-pane-header><strong>Primary</strong><span>Secondary</span></header>',
    );
    expect(html).toContain(
      '<nav class="kui-pane__content kui-content rail-content" aria-label="Workspace pages"><a href="/inbox">Inbox</a></nav>',
    );
    expect(html).toContain(
      '<footer class="kui-pane__footer rail-footer" data-pane-footer><small>Ready</small></footer>',
    );
    expect(html.match(/data-separator-[^=]+="true"/g)).toHaveLength(4);
  });

  it('compensates for safe areas on every side unless the app narrows the sides', () => {
    const all = String(Pane({ children: <span>Content</span> }));
    expect(all.match(/data-safe-area-[^=]+="true"/g)).toHaveLength(4);

    const narrowed = String(
      Pane({
        children: <span>Content</span>,
        safeAreaEdges: ['inline-start', 'block-end'],
      }),
    );
    expect(narrowed).toContain('data-safe-area-block-start="false"');
    expect(narrowed).toContain('data-safe-area-block-end="true"');
    expect(narrowed).toContain('data-safe-area-inline-start="true"');
    expect(narrowed).toContain('data-safe-area-inline-end="false"');

    const none = String(
      Pane({ children: <span>Content</span>, safeAreaEdges: [] }),
    );
    expect(none.match(/data-safe-area-[^=]+="false"/g)).toHaveLength(4);

    const forged = String(
      Pane({
        children: <span>Content</span>,
        rootAttributes: {
          // @ts-expect-error protected Pane safe-area state cannot be supplied by callers.
          'data-safe-area-block-start': 'false',
        },
      }),
    );
    expect(forged).toContain('data-safe-area-block-start="true"');
    expect(forged.match(/data-safe-area-block-start=/g)).toHaveLength(1);
  });

  it('opts into a protected deep content inset without changing the default', () => {
    expect(String(Pane({ children: <span>Body</span> }))).not.toContain(
      'data-deep-inset',
    );
    const html = String(
      Pane({
        children: <span>Body</span>,
        deepInset: true,
        rootAttributes: {
          // @ts-expect-error the Pane owns its deep inset state.
          'data-deep-inset': 'false',
        },
      }),
    );
    expect(html).toContain('data-deep-inset="true"');
    expect(html.match(/data-deep-inset=/g)).toHaveLength(1);
  });

  it('KF-RMEME0 opts into a protected parent fill without changing the content-height default', () => {
    expect(String(Pane({ children: <span>Body</span> }))).not.toContain(
      'data-fill',
    );
    expect(
      String(Pane({ children: <span>Body</span>, fill: false })),
    ).not.toContain('data-fill');
    const html = String(
      Pane({
        children: <span>Body</span>,
        fill: true,
        rootAttributes: {
          // @ts-expect-error the Pane owns its fill state.
          'data-fill': 'false',
        },
      }),
    );
    expect(html).toContain('data-fill="true"');
    expect(html.match(/data-fill=/g)).toHaveLength(1);

    const unprotected = String(
      Pane({
        children: <span>Body</span>,
        rootAttributes: { ['data-fill' as 'data-demo']: 'true' },
      }),
    );
    expect(unprotected).not.toContain('data-fill');
  });

  it('opts into protected scroll clearance without changing the default', () => {
    expect(String(Pane({ children: <span>Body</span> }))).not.toContain(
      'data-scroll-clearance',
    );
    for (const scrollClearance of ['block-start', 'block-end', 'both'] as const)
      expect(
        String(Pane({ children: <span>Body</span>, scrollClearance })),
      ).toContain(`data-scroll-clearance="${scrollClearance}"`);
    const forged = String(
      Pane({
        children: <span>Body</span>,
        scrollClearance: 'block-end',
        rootAttributes: {
          // @ts-expect-error the Pane owns its scroll clearance state.
          'data-scroll-clearance': 'both',
        },
      }),
    );
    expect(forged.match(/data-scroll-clearance=/g)).toHaveLength(1);
    expect(forged).toContain('data-scroll-clearance="block-end"');
  });

  it('opts a header into the protected overlay presentation without changing the default', () => {
    const header = <span>Head</span>;
    expect(String(Pane({ header, children: <span>Body</span> }))).not.toContain(
      'data-header-presentation',
    );
    expect(
      String(
        Pane({
          header,
          headerPresentation: 'docked',
          children: <span>B</span>,
        }),
      ),
    ).not.toContain('data-header-presentation');
    expect(
      String(
        Pane({
          header,
          headerPresentation: 'overlay',
          children: <span>B</span>,
        }),
      ),
    ).toContain('data-header-presentation="overlay"');
    // Without a header there is nothing to lay over the content.
    expect(
      String(Pane({ headerPresentation: 'overlay', children: <span>B</span> })),
    ).not.toContain('data-header-presentation');
    // The presentation and the wiring's measured gate stay Pane-owned.
    const forged = String(
      Pane({
        header,
        children: <span>Body</span>,
        rootAttributes: {
          // @ts-expect-error the Pane owns its header presentation.
          'data-header-presentation': 'overlay',
          // @ts-expect-error wireScrollDividers owns the measured gate.
          'data-header-overlay': 'measured',
        },
      }),
    );
    expect(forged).not.toContain('data-header-presentation');
    expect(forged).not.toContain('data-header-overlay');
  });

  it('opts into root focus and a protected persistent outline independently', () => {
    const plain = String(Pane({ children: <span>Body</span> }));
    expect(plain).not.toContain('tabindex=');
    expect(plain).not.toContain('data-outlined=');

    const html = String(
      Pane({
        children: <span>Body</span>,
        tabIndex: 0,
        outlined: true,
        rootAttributes: {
          // @ts-expect-error outline state belongs to Pane.
          'data-outlined': 'false',
        },
      }),
    );
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('data-outlined="true"');
    expect(html.match(/data-outlined=/g)).toHaveLength(1);
    expect(String(Pane({ tabIndex: -1 }))).toContain('tabindex="-1"');
  });

  it('pins its chrome by default and opts into yielding it when short', () => {
    expect(String(Pane({ children: <span>Body</span> }))).not.toContain(
      'data-chrome-placement',
    );
    expect(
      String(Pane({ children: <span>Body</span>, chromePlacement: 'fixed' })),
    ).not.toContain('data-chrome-placement');
    expect(
      String(
        Pane({
          header: <span>Head</span>,
          children: <span>Body</span>,
          chromePlacement: 'auto',
        }),
      ),
    ).toContain('data-chrome-placement="auto"');
    // The placement is structural: consumer metadata cannot claim it.
    expect(
      String(
        Pane({
          children: <span>Body</span>,
          rootAttributes: {
            'data-chrome-placement': 'auto',
          } as unknown as Record<`data-${string}`, string>,
        }),
      ),
    ).not.toContain('data-chrome-placement');
  });

  it('declares a compact chrome policy and open overlay chrome for its container', () => {
    const html = String(
      Pane({
        header: <span>Filters</span>,
        footer: <span>Status</span>,
        compactChrome: { header: 'overlay', footer: 'scroll' },
        compactChromeOpen: { header: true, footer: true },
        children: <span>Rows</span>,
      }),
    );
    expect(html).toContain('data-compact-header="overlay"');
    expect(html).toContain('data-compact-footer="scroll"');
    expect(html).toContain('data-compact-header-open=""');
    // Only overlay chrome opens.
    expect(html).not.toContain('data-compact-footer-open');
    const footerOverlay = String(
      Pane({
        footer: <span>Status</span>,
        compactChrome: { header: 'scroll', footer: 'overlay' },
        compactChromeOpen: { footer: true },
      }),
    );
    // A policy for a slot the pane does not render is dropped.
    expect(footerOverlay).not.toContain('data-compact-header');
    expect(footerOverlay).toContain('data-compact-footer-open=""');
    const fixed = String(
      Pane({
        header: <span>Title</span>,
        compactChrome: { header: 'fixed' },
        rootAttributes: { 'data-compact-header': 'scroll' },
      } as unknown as Parameters<typeof Pane>[0]),
    );
    expect(fixed).not.toContain('data-compact-header');
  });

  it('opts into sunken scroll painting without changing chrome or metadata ownership', () => {
    const normal = String(Pane({ children: <span>Body</span> }));
    expect(normal).not.toContain('data-appearance');
    for (const chromePlacement of ['fixed', 'auto'] as const) {
      const html = String(
        Pane({
          appearance: 'sunken',
          chromePlacement,
          header: <span>Head</span>,
          children: <span>Body</span>,
          footer: <span>Foot</span>,
          rootAttributes: {
            // @ts-expect-error appearance is owned by Pane.
            'data-appearance': 'default',
          },
        }),
      );
      expect(html).toContain('data-appearance="sunken"');
      expect(html).toContain('data-chrome-dividers="always"');
      expect(html.match(/data-appearance=/g)).toHaveLength(1);
      expect(html).toContain('kui-pane__header');
      expect(html).toContain('kui-pane__footer');
    }
  });

  it('protects structural data attributes while forwarding safe metadata', () => {
    const html = String(
      Pane({
        children: <span>Content</span>,
        rootAttributes: {
          'data-owner': 'application',
          // @ts-expect-error protected Pane state cannot be supplied by callers.
          'data-component': 'other',
        },
      }),
    );
    expect(html).toContain('data-owner="application"');
    expect(html).toContain('data-component="pane"');
    expect(html).not.toContain('data-component="other"');
  });

  it.each([
    ['article', 'main'],
    ['main', 'section'],
    ['section', 'div'],
  ] as const)(
    'renders a semantic %s root with %s content',
    (element, contentElement) => {
      const html = String(
        Pane({ element, contentElement, children: <span>Content</span> }),
      );

      expect(html).toContain(`<${element}`);
      expect(html).toContain(`<${contentElement} class="kui-pane__content`);
    },
  );

  // KF-TBCXTR: the app names its main column as a CSS anchor through a prop.
  it('names its root as a CSS anchor, forwarded through PaneConfig', () => {
    const named = String(
      Pane({ anchorName: '--app-main', children: <span>Content</span> }),
    );
    expect(named).toMatch(
      /class="kui-pane"[^>]*style="anchor-name:--app-main"/,
    );
    expect(String(Pane({ children: <span>Content</span> }))).not.toContain(
      'anchor-name',
    );
    expect(paneConfigProps({ anchorName: '--app-main' }).anchorName).toBe(
      '--app-main',
    );
    for (const bad of ['app-main', '--', '--a;color:red'])
      expect(() =>
        Pane({ anchorName: bad as `--${string}`, children: <span /> }),
      ).toThrow(/Pane anchorName must be a CSS dashed-ident/);
  });

  // KF-NV427Y: a pane opts its scroller out of scroll anchoring by prop.
  it('opts the content out of scroll anchoring, forwarded through PaneConfig', () => {
    expect(
      String(Pane({ scrollAnchoring: 'none', children: <span /> })),
    ).toContain('data-scroll-anchoring="none"');
    for (const props of [{}, { scrollAnchoring: 'auto' as const }])
      expect(String(Pane({ ...props, children: <span /> }))).not.toContain(
        'data-scroll-anchoring',
      );
    expect(
      String(
        Pane({
          rootAttributes: { 'data-scroll-anchoring': 'none' },
          children: <span />,
        }),
      ),
    ).not.toContain('data-scroll-anchoring');
    expect(paneConfigProps({ scrollAnchoring: 'none' }).scrollAnchoring).toBe(
      'none',
    );
  });
});
