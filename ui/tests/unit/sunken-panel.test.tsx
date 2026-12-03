import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { SunkenPanel } from '../../src/components/surfaces/sunken-panel/sunken-panel.js';
import { flex } from '../../src/shared/styles/css-values.js';

describe('SunkenPanel', () => {
  it('renders an unnamed vertical application surface by default', () => {
    const html = String(
      SunkenPanel({
        className: 'workspace',
        children: [<strong>Activity</strong>, <span>Ready</span>],
      }),
    );

    expect(html).toContain(
      'class="kui-sunken-panel workspace" data-component="sunken-panel" data-shape="rounded"',
    );
    expect(html).not.toContain('role=');
    expect(html).not.toContain('aria-label=');
    expect(html).toContain('data-flex="false"');
    expect(html).not.toContain('data-fill');
    expect(html).not.toContain('data-selection');
    expect(html).toContain('<strong>Activity</strong><span>Ready</span>');
  });

  it('becomes a named region only when the application supplies a label', () => {
    expect(
      String(
        SunkenPanel({
          ariaLabel: 'Release Workspace',
          children: <span>Ready</span>,
        }),
      ),
    ).toContain('role="region" aria-label="Release Workspace"');
  });

  it('opts into root focus and a persistent outline independently', () => {
    const plain = String(SunkenPanel({}));
    expect(plain).not.toContain('tabindex=');
    expect(plain).not.toContain('data-outlined=');
    const focused = String(SunkenPanel({ tabIndex: 0 }));
    expect(focused).toContain('tabindex="0"');
    expect(focused).not.toContain('data-outlined=');
    const outlined = String(SunkenPanel({ tabIndex: -1, outlined: true }));
    expect(outlined).toContain('tabindex="-1"');
    expect(outlined).toContain('data-outlined="true"');
  });

  it('renders the explicit square-corner shape', () => {
    expect(String(SunkenPanel({ shape: 'square' }))).toContain(
      'data-shape="square"',
    );
  });

  it('paints selection separately from the accessible region description', () => {
    for (const selection of ['all', 'some'] as const) {
      const html = String(
        SunkenPanel({
          ariaLabel: 'Review tickets',
          describedBy: 'review-selection',
          selection,
          outlined: true,
          rootAttributes: { 'data-selection': 'none' },
        }),
      );
      expect(html).toContain(`data-selection="${selection}"`);
      expect(html).toContain('data-outlined="true"');
      expect(html).toContain('role="region" aria-label="Review tickets"');
      expect(html).toContain('aria-describedby="review-selection"');
      expect(html).not.toContain('aria-selected');
      expect(html).not.toContain('data-selection="none"');
    }
    expect(String(SunkenPanel({ selection: 'none' }))).not.toContain(
      'data-selection=',
    );
  });

  it('fills a definite-height parent or grows inside a flex parent', () => {
    expect(String(SunkenPanel({ fill: true }))).toContain('data-fill="true"');
    expect(String(SunkenPanel({ flex: true }))).toContain(
      'data-flex="true" style="--_kui-sunken-panel-flex:1 1 auto"',
    );
    expect(String(SunkenPanel({ flex: flex(2) }))).toContain(
      'style="--_kui-sunken-panel-flex:2 1 auto"',
    );
    const css = readFileSync(
      resolve('src/components/surfaces/sunken-panel/sunken-panel.css'),
      'utf8',
    );
    expect(css).toContain('flex: var(--_kui-sunken-panel-flex, initial)');
    expect(css).toContain('.kui-sunken-panel[data-fill="true"]');
    expect(css).toContain('height: 100%');
  });

  it('demonstrates nested public components without per-depth CSS overrides', () => {
    const demo = readFileSync(
      resolve('ux-demo/demos/sunken-panel.tsx'),
      'utf8',
    );
    expect(demo).not.toContain('--kui-');
    expect(demo).not.toContain('sunken-prototype');
    expect(demo).toContain('ariaLabel="Third Layer"');
    expect(demo).toContain('appearance="sunken"');
  });
});
