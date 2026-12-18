import { describe, expect, it } from 'vitest';

import { List } from '../../src/components/collections/list/list.js';
import { SummaryRow } from '../../src/components/collections/summary-row/summary-row.js';
import { Text } from '../../src/components/typography/text/text.js';

describe('SummaryRow', () => {
  it('renders an unselected row option with only the title zone by default', () => {
    expect(String(SummaryRow({ title: <span>Fix it</span> }))).toBe(
      '<div class="kui-summary-row" data-component="summary-row" data-presentation="row" role="option" tabindex="0" aria-selected="false">' +
        '<div class="kui-summary-row__body"><div class="kui-summary-row__content"><div class="kui-summary-row__title"><div class="kui-summary-row__title-text"><span>Fix it</span></div></div></div></div></div>',
    );
  });

  it('renders every zone and state', () => {
    const html = String(
      SummaryRow({
        title: <span>Fix it</span>,
        leading: <svg />,
        trailingMeta: '2m',
        metadata: <span>Started</span>,
        presentation: 'card',
        titleLines: 3,
        rail: 'warning',
        selected: true,
        dimmed: true,
        listEdge: 'only',
        deferRendering: true,
        ariaLabel: 'KF-12 Fix it',
        id: 'kf-12',
        className: 'ticket',
        rootAttributes: {
          'data-item-id': 'KF-12',
          'data-selected': 'false',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(html).toContain(
      'data-item-id="KF-12" id="kf-12" class="kui-summary-row ticket" data-component="summary-row" data-presentation="card" data-list-edge="only" data-rail="warning" data-selected="true" data-dimmed="true" data-defer="true" role="option" tabindex="0" aria-selected="true" aria-label="KF-12 Fix it" style="--_kui-summary-row-title-lines:3"',
    );
    expect(html).toContain(
      '<span class="kui-summary-row__rail" aria-hidden="true"></span>',
    );
    expect(html).toContain(
      '<span class="kui-summary-row__leading"><svg></svg></span>',
    );
    expect(html).toContain(
      '<span class="kui-summary-row__trailing">2m</span><span>Fix it</span>',
    );
    expect(html).toContain(
      '<div class="kui-summary-row__metadata"><span>Started</span></div>',
    );
  });

  // KF-YT6A0N: an option names its delegated action with `action`, as
  // ContentItem and ListItem do; a rootAttributes data-action still works.
  it('renders an option action as data-action, over a rootAttributes one', () => {
    const row = (props: object) =>
      String(SummaryRow({ title: <span>Fix it</span>, ...props }));
    expect(row({ action: 'open-row' })).toContain('data-action="open-row"');
    expect(row({ rootAttributes: { 'data-action': 'legacy' } })).toContain(
      'data-action="legacy"',
    );
    const both = row({
      action: 'open-row',
      rootAttributes: { 'data-action': 'legacy', 'data-item-id': 'KF-1' },
    });
    expect(both).toContain('data-action="open-row"');
    expect(both).not.toContain('legacy');
    expect(both).toContain('data-item-id="KF-1"');
    expect(row({})).not.toContain('data-action');
  });

  it('rejects a title line budget that is not a positive integer', () => {
    for (const titleLines of [
      0,
      1.5,
      -1,
      { default: 0, narrow: 3 },
      { default: 2, narrow: 2.5 },
    ])
      expect(() => SummaryRow({ title: <span />, titleLines })).toThrow(
        RangeError,
      );
  });

  // KF-WC3YC4: a { default, narrow } budget opts just this row into the
  // container query that picks the narrow count at 260px or narrower.
  it('renders a container-responsive title line budget', () => {
    const html = String(
      SummaryRow({
        title: <span />,
        titleLines: { default: 2, narrow: 3 },
        rootAttributes: {
          'data-title-lines': 'fixed',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(html).toContain(
      'aria-selected="false" data-title-lines="responsive" style="--_kui-summary-row-title-lines:2;--_kui-summary-row-title-lines-narrow:3"',
    );
    expect(html).not.toContain('fixed');
    expect(
      String(SummaryRow({ title: <span />, titleLines: 2 })),
    ).not.toContain('data-title-lines');
  });

  it('lets the group carry selection while keeping the option selected', () => {
    const html = String(
      SummaryRow({
        title: <span>Review the dialog</span>,
        selected: true,
        selectionPresentation: 'group',
        rootAttributes: {
          'data-selection-presentation': 'row',
        } as unknown as Record<`data-${string}`, string>,
      }),
    );
    expect(html).toContain('data-selected="true"');
    expect(html).toContain('data-selection-presentation="group"');
    expect(html).not.toContain('data-selection-presentation="row"');
    expect(html).toContain('role="option" tabindex="0" aria-selected="true"');
    const unselected = String(
      SummaryRow({
        title: <span>Review the dialog</span>,
        selectionPresentation: 'group',
      }),
    );
    expect(unselected).not.toContain('data-selection-presentation');
    expect(unselected).toContain('aria-selected="false"');
  });

  it('renders a labeled static group with a nested native action and visual selection only', () => {
    const html = String(
      SummaryRow({
        semanticRole: 'group',
        ariaLabel: 'Unreadable ticket',
        title: <button type="button">Open</button>,
        presentation: 'card',
        rail: 'danger',
        selected: true,
        listEdge: 'only',
      }),
    );
    expect(html).toContain('role="group" aria-label="Unreadable ticket"');
    expect(html).not.toContain('aria-selected');
    expect(html).not.toContain('tabindex=');
    expect(html).toContain('data-selected="true"');
    expect(html).toContain('data-rail="danger"');
    expect(html).toContain('data-list-edge="only"');
    expect(html).toContain('<button type="button">Open</button>');
  });

  it('keeps the native drag attribute on row and card options with selection identity', () => {
    for (const presentation of ['row', 'card'] as const) {
      const html = String(
        SummaryRow({
          title: <span>Ticket</span>,
          presentation,
          draggable: true,
          selected: true,
          rootAttributes: { 'data-item-id': 'KF-12' },
        }),
      );
      expect(html).toContain(
        'role="option" draggable="true" tabindex="0" aria-selected="true"',
      );
      expect(html).toContain('data-item-id="KF-12"');
      expect(html).toContain(`data-presentation="${presentation}"`);
    }
    expect(
      String(SummaryRow({ title: <span>Ticket</span>, draggable: false })),
    ).toContain('draggable="false"');
    expect(String(SummaryRow({ title: <span>Ticket</span> }))).not.toContain(
      'draggable=',
    );
  });
  it('sits as options in a labeled single-select List listbox with Text titles', () => {
    const root = document.createElement('div');
    root.innerHTML = String(
      <List selectionMode="single" ariaLabel="Tickets">
        {['KF-12', 'KF-13'].map((id, index) => (
          <SummaryRow
            selected={index === 0}
            title={
              <>
                <Text variant="span" weight="strong">
                  {id}
                </Text>
                <Text variant="span"> Fix it</Text>
              </>
            }
          />
        ))}
      </List>,
    );
    const listbox = root.querySelector('[role="listbox"]')!;
    expect(listbox.getAttribute('aria-label')).toBe('Tickets');
    const options = [...listbox.querySelectorAll('[role="option"]')];
    expect(options.map((node) => node.getAttribute('aria-selected'))).toEqual([
      'true',
      'false',
    ]);
    expect(options.map((node) => node.textContent)).toEqual([
      'KF-12 Fix it',
      'KF-13 Fix it',
    ]);
    // Text owns the strong emphasis inside its own span.
    expect(root.querySelector('.kui-text > strong')?.textContent).toBe('KF-12');
  });
});
