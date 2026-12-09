import { describe, expect, it } from 'vitest';

import { Pane } from '../../src/pane.js';
import { Toolbar } from '../../src/toolbar.js';
import { ToolbarText } from '../../src/toolbar-text.js';
import { Workbench } from '../../src/workbench.js';

// KF-MWMMTW: documented data-* hooks let an application query component parts
// at runtime without reaching for private `.kui-*` anatomy classes.
function render(html: unknown): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = String(html);
  return host;
}

describe('public query hooks', () => {
  it('names each Toolbar zone', () => {
    const host = render(
      <Toolbar
        leading={<span>L</span>}
        center={<span>C</span>}
        trailing={<span>T</span>}
      />,
    );
    const zones = [...host.querySelectorAll('[data-toolbar-zone]')];
    expect(zones.map((zone) => zone.getAttribute('data-toolbar-zone'))).toEqual(
      ['leading', 'center', 'trailing'],
    );
    expect(zones.map((zone) => zone.textContent)).toEqual(['L', 'C', 'T']);
  });

  it('marks the ToolbarText title text in every form', () => {
    for (const html of [
      <ToolbarText text="Title" />,
      <ToolbarText text="Title" description="Saved" />,
      <ToolbarText text="Title" action="rename" />,
    ]) {
      const titles = render(html).querySelectorAll('[data-toolbar-text-title]');
      expect(titles).toHaveLength(1);
      expect(titles[0].textContent).toBe('Title');
    }
    expect(
      render(<ToolbarText text="Title" placeholder />).querySelector(
        '[data-toolbar-text-title]',
      ),
    ).toBeNull();
  });

  it('marks a Pane header and footer', () => {
    const host = render(
      <Pane header={<span>Head</span>} footer={<span>Foot</span>}>
        <p>Body</p>
      </Pane>,
    );
    const pane = host.querySelector('[data-component="pane"]')!;
    expect(pane.querySelector(':scope > [data-pane-header]')!.textContent).toBe(
      'Head',
    );
    expect(pane.querySelector(':scope > [data-pane-footer]')!.textContent).toBe(
      'Foot',
    );
    expect(
      render(<Pane>{<p>Body</p>}</Pane>).querySelector(
        '[data-pane-header], [data-pane-footer]',
      ),
    ).toBeNull();
  });

  it('marks each Workbench panel content region', () => {
    const host = render(
      <Workbench
        id="hooks"
        label="Hooks"
        main={<p>Main</p>}
        rightRail={{
          label: 'Inspector',
          content: (
            <Pane header={<span data-component="inspector-title">I</span>}>
              <p>Body</p>
            </Pane>
          ),
        }}
      />,
    );
    expect(
      host.querySelector(
        '[data-workbench-panel-content] > [data-component="pane"] > [data-pane-header] [data-component="inspector-title"]',
      ),
    ).not.toBeNull();
  });
});
